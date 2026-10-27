using Microsoft.EntityFrameworkCore;

namespace Anybyte.Servises;
public sealed class CatalogService(
    AppDb db,
    IAccessService access,
    IProjectMapper mapper) : ICatalogService
{
    public async Task<CatalogResponse> SearchAsync(CatalogQuery filters)
    {
        var query = db.Projects.AsNoTracking().Where(x => x.Review == "approved" && !x.Withdrawn && !x.Deleted && !x.Sold);
        var sellerIds = await db.Users.Where(x => x.Blocked).Select(x => x.Id).ToListAsync();
        query = query.Where(x => !sellerIds.Contains(x.SellerId));
        if (filters.Seller is string seller && Guid.TryParse(seller, out var sid))
            query = query.Where(x => x.SellerId == sid);
        var items = await query.ToListAsync();
        IEnumerable<Project> filtered = items;
        var search = (filters.Q ?? "").ToString().Trim();
        if (search.Length > 0)
            filtered = filtered.Where(x => (x.Title + " " + x.Tagline + " " + x.Description).Contains(search, StringComparison.OrdinalIgnoreCase));
        if ((filters.Category ?? "").ToString()is string cat && cat != "")
            filtered = filtered.Where(x => x.Category == cat);
        if ((filters.Stage ?? "").ToString()is string stage && stage != "")
            filtered = filtered.Where(x => x.Stage == stage);
        var stacks = (filters.Stack ?? "").ToString().Split(',', StringSplitOptions.RemoveEmptyEntries);
        if (stacks.Length > 0)
            filtered = filtered.Where(x => DataJson.Decode(x.StackJson, Array.Empty<string>()).Intersect(stacks, StringComparer.OrdinalIgnoreCase).Any());
        var langs = (filters.Language ?? "").ToString().Split(',', StringSplitOptions.RemoveEmptyEntries);
        if (langs.Length > 0)
            filtered = filtered.Where(x => DataJson.Decode(x.LanguagesJson, new Dictionary<string, decimal>()).Keys.Intersect(langs, StringComparer.OrdinalIgnoreCase).Any());
        if (decimal.TryParse((filters.Min ?? ""), out var min))
            filtered = filtered.Where(x => x.Price >= min);
        if (decimal.TryParse((filters.Max ?? ""), out var max))
            filtered = filtered.Where(x => x.Price <= max);
        if (int.TryParse((filters.Audit ?? ""), out var score))
            filtered = filtered.Where(x => x.AuditScore >= score);
        if ((filters.Featured ?? "") == "true")
            filtered = filtered.Where(x => x.Featured);
        if ((filters.Favorites ?? "") == "true")
        {
            var ids = await db.Favorites.Where(x => x.UserId == access.UserId).Select(x => x.ProjectId).ToListAsync();
            filtered = filtered.Where(x => ids.Contains(x.Id));
        }

        filtered = (filters.Sort ?? "").ToString() switch
        {
            "new" => filtered.OrderByDescending(x => x.CreatedAt),
            "price-asc" => filtered.OrderBy(x => x.Price),
            "price-desc" => filtered.OrderByDescending(x => x.Price),
            "audit" => filtered.OrderByDescending(x => x.AuditScore),
            _ => filtered.OrderByDescending(x => x.Views)};
        var list = filtered.ToList();
        var page = int.TryParse((filters.Page ?? ""), out var number) ? Math.Clamp(number, 1, 100000) : 1;
        var size = int.TryParse((filters.Size ?? ""), out var n) ? Math.Clamp(n, 1, 48) : 12;
        var result = new List<ProjectResponse>();
        foreach (var project in list.Skip((page - 1) * size).Take(size))
            result.Add(await mapper.ToResponseAsync(project));
        return new CatalogResponse(result, list.Count, page, size, new CatalogStats(items.Count, await db.Users.CountAsync(x => !x.Blocked), items.Count(x => x.AuditScore != null)));
    }
}
