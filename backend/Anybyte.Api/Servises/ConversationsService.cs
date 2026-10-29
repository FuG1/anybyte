using Microsoft.EntityFrameworkCore;

namespace Anybyte.Servises;
public sealed class ConversationsService(AppDb db, IAccessService access) : IConversationsService
{
    public async Task<object> GetAllAsync()
    {
        var user = await access.GetCurrentUserAsync();
        var staff = user.Staff();
        var chats = await db.Conversations.Where(x => x.BuyerId == user.Id || x.SellerId == user.Id && (!x.Support || staff)).OrderByDescending(x => x.UpdatedAt).ToListAsync();
        var result = new List<object>();
        foreach (var chat in chats)
        {
            var other = await db.Users.FindAsync(chat.BuyerId == user.Id ? chat.SellerId : chat.BuyerId);
            var project = chat.ProjectId == null ? null : await db.Projects.FindAsync(chat.ProjectId);
            var last = await db.Messages.Where(x => x.ConversationId == chat.Id).OrderByDescending(x => x.CreatedAt).FirstOrDefaultAsync();
            result.Add(new { chat.Id, chat.BuyerId, chat.SellerId, chat.ProjectId, chat.Support, chat.Subject, chat.Status, chat.UpdatedAt, other = other == null ? null : UserMapper.ToPublicResponse(other), project = project == null ? null : new { project.Id, project.Title, project.Price, project.Cover }, last = last?.Text, unread = await db.Messages.CountAsync(x => x.ConversationId == chat.Id && x.SenderId != user.Id && x.ReadAt == null), blocked = other != null && await db.Blocks.AnyAsync(x => x.UserId == user.Id && x.BlockedId == other.Id) });
        }

        return result;
    }

    public async Task<object> CreateAsync(ConversationRequest request)
    {
        var user = await access.GetCurrentUserAsync();
        Guid sellerId;
        string subject;
        if (request.ProjectId != null)
        {
            var project = await db.Projects.FindAsync(request.ProjectId);
            if (project == null || project.Status != "selling")
                throw new ApiException(404, "Проект недоступен");
            if (project.SellerId == user.Id)
                throw new ApiException(400, "Это ваш проект");
            sellerId = project.SellerId;
            subject = project.Title;
        }
        else
        {
            sellerId = await db.Users.Where(x => (x.Role == "Admin" || x.Role == "Owner") && !x.Blocked)
                .OrderBy(x => x.Role == "Admin" ? 0 : 1).Select(x => x.Id).FirstOrDefaultAsync();
            if (sellerId == Guid.Empty)
                throw new ApiException(503, "Поддержка пока не настроена");
            subject = string.IsNullOrWhiteSpace(request.Subject) ? "Обращение в поддержку" : request.Subject[..Math.Min(120, request.Subject.Length)];
        }

        if (await db.Blocks.AnyAsync(x => x.UserId == user.Id && x.BlockedId == sellerId || x.UserId == sellerId && x.BlockedId == user.Id))
            throw new ApiException(403, "Переписка с этим пользователем недоступна");
        var chat = await db.Conversations.FirstOrDefaultAsync(x => x.BuyerId == user.Id && x.SellerId == sellerId && x.ProjectId == request.ProjectId && (request.ProjectId != null || x.Status == "open"));
        if (chat == null)
        {
            chat = new()
            {
                BuyerId = user.Id,
                SellerId = sellerId,
                ProjectId = request.ProjectId,
                Support = request.ProjectId == null,
                Subject = subject
            };
            db.Conversations.Add(chat);
            await db.SaveChangesAsync();
        }

        return new
        {
            chat.Id
        };
    }

    public async Task<object> GetAsync(Guid id)
    {
        var user = await access.GetCurrentUserAsync();
        var chat = await access.GetConversationAsync(id, user);
        var other = await db.Users.FindAsync(chat.BuyerId == user.Id ? chat.SellerId : chat.BuyerId);
        var project = chat.ProjectId == null ? null : await db.Projects.FindAsync(chat.ProjectId);
        return new
        {
            chat.Id,
            chat.BuyerId,
            chat.SellerId,
            chat.ProjectId,
            chat.Support,
            chat.Subject,
            chat.Status,
            chat.UpdatedAt,
            other = other == null ? null : UserMapper.ToPublicResponse(other),
            project = project == null ? null : new
            {
                project.Id,
                project.Title,
                project.Price,
                project.Cover
            },
            unread = 0,
            blocked = other != null && await db.Blocks.AnyAsync(x => x.UserId == user.Id && x.BlockedId == other.Id)
        };
    }
}
