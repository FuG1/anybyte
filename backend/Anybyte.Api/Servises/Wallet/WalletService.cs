using Anybyte.Contracts;
using Anybyte.Data;
using Anybyte.Exceptions;
using Anybyte.Extensions;
using Anybyte.Interface;
using Anybyte.Models;
using Anybyte.Validation;
using Microsoft.EntityFrameworkCore;

namespace Anybyte.Servises;

public sealed class WalletService(AppDb db, IAccessService access, IDatabaseLock locks, IConfiguration config, RepositoryTransferService transfers) : IWalletService
{
    private const int PageSize = 20;
    private const long MaximumBalance = 100_000_000_00;
    public static bool Enabled(IConfiguration config) => config.GetValue<bool>("Wallet:Enabled") || config.GetValue<bool>("Demo:Enabled");
    private void EnsureEnabled()
    {
        if (!Enabled(config)) throw new ApiException(404, "Тестовый кошелёк не включён");
    }
    private static int Offset(int page) => page is >= 1 and <= 100000 ? (page - 1) * PageSize : throw new ApiException(400, "Некорректная страница");
    private static long Coins(decimal amount)
    {
        if (amount <= 0 || amount > 100_000_000 || decimal.Round(amount, 2) != amount)
            throw new ApiException(400, "Укажите сумму от 0,01 до 100 000 000 ₽, не более двух знаков после запятой");
        return (long)(amount * 100);
    }
    private static WalletBalanceResponse Balance(WalletAccount? a) => new((a?.Available ?? 0) / 100m, (a?.Reserved ?? 0) / 100m);
    private static string TransferMode(Project project) => project.Source switch
    {
        "zip" when project.AllowSourceTransfer && project.ArchivePath != null => project.InstantArchiveDelivery ? "archive-instant" : "archive",
        "github" when project.AllowSourceTransfer => "github-request",
        _ => "simulation"
    };
    private static WalletDealResponse Deal(WalletDeal d) => new(d.Id, d.ProjectId, d.BuyerId, d.SellerId, d.ProjectTitle,
        d.Amount / 100m, d.Status, d.TransferMode, d.DeliveryNote, d.Resolution, d.CreatedAt, d.UpdatedAt);
    private static WalletWithdrawalResponse Withdrawal(WalletWithdrawal w) => new(w.Id, w.UserId, w.Amount / 100m, w.Status, w.Resolution, w.CreatedAt, w.ResolvedAt);
    private async Task<WalletAccount> Account(Guid userId, CancellationToken ct)
    {
        var account = await db.WalletAccounts.SingleOrDefaultAsync(x => x.UserId == userId, ct);
        if (account != null) return account;
        account = new() { UserId = userId };
        db.WalletAccounts.Add(account);
        return account;
    }
    private void Record(WalletAccount account, string kind, long available, long reserved, Guid? reference = null)
    {
        if (account.Available + available < 0) throw new ApiException(409, "Недостаточно доступных тестовых средств. Пополните кошелёк.");
        if (account.Reserved + reserved < 0) throw new InvalidOperationException("Wallet reserve invariant violated");
        if (account.Available + available + account.Reserved + reserved > MaximumBalance)
            throw new ApiException(409, "Превышен лимит тестового кошелька: 100 000 000 ₽");
        account.Available += available;
        account.Reserved += reserved;
        db.WalletEntries.Add(new() { UserId = account.UserId, Kind = kind, AvailableChange = available, ReservedChange = reserved,
            AvailableAfter = account.Available, ReservedAfter = account.Reserved, ReferenceId = reference });
        db.Ping(account.UserId);
    }
    private async Task<WalletOperation?> Replay(Guid userId, Guid requestId, string fingerprint, CancellationToken ct)
    {
        if (requestId == Guid.Empty) throw new ApiException(400, "Нужен идентификатор операции");
        var previous = await db.WalletOperations.SingleOrDefaultAsync(x => x.UserId == userId && x.RequestId == requestId, ct);
        if (previous != null && previous.Fingerprint != fingerprint)
            throw new ApiException(409, "Этот идентификатор уже использован для другой операции");
        return previous;
    }
    private void Remember(Guid userId, Guid requestId, string fingerprint, Guid? resource = null) =>
        db.WalletOperations.Add(new() { UserId = userId, RequestId = requestId, Fingerprint = fingerprint, ResourceId = resource });

    public async Task<WalletResponse> GetAsync(int page, CancellationToken ct)
    {
        EnsureEnabled();
        var user = await access.GetCurrentUserAsync();
        var offset = Offset(page);
        var account = await db.WalletAccounts.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == user.Id, ct);
        var entries = await db.WalletEntries.AsNoTracking().Where(x => x.UserId == user.Id).OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip(offset).Take(PageSize + 1).ToListAsync(ct);
        var deals = await db.WalletDeals.AsNoTracking().Where(x => x.BuyerId == user.Id || x.SellerId == user.Id)
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip(offset).Take(PageSize + 1).ToListAsync(ct);
        var withdrawals = await db.WalletWithdrawals.AsNoTracking().Where(x => x.UserId == user.Id)
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip(offset).Take(PageSize + 1).ToListAsync(ct);
        return new(Balance(account), entries.Take(PageSize).Select(x => new WalletEntryResponse(x.Id, x.Kind, x.AvailableChange / 100m,
            x.ReservedChange / 100m, x.AvailableAfter / 100m, x.ReservedAfter / 100m, x.ReferenceId, x.CreatedAt)).ToArray(),
            deals.Take(PageSize).Select(Deal).ToArray(), withdrawals.Take(PageSize).Select(Withdrawal).ToArray(),
            entries.Count > PageSize || deals.Count > PageSize || withdrawals.Count > PageSize);
    }

    // One database transaction lock serializes sandbox money mutations across application instances.
    // PostgreSQL uses an advisory lock; SQLite's immediate transaction serializes writers.
    public async Task<WalletBalanceResponse> TopUpAsync(WalletAmountRequest request, CancellationToken ct)
    {
        EnsureEnabled();
        var user = await access.GetCurrentUserAsync();
        var amount = Coins(request.Amount);
        if (amount > 1_000_000_00) throw new ApiException(400, "За одно тестовое пополнение можно добавить до 1 000 000 ₽");
        await using var tx = await locks.AcquireAsync("wallet", "sandbox", ct);
        var account = await Account(user.Id, ct);
        var fingerprint = "top-up:" + amount;
        if (await Replay(user.Id, request.RequestId, fingerprint, ct) != null) return Balance(account);
        Record(account, "top-up", amount, 0);
        Remember(user.Id, request.RequestId, fingerprint);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Balance(account);
    }

    private async Task<(Project Project, User Seller, long Amount, Guid? OfferId)> Quote(Guid projectId, Guid buyerId, CancellationToken ct, Guid? sellerOfferId = null)
    {
        var project = await db.Projects.SingleOrDefaultAsync(x => x.Id == projectId, ct) ?? throw new ApiException(404, "Проект не найден");
        if (project.SellerId == buyerId) throw new ApiException(400, "Нельзя купить собственный проект");
        if (project.Status != "selling") throw new ApiException(409, "Проект уже не доступен для покупки");
        if (project.Source != "demo" && !project.TestCheckoutEnabled) throw new ApiException(409, "Продавец не разрешил тестовую покупку этого проекта");
        var seller = await db.Users.SingleAsync(x => x.Id == project.SellerId, ct);
        if (seller.Blocked || seller.RegistrationPending || await db.Blocks.AnyAsync(x => x.UserId == buyerId && x.BlockedId == seller.Id || x.UserId == seller.Id && x.BlockedId == buyerId, ct))
            throw new ApiException(403, "Сделка с этим пользователем недоступна");
        var offers = db.Messages.Where(x => x.OfferClosed == null && x.Offer != null
            && db.Conversations.Any(c => c.Id == x.ConversationId && c.ProjectId == projectId && c.BuyerId == buyerId && c.SellerId == seller.Id && !c.Support && c.Status != "closed"));
        var offer = await offers.Where(x => sellerOfferId == null ? x.Accepted : x.Id == sellerOfferId && x.SenderId == seller.Id && !x.Accepted)
            .OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Id).FirstOrDefaultAsync(ct);
        if (sellerOfferId.HasValue && offer == null) throw new ApiException(409, "Предложение продавца больше не действует.");
        return (project, seller, Coins(offer?.Offer ?? project.Price), offer?.Id);
    }
    public async Task<WalletQuoteResponse> QuoteAsync(Guid projectId, CancellationToken ct)
    {
        EnsureEnabled();
        var user = await access.GetCurrentUserAsync();
        var quote = await Quote(projectId, user.Id, ct);
        var balance = await db.WalletAccounts.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == user.Id, ct);
        return new(projectId, quote.Project.Title, quote.Seller.Name, quote.Amount / 100m, quote.OfferId != null, Balance(balance).Available, TransferMode(quote.Project));
    }
    public async Task<WalletDealResponse> CheckoutAsync(Guid projectId, WalletCheckoutRequest request, CancellationToken ct)
    {
        EnsureEnabled();
        var user = await access.GetCurrentUserAsync();
        var expected = Coins(request.ExpectedAmount);
        await using var tx = await locks.AcquireAsync("wallet", "sandbox", ct);
        var fingerprint = "checkout:" + projectId + ":" + expected;
        if (request.SellerOfferId.HasValue) fingerprint += ":" + request.SellerOfferId;
        var replay = await Replay(user.Id, request.RequestId, fingerprint, ct);
        if (replay != null) return Deal(await db.WalletDeals.SingleAsync(x => x.Id == replay.ResourceId, ct));
        var quote = await Quote(projectId, user.Id, ct, request.SellerOfferId);
        if (expected != quote.Amount) throw new ApiException(409, "Цена изменилась. Обновите страницу оплаты и проверьте сумму.");
        var account = await Account(user.Id, ct);
        var deal = new WalletDeal { ProjectId = projectId, BuyerId = user.Id, SellerId = quote.Seller.Id,
            TransferMode = TransferMode(quote.Project), ProjectTitle = quote.Project.Title, Amount = quote.Amount, OfferId = quote.OfferId };
        Record(account, "purchase-reserve", -deal.Amount, deal.Amount, deal.Id);
        if (request.SellerOfferId is Guid offerId)
        {
            var accepted = await db.Messages.SingleAsync(x => x.Id == offerId, ct);
            accepted.Accepted = true;
        }
        if (deal.TransferMode == "archive-instant")
        {
            deal.Status = "delivered";
            deal.DeliveryNote = "ZIP доступен в кабинете покупателя.";
        }
        db.WalletDeals.Add(deal);
        quote.Project.Reserved = true;
        Remember(user.Id, request.RequestId, fingerprint, deal.Id);
        db.Notify(deal.SellerId, "Тестовая сделка: средства зарезервированы за «" + deal.ProjectTitle + "»", "/wallet/deals/" + deal.Id);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Deal(deal);
    }
    public async Task<WalletDealResponse> GetDealAsync(Guid id, CancellationToken ct)
    {
        EnsureEnabled();
        var user = await access.GetCurrentUserAsync();
        var deal = await db.WalletDeals.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
        if (deal == null || deal.BuyerId != user.Id && deal.SellerId != user.Id && !user.Administrator()) throw new ApiException(404, "Сделка не найдена");
        return Deal(deal);
    }
    public async Task<WalletDealResponse> ActOnDealAsync(Guid id, WalletActionRequest request, CancellationToken ct)
    {
        EnsureEnabled();
        RequestValidator.Validate(request);
        var user = await access.GetCurrentUserAsync();
        long? verifiedRepository = null;
        if (request.Action == "confirm")
        {
            var pending = await db.WalletDeals.AsNoTracking().SingleOrDefaultAsync(d => d.Id == id && d.BuyerId == user.Id &&
                d.Status == "delivered" && d.TransferRepositoryId != null, ct);
            if (pending != null)
            {
                await transfers.VerifyReceiptAsync(pending, user, ct);
                verifiedRepository = pending.TransferRepositoryId;
            }
        }
        await using var tx = await locks.AcquireAsync("wallet", "sandbox", ct);
        var deal = await db.WalletDeals.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (deal == null || deal.BuyerId != user.Id && deal.SellerId != user.Id && !user.Administrator()) throw new ApiException(404, "Сделка не найдена");
        var note = request.Note?.Trim() ?? "";
        if (request.Action == "deliver")
        {
            if (user.Id != deal.SellerId) throw new ApiException(403, "Передачу отмечает продавец");
            if (deal.TransferMode == "github-request") throw new ApiException(409, "Начните передачу репозитория отдельной кнопкой в сделке");
            if (note.Length < 5) throw new ApiException(400, "Опишите, как передан проект, минимум 5 символов");
            if (deal.Status == "delivered" && deal.DeliveryNote == note) return Deal(deal);
            if (deal.Status != "reserved") throw new ApiException(409, "Сделка уже перешла на другой этап");
            deal.DeliveryNote = note;
            deal.Status = "delivered";
        }
        else if (request.Action == "confirm")
        {
            if (user.Id != deal.BuyerId) throw new ApiException(403, "Получение подтверждает покупатель");
            if (deal.Status == "completed") return Deal(deal);
            if (deal.Status != "delivered") throw new ApiException(409, "Дождитесь передачи проекта продавцом");
            if (deal.TransferRepositoryId != verifiedRepository) throw new ApiException(409, "Статус репозитория изменился. Повторите проверку.");
            var buyer = await Account(deal.BuyerId, ct);
            var seller = await Account(deal.SellerId, ct);
            Record(buyer, "purchase-completed", 0, -deal.Amount, deal.Id);
            Record(seller, "sale", deal.Amount, 0, deal.Id);
            deal.Status = "completed";
            var project = await db.Projects.SingleAsync(x => x.Id == deal.ProjectId, ct);
            project.Reserved = false;
            project.Sold = true;
        }
        else if (request.Action == "cancel")
        {
            if (deal.TransferRequestedAt is DateTime sent && sent > DateTime.UtcNow.AddMinutes(-2))
                throw new ApiException(409, "Дождитесь ответа GitHub перед оформлением возврата");
            if (user.Id == deal.BuyerId && deal.Status == "delivered" && !user.Administrator())
                throw new ApiException(409, "После передачи проекта возврат оформляет продавец или администратор");
            if (note.Length is < 3 or > 500) throw new ApiException(400, "Укажите причину возврата: от 3 до 500 символов");
            if (deal.Status == "cancelled") return Deal(deal);
            if (deal.Status is not ("reserved" or "delivered")) throw new ApiException(409, "Завершённую сделку нельзя отменить");
            Record(await Account(deal.BuyerId, ct), "purchase-refund", deal.Amount, -deal.Amount, deal.Id);
            deal.Status = "cancelled";
            deal.Resolution = note;
            (await db.Projects.SingleAsync(x => x.Id == deal.ProjectId, ct)).Reserved = false;
            if (user.Administrator()) db.AdminLogs.Add(new() { ActorId = user.Id, Action = "wallet-refund", Target = deal.Id.ToString(), Reason = note });
        }
        else throw new ApiException(400, "Неизвестное действие");
        deal.UpdatedAt = DateTime.UtcNow;
        db.Notify(deal.BuyerId, "Обновлена тестовая сделка «" + deal.ProjectTitle + "»", "/wallet/deals/" + deal.Id);
        db.Notify(deal.SellerId, "Обновлена тестовая сделка «" + deal.ProjectTitle + "»", "/wallet/deals/" + deal.Id);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Deal(deal);
    }
    public async Task<WalletWithdrawalResponse> WithdrawAsync(WalletAmountRequest request, CancellationToken ct)
    {
        EnsureEnabled();
        var user = await access.GetCurrentUserAsync();
        var amount = Coins(request.Amount);
        await using var tx = await locks.AcquireAsync("wallet", "sandbox", ct);
        var fingerprint = "withdraw:" + amount;
        var replay = await Replay(user.Id, request.RequestId, fingerprint, ct);
        if (replay != null) return Withdrawal(await db.WalletWithdrawals.SingleAsync(x => x.Id == replay.ResourceId, ct));
        var withdrawal = new WalletWithdrawal { UserId = user.Id, Amount = amount };
        Record(await Account(user.Id, ct), "withdrawal-reserve", -amount, amount, withdrawal.Id);
        db.WalletWithdrawals.Add(withdrawal);
        Remember(user.Id, request.RequestId, fingerprint, withdrawal.Id);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Withdrawal(withdrawal);
    }
    public async Task<WalletWithdrawalResponse> ActOnWithdrawalAsync(Guid id, WalletActionRequest request, CancellationToken ct)
    {
        EnsureEnabled();
        RequestValidator.Validate(request);
        var user = await access.GetCurrentUserAsync();
        await using var tx = await locks.AcquireAsync("wallet", "sandbox", ct);
        var withdrawal = await db.WalletWithdrawals.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (withdrawal == null || withdrawal.UserId != user.Id && !user.Administrator()) throw new ApiException(404, "Заявка не найдена");
        string status;
        if (request.Action == "cancel" && withdrawal.UserId == user.Id) status = "cancelled";
        else if (request.Action is "complete" or "reject" && user.Administrator()) status = request.Action == "complete" ? "completed" : "rejected";
        else throw new ApiException(403, "Обработать заявку может администратор; отменить — её автор");
        var note = request.Note?.Trim() ?? "";
        if (note.Length > 500 || (status is "completed" or "rejected") && note.Length < 3)
            throw new ApiException(400, "Укажите комментарий администратора: от 3 до 500 символов");
        if (withdrawal.Status == status) return Withdrawal(withdrawal);
        if (withdrawal.Status != "pending") throw new ApiException(409, "Заявка уже обработана");
        if (status == "completed" && await db.Users.AnyAsync(x => x.Id == withdrawal.UserId && x.Blocked, ct))
            throw new ApiException(409, "Аккаунт заблокирован. Отклоните заявку, чтобы вернуть средства на баланс.");
        Record(await Account(withdrawal.UserId, ct), status == "completed" ? "withdrawal-completed" : "withdrawal-refund",
            status == "completed" ? 0 : withdrawal.Amount, -withdrawal.Amount, withdrawal.Id);
        withdrawal.Status = status;
        withdrawal.Resolution = note;
        withdrawal.ResolvedAt = DateTime.UtcNow;
        if (status != "cancelled") db.AdminLogs.Add(new() { ActorId = user.Id, Action = "wallet-withdrawal-" + status, Target = id.ToString(), Reason = note });
        db.Notify(withdrawal.UserId, "Обновлена заявка на тестовый вывод", "/wallet");
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Withdrawal(withdrawal);
    }
    public async Task<WalletAdminResponse> AdminAsync(int page, CancellationToken ct)
    {
        EnsureEnabled();
        await access.GetAdministratorAsync();
        var offset = Offset(page);
        var deals = await db.WalletDeals.AsNoTracking().Where(x => x.Status == "reserved" || x.Status == "delivered")
            .OrderBy(x => x.CreatedAt).ThenBy(x => x.Id).Skip(offset).Take(PageSize + 1).ToListAsync(ct);
        var withdrawals = await db.WalletWithdrawals.AsNoTracking().Where(x => x.Status == "pending")
            .OrderBy(x => x.CreatedAt).ThenBy(x => x.Id).Skip(offset).Take(PageSize + 1).ToListAsync(ct);
        return new(deals.Take(PageSize).Select(Deal).ToArray(), withdrawals.Take(PageSize).Select(Withdrawal).ToArray(), deals.Count > PageSize || withdrawals.Count > PageSize);
    }
}
