using Anybyte.Contracts;
using Anybyte.Data;
using Anybyte.Exceptions;
using Anybyte.Interface;
using Anybyte.Models;
using Anybyte.Validation;
using Microsoft.EntityFrameworkCore;

namespace Anybyte.Servises;
public sealed class MessagesService(AppDb db, IAccessService access, IDatabaseLock locks, IHttpContextAccessor http, IConfiguration config) : IMessagesService
{
    public async Task<IReadOnlyList<MessageResponse>> GetHistoryAsync(Guid id)
    {
        var user = await access.GetCurrentUserAsync();
        await access.GetConversationAsync(id, user);
        var ct = http.HttpContext?.RequestAborted ?? default;
        var page = RequestPage.Read(http.HttpContext);
        var query = db.Messages.AsNoTracking().Where(x => x.ConversationId == id);
        if (http.HttpContext?.Request.Query["before"].ToString() is string cursor && cursor.Length > 0)
        {
            if (!Guid.TryParse(cursor, out var cursorId)) throw new ApiException(400, "Некорректный курсор сообщений.");
            var before = await query.SingleOrDefaultAsync(x => x.Id == cursorId, ct) ?? throw new ApiException(400, "Курсор не принадлежит диалогу.");
            query = query.Where(x => x.CreatedAt < before.CreatedAt || x.CreatedAt == before.CreatedAt && x.Id.CompareTo(before.Id) < 0);
        }
        RequestPage.Headers(http.HttpContext, page, await query.CountAsync(ct));
        var messages = await query.OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Id).Skip(page.Offset).Take(page.Size).ToListAsync(ct);
        var ids = messages.Where(x => x.SenderId != user.Id && x.ReadAt == null).Select(x => x.Id).ToArray();
        var now = DateTime.UtcNow;
        if (ids.Length > 0)
        {
            await db.Messages.Where(x => ids.Contains(x.Id) && x.ReadAt == null).ExecuteUpdateAsync(s => s.SetProperty(x => x.ReadAt, now), ct);
            foreach (var message in messages.Where(x => ids.Contains(x.Id))) message.ReadAt = now;
            db.Ping(user.Id);
            await db.SaveChangesAsync(ct);
        }
        messages.Reverse();
        if (messages.Count > 0 && http.HttpContext != null) http.HttpContext.Response.Headers["X-Before"] = messages[0].Id.ToString();
        return messages.Select(MessageResponse.From).ToArray();
    }

    public async Task<MessageResponse> SendAsync(Guid id, TextRequest request)
    {
        RequestValidator.Validate(request);
        if (string.IsNullOrWhiteSpace(request.Text) || request.Offer is <= 0 or > 100000000)
            throw new ApiException(400, "Проверьте текст и сумму предложения");
        var user = await access.GetCurrentUserAsync();
        await using var offerLock = request.Offer.HasValue ? await locks.AcquireAsync("wallet", "sandbox") : null;
        var chat = await access.GetConversationAsync(id, user);
        var other = chat.BuyerId == user.Id ? chat.SellerId : chat.BuyerId;
        if (chat.Status == "closed" || await db.Users.AnyAsync(x => x.Id == other && x.Blocked) || await db.Blocks.AnyAsync(x => x.UserId == user.Id && x.BlockedId == other || x.UserId == other && x.BlockedId == user.Id))
            throw new ApiException(403, "Отправка сообщений недоступна");
        if (request.Offer is decimal price)
        {
            if (chat.Support || chat.ProjectId == null || decimal.Round(price, 2) != price)
                throw new ApiException(400, "Укажите цену проекта с точностью до копейки.");
            var project = await db.Projects.FindAsync(chat.ProjectId);
            if (project?.Status != "selling") throw new ApiException(409, "Проект больше не продаётся.");
            await db.Messages.Where(x => x.ConversationId == id && x.Offer != null && x.OfferClosed == null)
                .ExecuteUpdateAsync(s => s.SetProperty(x => x.OfferClosed, "superseded"));
        }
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
        if (offerLock != null) await offerLock.CommitAsync();
        return MessageResponse.From(message);
    }

    public async Task AcceptOfferAsync(Guid id)
    {
        var user = await access.GetCurrentUserAsync();
        var message = await db.Messages.FindAsync(id) ?? throw new ApiException(404, "Сообщение не найдено");
        await using var transaction = await locks.AcquireAsync("offer", message.ConversationId.ToString());
        await locks.LockAsync("wallet", "sandbox");
        await db.Entry(message).ReloadAsync();
        var chat = await access.GetConversationAsync(message.ConversationId, user);
        if (chat.Support || message.Offer == null || message.SenderId == user.Id)
            throw new ApiException(403, "Принять цену может только собеседник.");
        if (message.Accepted || message.OfferClosed != null)
            throw new ApiException(409, "Предложение уже обработано.");
        if (chat.Status == "closed" || await db.Users.AnyAsync(x => (x.Id == chat.BuyerId || x.Id == chat.SellerId) && x.Blocked)
            || await db.Blocks.AnyAsync(x => x.UserId == chat.BuyerId && x.BlockedId == chat.SellerId || x.UserId == chat.SellerId && x.BlockedId == chat.BuyerId))
            throw new ApiException(403, "Согласование цены в этом диалоге недоступно");
        if (!await db.Projects.AnyAsync(x => x.Id == chat.ProjectId && !x.Deleted && !x.Sold && !x.Reserved && !x.ModerationHidden && !x.Withdrawn && x.Review == "approved"))
            throw new ApiException(409, "Проект больше не продаётся");
        if (await db.Messages.Where(x => x.Id == id && !x.Accepted).ExecuteUpdateAsync(s => s.SetProperty(x => x.Accepted, true)) != 1)
            throw new ApiException(409, "Предложение уже принято");
        chat.UpdatedAt = DateTime.UtcNow;
        var testCheckout = WalletService.Enabled(config) && await db.Projects.AnyAsync(x => x.Id == chat.ProjectId && (x.Source == "demo" || x.TestCheckoutEnabled));
        if (testCheckout && user.Id == chat.BuyerId)
            throw new ApiException(409, "Подтвердите цену и резервирование в кошельке.");
        db.Messages.Add(new() { ConversationId = chat.Id, SenderId = user.Id, Text = $"Цена {message.Offer:N2} ₽ согласована. " + (testCheckout
            ? "Доступна тестовая оплата через кошелёк с резервированием до подтверждения покупателем. Реальные деньги не переводятся."
            : "Оплата и передача прав проходят вне платформы по отдельному договору.") });
        db.Notify(message.SenderId, "Ваше предложение принято", "/messages/" + chat.Id);
        db.Ping(user.Id);
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return;
    }

    public async Task CloseOfferAsync(Guid id, bool withdraw)
    {
        var user = await access.GetCurrentUserAsync();
        await using var tx = await locks.AcquireAsync("wallet", "sandbox");
        var msg = await db.Messages.FindAsync(id) ?? throw new ApiException(404, "Предложение не найдено");
        var chat = await access.GetConversationAsync(msg.ConversationId, user);
        if (chat.Support || msg.Offer == null || withdraw != (user.Id == msg.SenderId))
            throw new ApiException(403, "Это действие недоступно.");
        if (msg.Accepted || msg.OfferClosed != null) throw new ApiException(409, "Предложение уже обработано.");
        msg.OfferClosed = withdraw ? "withdrawn" : "declined";
        db.Ping(chat.BuyerId);
        db.Ping(chat.SellerId);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }
}
