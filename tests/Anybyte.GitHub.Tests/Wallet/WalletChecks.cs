using Anybyte.Data;
using Anybyte.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using System.Net.Http.Json;
using System.Text.Json;

namespace Anybyte.GitHub.Tests;

public static class WalletChecks
{
    public static async Task RunAsync(IServiceProvider services, string origin, IConfiguration config, Action<bool, string> check)
    {
        using var buyer = new BrowserClient(origin);
        using var seller = new BrowserClient(origin);
        using var outsider = new BrowserClient(origin);
        using var admin = new BrowserClient(origin);
        using var moderator = new BrowserClient(origin);
        using var guest = new BrowserClient(origin);
        foreach (var client in new[] { buyer, seller, outsider, admin, moderator })
            await client.Register("wallet-" + Guid.NewGuid().ToString("N"));
        async Task<Guid> UserId(BrowserClient client) => (await client.Session()).GetProperty("user").GetProperty("id").GetGuid();
        var buyerId = await UserId(buyer);
        var sellerId = await UserId(seller);
        var adminId = await UserId(admin);
        var moderatorId = await UserId(moderator);
        var adminEmail = (await admin.Session()).GetProperty("user").GetProperty("email").GetString();
        var moderatorEmail = (await moderator.Session()).GetProperty("user").GetProperty("email").GetString();
        var project = new Project { SellerId = sellerId, Title = "Wallet escrow fixture", Source = "demo", Review = "approved", Price = 100, RightsConfirmed = true };
        var chat = new Conversation { ProjectId = project.Id, BuyerId = buyerId, SellerId = sellerId };
        var offer = new Message { ConversationId = chat.Id, SenderId = buyerId, Text = "Eighty", Offer = 80, Accepted = true };
        async Task Db(Func<AppDb, Task> action)
        {
            await using var scope = services.CreateAsyncScope();
            await action(scope.ServiceProvider.GetRequiredService<AppDb>());
        }
        await Db(async db => {
            (await db.Users.FindAsync(adminId))!.Role = "Admin";
            (await db.Users.FindAsync(moderatorId))!.Role = "Moderator";
            (await db.Users.FindAsync(sellerId))!.DemoGitHub = true;
            db.Projects.Add(project); db.Conversations.Add(chat); db.Messages.Add(offer);
            await db.SaveChangesAsync();
        });
        // Role changes invalidate old sessions; sign in with the current role.
        foreach (var (client, email) in new[] { (admin, adminEmail), (moderator, moderatorEmail) })
        {
            await client.Session();
            await client.Json("/api/auth/login", HttpMethod.Post, new { email, password = "TestPassword2026!" });
            await client.Session();
        }
        async Task<JsonElement> Post(BrowserClient client, string path, object body, int expected = 200) =>
            await client.Json("/api/wallet/" + path, HttpMethod.Post, body, expected);
        async Task Balance(BrowserClient client, decimal available, decimal reserved, string name)
        {
            var b = (await client.Json("/api/wallet")).GetProperty("balance");
            check(b.GetProperty("available").GetDecimal() == available && b.GetProperty("reserved").GetDecimal() == reserved, name);
        }
        var previous = config["Wallet:Enabled"];
        config["Wallet:Enabled"] = "false";
        await buyer.Json("/api/wallet", expected: 404);
        config["Wallet:Enabled"] = "true";
        try
        {
            await guest.Json("/api/wallet", expected: 401);
            check((await buyer.Session()).GetProperty("walletEnabled").GetBoolean(), "Session advertises enabled test wallet");
            using (var http = new HttpClient(new HttpClientHandler { UseProxy = false, CookieContainer = buyer.Cookies }) { BaseAddress = new(origin) })
            using (var response = await http.PostAsJsonAsync("/api/wallet/top-up", new { requestId = Guid.NewGuid(), amount = 10 }))
                check((int)response.StatusCode == 400, "Wallet mutation requires CSRF");
            foreach (var amount in new[] { -1m, 0m, 0.001m, 1000001m })
                await Post(buyer, "top-up", new { requestId = Guid.NewGuid(), amount }, 400);
            await Post(buyer, "top-up", new { requestId = Guid.Empty, amount = 10 }, 400);
            var topUp = new { requestId = Guid.NewGuid(), amount = 1000 };
            await Task.WhenAll(Post(buyer, "top-up", topUp), Post(buyer, "top-up", topUp));
            await Balance(buyer, 1000, 0, "Concurrent duplicate top-up credits once");
            await Post(buyer, "top-up", new { topUp.requestId, amount = 1001 }, 409);
            await buyer.Json("/api/wallet?page=0", expected: 400);
            await seller.Json("/api/wallet/quote/" + project.Id, expected: 400);
            var quote = await buyer.Json("/api/wallet/quote/" + project.Id);
            check(quote.GetProperty("amount").GetDecimal() == 80 && quote.GetProperty("negotiated").GetBoolean(), "Checkout uses the buyer's accepted offer");
            await Post(buyer, "checkout/" + project.Id, new { requestId = Guid.NewGuid(), expectedAmount = 100 }, 409);
            var checkout = new { requestId = Guid.NewGuid(), expectedAmount = 80 };
            var deal = await Post(buyer, "checkout/" + project.Id, checkout);
            var dealId = deal.GetProperty("id").GetGuid();
            check((await Post(buyer, "checkout/" + project.Id, checkout)).GetProperty("id").GetGuid() == dealId, "Checkout retry returns the same deal");
            await Post(buyer, "checkout/" + project.Id, new { requestId = Guid.NewGuid(), expectedAmount = 80 }, 409);
            await Balance(buyer, 920, 80, "Purchase reserves buyer funds");
            await Balance(seller, 0, 0, "Seller receives nothing before confirmation");
            check(await admin.Status("/api/admin/projects/" + project.Id, HttpMethod.Post,
                new { action = "delete", reason = "Moderation during escrow" }) == 409,
                "A project with reserved funds survives administrative deletion");
            await seller.Json("/api/projects/" + project.Id + "/state/hide", HttpMethod.Post, expected: 409);
            await seller.Json("/api/projects/" + project.Id + "/submit", HttpMethod.Post, expected: 409);
            check((await buyer.Json("/api/projects/" + project.Id)).GetProperty("status").GetString() == "reserved", "Reserved project remains readable");
            var catalog = await buyer.Json("/api/projects?seller=" + sellerId);
            check(!catalog.GetProperty("items").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == project.Id), "Reserved project leaves catalog");
            await outsider.Json("/api/wallet/deals/" + dealId, expected: 404);
            await Post(buyer, "deals/" + dealId, new { action = "deliver", note = "Delivered fixture" }, 403);
            await Post(seller, "deals/" + dealId, new { action = "confirm" }, 403);
            await Post(buyer, "deals/" + dealId, new { action = "confirm" }, 409);
            await Post(seller, "deals/" + dealId, new { action = "deliver", note = "Delivered fixture" });
            await Post(buyer, "deals/" + dealId, new { action = "cancel", note = "Changed mind" }, 409);
            await Task.WhenAll(Post(buyer, "deals/" + dealId, new { action = "confirm" }), Post(buyer, "deals/" + dealId, new { action = "confirm" }));
            await Balance(buyer, 920, 0, "Concurrent confirmation consumes reserve once");
            await Balance(seller, 80, 0, "Confirmation credits seller exactly once");
            await Post(buyer, "deals/" + dealId, new { action = "cancel", note = "Too late" }, 409);
            check((await buyer.Json("/api/projects/" + project.Id)).GetProperty("status").GetString() == "sold", "Completed test purchase marks project sold");

            var withdrawal = new { requestId = Guid.NewGuid(), amount = 30 };
            var w = await Post(seller, "withdrawals", withdrawal);
            var wid = w.GetProperty("id").GetGuid();
            check((await Post(seller, "withdrawals", withdrawal)).GetProperty("id").GetGuid() == wid, "Withdrawal retry creates one request");
            await Balance(seller, 50, 30, "Pending withdrawal reserves funds");
            await Post(seller, "withdrawals", new { requestId = Guid.NewGuid(), amount = 51 }, 409);
            await Post(outsider, "withdrawals/" + wid, new { action = "cancel" }, 404);
            await Post(moderator, "withdrawals/" + wid, new { action = "complete", note = "Test payout" }, 404);
            await moderator.Json("/api/wallet/admin", expected: 403);
            await Post(seller, "withdrawals/" + wid, new { action = "complete", note = "Test payout" }, 403);
            await Post(admin, "withdrawals/" + wid, new { action = "complete", note = "Test payout" });
            await Post(admin, "withdrawals/" + wid, new { action = "complete", note = "Test payout" });
            await Balance(seller, 50, 0, "Administrator completes fake payout once");
            var rejected = await Post(seller, "withdrawals", new { requestId = Guid.NewGuid(), amount = 20 });
            await Post(admin, "withdrawals/" + rejected.GetProperty("id").GetGuid(), new { action = "reject", note = "Test rejection" });
            await Balance(seller, 50, 0, "Rejected withdrawal restores funds");
            var cancelled = await Post(seller, "withdrawals", new { requestId = Guid.NewGuid(), amount = 20 });
            await Post(seller, "withdrawals/" + cancelled.GetProperty("id").GetGuid(), new { action = "cancel" });
            await Balance(seller, 50, 0, "Owner can cancel pending withdrawal");
            var competing = await Task.WhenAll(seller.Status("/api/wallet/withdrawals", HttpMethod.Post, new { requestId = Guid.NewGuid(), amount = 40 }), seller.Status("/api/wallet/withdrawals", HttpMethod.Post, new { requestId = Guid.NewGuid(), amount = 40 }));
            check(competing.Order().SequenceEqual(new[] { 200, 409 }), "Concurrent withdrawals cannot overspend available funds");
            await Balance(seller, 10, 40, "Failed concurrent withdrawal leaves no partial changes");

            var second = new Project { SellerId = sellerId, Title = "Refund fixture", Source = "github", Review = "approved", Price = 100 };
            await Db(async db => { db.Projects.Add(second); await db.SaveChangesAsync(); });
            await buyer.Json("/api/wallet/quote/" + second.Id, expected: 409);
            await Db(async db => { (await db.Projects.FindAsync(second.Id))!.TestCheckoutEnabled = true; await db.SaveChangesAsync(); });
            var refund = await Post(buyer, "checkout/" + second.Id, new { requestId = Guid.NewGuid(), expectedAmount = 100 });
            var refundId = refund.GetProperty("id").GetGuid();
            await Post(buyer, "deals/" + refundId, new { action = "cancel", note = "Test cancellation" });
            await Balance(buyer, 920, 0, "Buyer cancellation before delivery refunds all funds");
            var again = await Post(buyer, "checkout/" + second.Id, new { requestId = Guid.NewGuid(), expectedAmount = 100 });
            var againId = again.GetProperty("id").GetGuid();
            await Post(seller, "deals/" + againId, new { action = "deliver", note = "Fixture delivery" });
            await Post(admin, "deals/" + againId, new { action = "confirm" }, 403);
            await Post(admin, "deals/" + againId, new { action = "cancel", note = "Dispute refund" });
            await Balance(buyer, 920, 0, "Admin resolves delivered deal with full refund");
            check((await buyer.Json("/api/projects/" + second.Id)).GetProperty("status").GetString() == "selling", "Refund releases project for another purchase");
            await Post(outsider, "top-up", new { requestId = Guid.NewGuid(), amount = 200 });
            var buyers = await Task.WhenAll(
                buyer.Status("/api/wallet/checkout/" + second.Id, HttpMethod.Post, new { requestId = Guid.NewGuid(), expectedAmount = 100 }),
                outsider.Status("/api/wallet/checkout/" + second.Id, HttpMethod.Post, new { requestId = Guid.NewGuid(), expectedAmount = 100 }));
            check(buyers.Order().SequenceEqual(new[] { 200, 409 }), "Two buyers cannot reserve the same project");
            Guid activeId = default;
            await Db(async db => activeId = (await db.WalletDeals.SingleAsync(x => x.ProjectId == second.Id && x.Status == "reserved")).Id);
            await Post(seller, "deals/" + activeId, new { action = "deliver", note = "Fixture transfer" });
            await Post(seller, "deals/" + activeId, new { action = "cancel", note = "Seller refund" });
            await Balance(buyer, 920, 0, "Seller refund restores original buyer balance after competing checkouts");
            await Balance(outsider, 200, 0, "Seller refund restores competing buyer balance");
            var chat2 = await buyer.Json("/api/conversations", HttpMethod.Post, new { projectId = second.Id });
            var path = "/api/conversations/" + chat2.GetProperty("id").GetGuid() + "/messages";
            var initial = (await buyer.Json(path, HttpMethod.Post, new { text = "Counter me", offer = 90 })).GetProperty("id").GetGuid();
            var counter = (await seller.Json(path, HttpMethod.Post, new { text = "Counter", offer = 89 })).GetProperty("id").GetGuid();
            await seller.Json("/api/messages/" + initial + "/accept", HttpMethod.Post, expected: 409);
            await buyer.Json("/api/messages/" + counter + "/withdraw", HttpMethod.Post, expected: 403);
            await buyer.Json("/api/messages/" + counter + "/decline", HttpMethod.Post);
            await Post(buyer, "checkout/" + second.Id, new { requestId = Guid.NewGuid(), expectedAmount = 89, sellerOfferId = counter }, 409);
            var withdrawn = (await seller.Json(path, HttpMethod.Post, new { text = "Withdraw me", offer = 88 })).GetProperty("id").GetGuid();
            await seller.Json("/api/messages/" + withdrawn + "/withdraw", HttpMethod.Post);
            var finalOffer = (await seller.Json(path, HttpMethod.Post, new { text = "Final", offer = 85 })).GetProperty("id").GetGuid();
            var accept = new { requestId = Guid.NewGuid(), expectedAmount = 85, sellerOfferId = finalOffer };
            await Post(outsider, "checkout/" + second.Id, accept, 409);
            var payment = await Post(buyer, "checkout/" + second.Id, accept);
            await Balance(buyer, 835, 85, "Accepting a seller offer reserves its exact amount");
            await Post(buyer, "checkout/" + second.Id, accept);
            await Balance(buyer, 835, 85, "Retry of a seller offer cannot reserve twice");
            await Post(buyer, "deals/" + payment.GetProperty("id").GetGuid(), new { action = "cancel", note = "Buyer test refund" });
            var outsiderId = await UserId(outsider);
            await Db(async db => { db.Blocks.Add(new() { UserId = sellerId, BlockedId = outsiderId }); await db.SaveChangesAsync(); });
            await outsider.Json("/api/wallet/quote/" + second.Id, expected: 403);
            check(true, "Blocked counterparty cannot obtain checkout quote");
            await Db(async db => {
                var account = await db.WalletAccounts.AsNoTracking().SingleAsync(x => x.UserId == buyerId);
                var entries = await db.WalletEntries.Where(x => x.UserId == buyerId).ToListAsync();
                check(entries.Sum(x => x.AvailableChange) == account.Available && entries.Sum(x => x.ReservedChange) == account.Reserved, "Durable journal reconciles with stored wallet balance");
                check(await db.AdminLogs.AnyAsync(x => x.Action == "wallet-refund" && x.Target == againId.ToString()), "Administrative refunds leave an audit record");
            });
            using (var scope = services.CreateScope())
            {
                var token = scope.ServiceProvider.GetRequiredService<Anybyte.Interface.IGitHubTokenService>().Protect(new("ghu_test"));
                var fake = (FakeGitHub)scope.ServiceProvider.GetRequiredService<IHttpClientFactory>();
                await MarketplaceReviewChecks.RepositoryTransferAsync(Db, buyer, seller, outsider, buyerId, sellerId, token, fake, check);
            }
            await MarketplaceReviewChecks.RunAsync(Db, buyer, seller, admin, moderator, outsider, project.Id, chat.Id, sellerId, buyerId, adminId, check);
        }
        finally { config["Wallet:Enabled"] = previous; }
    }
}
