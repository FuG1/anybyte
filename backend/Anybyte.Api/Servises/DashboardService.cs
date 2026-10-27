using Microsoft.EntityFrameworkCore;

namespace Anybyte.Servises;
public sealed class DashboardService(
    AppDb db,
    IAccessService access,
    IProjectMapper mapper) : IDashboardService
{
    public async Task<object> GetAsync()
    {
        var user = await access.GetCurrentUserAsync();
        var projects = await db.Projects.Where(x => x.SellerId == user.Id && !x.Deleted).OrderByDescending(x => x.CreatedAt).ToListAsync();
        var result = new List<object>();
        foreach (var project in projects)
            result.Add(await mapper.ToResponseAsync(project, true));
        var runs = await db.Audits.Where(x => x.UserId == user.Id).OrderByDescending(x => x.CreatedAt).Take(100).ToListAsync();
        return new
        {
            projects = result,
            audits = runs.Select(AuditMapper.ToResponse),
            notifications = await db.Notifications.Where(x => x.UserId == user.Id).OrderByDescending(x => x.CreatedAt).Take(50).ToListAsync()
        };
    }

    public async Task<object> GetActivityAsync()
    {
        var user = await access.GetCurrentUserAsync();
        var ids = await db.Conversations.Where(x => x.BuyerId == user.Id || x.SellerId == user.Id).Select(x => x.Id).ToListAsync();
        return new
        {
            unread = await db.Messages.CountAsync(x => ids.Contains(x.ConversationId) && x.SenderId != user.Id && x.ReadAt == null),
            notifications = await db.Notifications.Where(x => x.UserId == user.Id).OrderByDescending(x => x.CreatedAt).Take(15).ToListAsync()
        };
    }

    public async Task ReadNotificationsAsync()
    {
        await db.Notifications.Where(x => x.UserId == access.UserId && !x.Read).ExecuteUpdateAsync(s => s.SetProperty(x => x.Read, true));
        return;
    }
}
