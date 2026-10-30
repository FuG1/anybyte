using Microsoft.EntityFrameworkCore;

namespace Anybyte.Data;
public class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<UserBan> UserBans => Set<UserBan>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<Favorite> Favorites => Set<Favorite>();
    public DbSet<Conversation> Conversations => Set<Conversation>();
    public DbSet<Message> Messages => Set<Message>();
    public DbSet<Block> Blocks => Set<Block>();
    public DbSet<Report> Reports => Set<Report>();
    public DbSet<AuditRun> Audits => Set<AuditRun>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<OutboxEvent> Outbox => Set<OutboxEvent>();
    public DbSet<AdminLog> AdminLogs => Set<AdminLog>();
    public DbSet<Media> Media => Set<Media>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDb).Assembly);
    }

    public void Notify(
        Guid userId,
        string text,
        string link = "/dashboard")
    {
        Notifications.Add(new() { UserId = userId, Text = text, Link = link });
        Ping(userId);
    }

    public void Ping(Guid userId) => Outbox.Add(new() { UserId = userId });
}
