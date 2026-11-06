using Anybyte.Contracts;
using Anybyte.Data;
using Anybyte.Exceptions;
using Anybyte.Interface;
using Anybyte.Models;
using Microsoft.EntityFrameworkCore;
using System.Net;

namespace Anybyte.Servises;

public sealed class RepositoryTransferService(AppDb db, IAccessService access, IRepositoryService repositories,
    IDatabaseLock locks, IConfiguration configuration)
{
    private async Task<(WalletDeal Deal, User Seller, User Buyer)> Participants(Guid id, CancellationToken ct)
    {
        if (!WalletService.Enabled(configuration)) throw new ApiException(404, "Кошелёк отключён");
        var seller = await access.GetCurrentUserAsync();
        var deal = await db.WalletDeals.AsNoTracking().SingleOrDefaultAsync(d => d.Id == id && d.SellerId == seller.Id, ct)
            ?? throw new ApiException(404, "Сделка не найдена");
        if (deal.TransferMode is not ("github-request" or "github-manual") || deal.Status != "reserved")
            throw new ApiException(409, "Передача недоступна на этом этапе сделки");
        var buyer = await db.Users.AsNoTracking().SingleAsync(u => u.Id == deal.BuyerId, ct);
        if (buyer.Blocked || buyer.GitHubId == null || buyer.GitHubLogin == null || buyer.DemoGitHub || seller.DemoGitHub)
            throw new ApiException(409, "Для передачи обе стороны должны привязать свои настоящие аккаунты GitHub");
        return (deal, seller, buyer);
    }

    private async Task<RepositoryTransferTarget> Inspect(HttpClient http, WalletDeal deal, User seller, User buyer, CancellationToken ct)
    {
        var project = await db.Projects.AsNoTracking().SingleAsync(p => p.Id == deal.ProjectId, ct);
        if (project.Repository == null || project.Source != "github" || !project.Reserved)
            throw new ApiException(409, "У сделки нет привязанного репозитория");
        var name = RepositoryService.Normalize(project.Repository);
        var repo = await repositories.Get(http, "repos/" + name, ct);
        var fullName = repo.GetProperty("full_name").GetString()!;
        if (!string.Equals(fullName, name, StringComparison.OrdinalIgnoreCase) ||
            repo.GetProperty("owner").GetProperty("id").ToString() != seller.GitHubId ||
            !repo.GetProperty("permissions").GetProperty("admin").GetBoolean())
            throw new ApiException(403, "Передать можно личный репозиторий, которым вы владеете на GitHub");
        var recipient = await repositories.Get(http, "users/" + Uri.EscapeDataString(buyer.GitHubLogin!), ct);
        if (recipient.GetProperty("id").ToString() != buyer.GitHubId || buyer.GitHubId == seller.GitHubId)
            throw new ApiException(409, "Покупателю нужно обновить привязку GitHub");
        return new(repo.GetProperty("id").GetInt64(), fullName, buyer.GitHubId!, recipient.GetProperty("login").GetString()!);
    }

    public async Task<RepositoryTransferTarget> PreviewAsync(Guid id, CancellationToken ct)
    {
        var (deal, seller, buyer) = await Participants(id, ct);
        using var http = await repositories.CreateClientAsync(seller, ct);
        return await Inspect(http, deal, seller, buyer, ct);
    }

    public async Task StartAsync(Guid id, RepositoryTransferTarget expected, CancellationToken ct)
    {
        var (snapshot, seller, buyer) = await Participants(id, ct);
        using var http = await repositories.CreateClientAsync(seller, ct);
        var target = await Inspect(http, snapshot, seller, buyer, ct);
        if (target != expected) throw new ApiException(409, "Получатель или репозиторий изменился. Откройте подтверждение заново.");
        // Persist the intent before the external call. A lost HTTP response must never trigger a second transfer.
        await using (var tx = await locks.AcquireAsync("wallet", "sandbox", ct))
        {
            var deal = await db.WalletDeals.SingleAsync(d => d.Id == id, ct);
            if (deal.Status != "reserved" || deal.TransferRequestedAt.HasValue ||
                !await db.Users.AnyAsync(u => u.Id == deal.BuyerId && !u.Blocked && u.GitHubId == target.RecipientId, ct) ||
                !await db.Users.AnyAsync(u => u.Id == deal.SellerId && !u.Blocked && u.GitHubId == seller.GitHubId, ct))
                throw new ApiException(409, "Состояние сделки или привязка GitHub изменились");
            deal.TransferRepositoryId = target.RepositoryId;
            deal.TransferRecipientId = target.RecipientId;
            deal.TransferRequestedAt = DateTime.UtcNow;
            deal.UpdatedAt = DateTime.UtcNow;
            deal.Status = "delivered";
            deal.DeliveryNote = "Начата передача " + target.Repository + " пользователю @" + target.Recipient + ". Проверьте приглашение GitHub.";
            db.Notify(deal.BuyerId, deal.DeliveryNote, "/wallet/deals/" + id);
            db.Ping(deal.SellerId);
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        }
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(25));
        HttpResponseMessage result;
        try
        {
            result = await http.PostAsJsonAsync("https://api.github.com/repos/" + target.Repository + "/transfer",
                new { new_owner = target.Recipient }, timeout.Token);
        }
        catch (Exception ex) when (ex is HttpRequestException or OperationCanceledException)
        {
            throw new ApiException(502, "Ответ GitHub не получен. Проверьте приглашение в GitHub перед дальнейшими действиями.");
        }
        using (result)
        {
            if (result.StatusCode == HttpStatusCode.Accepted) return;
            if ((int)result.StatusCode is >= 400 and < 500 && result.StatusCode != HttpStatusCode.RequestTimeout)
            {
                await using var tx = await locks.AcquireAsync("wallet", "sandbox", CancellationToken.None);
                var deal = await db.WalletDeals.SingleAsync(d => d.Id == id);
                await db.Entry(deal).ReloadAsync();
                if (deal.Status == "delivered" && deal.TransferRepositoryId == target.RepositoryId)
                {
                    deal.Status = "reserved";
                    deal.DeliveryNote = "";
                    deal.TransferRepositoryId = null;
                    deal.TransferRecipientId = null;
                    deal.TransferRequestedAt = null;
                    deal.UpdatedAt = DateTime.UtcNow;
                    db.Notify(deal.BuyerId, "GitHub отклонил запрос на передачу. Средства остаются в резерве.", "/wallet/deals/" + id);
                    db.Ping(deal.SellerId);
                    await db.SaveChangesAsync();
                }
                await tx.CommitAsync();
                throw new ApiException(409, "GitHub отклонил передачу. Проверьте права Administration: Read and write у установки приложения и наличие одноимённого репозитория у покупателя.");
            }
            throw new ApiException(502, "Статус запроса неизвестен. Проверьте приглашение в GitHub.");
        }
    }

    public async Task VerifyReceiptAsync(WalletDeal deal, User buyer, CancellationToken ct)
    {
        if (deal.TransferRecipientId != buyer.GitHubId)
            throw new ApiException(409, "Для подтверждения подключите аккаунт GitHub, указанный при передаче");
        using var http = await repositories.CreateClientAsync(buyer, ct);
        var repo = await repositories.Get(http, "repositories/" + deal.TransferRepositoryId, ct);
        if (repo.GetProperty("id").GetInt64() != deal.TransferRepositoryId ||
            repo.GetProperty("owner").GetProperty("id").ToString() != deal.TransferRecipientId)
            throw new ApiException(409, "Сначала примите приглашение GitHub. Для приватного репозитория предоставьте приложению доступ после передачи.");
    }
}
