using Microsoft.EntityFrameworkCore;
namespace Anybyte.Servises;
public sealed class CatalogService(AppDb db, IAccessService access, IProjectMapper mapper, IHttpContextAccessor http) : ICatalogService
{
    public async Task<CatalogResponse> SearchAsync(CatalogQuery filters)
    {
        RequestValidator.Validate(filters);
        var ct = http.HttpContext?.RequestAborted ?? default;
        var visible = db.Projects.AsNoTracking().Where(x => x.Review == "approved" && !x.Withdrawn && !x.Deleted && !x.Sold && !x.ModerationHidden
            && db.Users.Any(u => u.Id == x.SellerId && !u.Blocked && !u.RegistrationPending));
        var query = visible;
        var search = filters.Q?.Trim().ToLowerInvariant() ?? "";
        if (search.Length > 0)
        {
            if (db.Database.IsNpgsql())
                query = query.Where(x => EF.Functions.ToTsVector("simple", x.Title).SetWeight(NpgsqlTypes.NpgsqlTsVector.Lexeme.Weight.A)
                    .Concat(EF.Functions.ToTsVector("simple", x.Tagline).SetWeight(NpgsqlTypes.NpgsqlTsVector.Lexeme.Weight.B))
                    .Concat(EF.Functions.ToTsVector("simple", x.Description)).Matches(EF.Functions.PlainToTsQuery("simple", search)));
            else
                foreach (var word in search.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).Distinct())
                    query = query.Where(x => x.SearchText.Contains(word));
        }
        if (filters.Seller is Guid seller) query = query.Where(x => x.SellerId == seller);
        if (!string.IsNullOrEmpty(filters.Category)) query = query.Where(x => x.Category == filters.Category);
        if (!string.IsNullOrEmpty(filters.Stage)) query = query.Where(x => x.Stage == filters.Stage);
        var stacks = Terms(filters.Stack);
        var languages = Terms(filters.Language);
        if (stacks.Length > 0) query = query.Where(x => db.ProjectTags.Any(t => t.ProjectId == x.Id && t.Kind == "stack" && stacks.Contains(t.Value)));
        if (languages.Length > 0) query = query.Where(x => db.ProjectTags.Any(t => t.ProjectId == x.Id && t.Kind == "language" && languages.Contains(t.Value)));
        if (filters.Min is decimal min) query = query.Where(x => x.Price >= min);
        if (filters.Max is decimal max) query = query.Where(x => x.Price <= max);
        if (filters.Audit is int score) query = query.Where(x => x.AuditScore >= score);
        if (filters.Featured) query = query.Where(x => x.Featured);
        if (filters.Favorites) query = query.Where(x => db.Favorites.Any(f => f.ProjectId == x.Id && f.UserId == access.UserId));
        var total = await query.CountAsync(ct);
        var ordered = filters.Sort switch
        {
            "new" => query.OrderByDescending(x => x.CreatedAt),
            "price-asc" => db.Database.IsSqlite() ? query.OrderBy(x => (double)x.Price) : query.OrderBy(x => x.Price),
            "price-desc" => db.Database.IsSqlite() ? query.OrderByDescending(x => (double)x.Price) : query.OrderByDescending(x => x.Price),
            "audit" => query.OrderByDescending(x => x.AuditScore ?? -1),
            "relevance" when db.Database.IsNpgsql() && search.Length > 0 => query.OrderByDescending(x =>
                EF.Functions.ToTsVector("simple", x.Title).SetWeight(NpgsqlTypes.NpgsqlTsVector.Lexeme.Weight.A)
                    .Concat(EF.Functions.ToTsVector("simple", x.Tagline).SetWeight(NpgsqlTypes.NpgsqlTsVector.Lexeme.Weight.B))
                    .Concat(EF.Functions.ToTsVector("simple", x.Description)).Rank(EF.Functions.PlainToTsQuery("simple", search))),
            _ => query.OrderByDescending(x => x.Views)
        };
        var page = await ordered.ThenBy(x => x.Id).Skip((filters.Page - 1) * filters.Size).Take(filters.Size).ToListAsync(ct);
        var stats = new CatalogStats(await visible.CountAsync(ct), await db.Users.CountAsync(x => !x.Blocked && !x.RegistrationPending, ct),
            await visible.CountAsync(x => x.AuditScore != null, ct));
        return new CatalogResponse(await ProjectResponses.MapAsync(db, mapper, page, ct: ct), total, filters.Page, filters.Size, stats);
    }
    private static string[] Terms(string? text) => (text ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
        .Select(x => x.ToLowerInvariant()).Distinct().ToArray();
}
