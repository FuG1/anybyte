using Microsoft.EntityFrameworkCore;

namespace Anybyte.Servises;
public sealed class MessagesService(AppDb db, IAccessService access) : IMessagesService
{
    public async Task<object> GetHistoryAsync(Guid id)
    {
        var user = await access.GetCurrentUserAsync();
        await access.GetConversationAsync(id, user);
        var messages = await db.Messages.Where(x => x.ConversationId == id).OrderBy(x => x.CreatedAt).ToListAsync();
        var unread = messages.Where(x => x.SenderId != user.Id && x.ReadAt == null).ToList();
        foreach (var message in unread)
            message.ReadAt = DateTime.UtcNow;
        if (unread.Count > 0)
            db.Ping(user.Id);
        await db.SaveChangesAsync();
        return messages;
    }

    public async Task<object> SendAsync(Guid id, TextRequest request)
    {
        RequestValidator.Validate(request);
        if (string.IsNullOrWhiteSpace(request.Text) || request.Offer is <= 0 or > 100000000)
            throw new ApiException(400, "Проверьте текст и сумму предложения");
        var user = await access.GetCurrentUserAsync();
        var chat = await access.GetConversationAsync(id, user);
        var other = chat.BuyerId == user.Id ? chat.SellerId : chat.BuyerId;
        if (chat.Status == "closed" || await db.Users.AnyAsync(x => x.Id == other && x.Blocked) || await db.Blocks.AnyAsync(x => x.UserId == user.Id && x.BlockedId == other || x.UserId == other && x.BlockedId == user.Id))
            throw new ApiException(403, "Отправка сообщений недоступна");
        if (request.Offer != null && (chat.Support || chat.BuyerId != user.Id))
            throw new ApiException(400, "Предложить цену может покупатель в диалоге проекта");
        var message = new Message
        {
            ConversationId = id,
            SenderId = user.Id,
            Text = request.Text.Trim(),
            Offer = request.Offer
        };
        db.Messages.Add(message);
        chat.UpdatedAt = DateTime.UtcNow;
        db.Notify(other, chat.Support ? "Новое сообщение в поддержке" : "Новое сообщение по проекту «" + chat.Subject + "»", "/messages/" + id);
        db.Ping(user.Id);
        await db.SaveChangesAsync();
        return message;
    }

    public async Task AcceptOfferAsync(Guid id)
    {
        var user = await access.GetCurrentUserAsync();
        var message = await db.Messages.FindAsync(id) ?? throw new ApiException(404, "Сообщение не найдено");
        var chat = await access.GetConversationAsync(message.ConversationId, user);
        if (chat.SellerId != user.Id || message.Offer == null || message.SenderId != chat.BuyerId)
            throw new ApiException(403, "Принять цену может продавец");
        if (message.Accepted)
            throw new ApiException(409, "Предложение уже принято");
        message.Accepted = true;
        db.Messages.Add(new() { ConversationId = chat.Id, SenderId = user.Id, Text = $"Цена {message.Offer:N0} ₽ согласована. Оплата и передача прав проходят вне платформы по отдельному договору." });
        db.Notify(chat.BuyerId, "Продавец принял ваше предложение", "/messages/" + chat.Id);
        await db.SaveChangesAsync();
        return;
    }
}
