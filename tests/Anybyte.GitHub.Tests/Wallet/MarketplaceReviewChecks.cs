using Anybyte.Data;
using Anybyte.Models;
using Microsoft.EntityFrameworkCore;

namespace Anybyte.GitHub.Tests;

internal static class MarketplaceReviewChecks
{
    public static async Task RepositoryTransferAsync(Func<Func<AppDb, Task>, Task> withDb, BrowserClient buyer, BrowserClient seller,
        BrowserClient outsider, Guid buyerId, Guid sellerId, string encryptedToken, FakeGitHub github, Action<bool, string> check)
    {
        var listing = new Project { SellerId = sellerId, Source = "github", Repository = "fixture-seller/sale",
            TestCheckoutEnabled = true, AllowSourceTransfer = true, Title = "GitHub transfer fixture", Review = "approved", Price = 2 };
        await withDb(async db =>
        {
            var owner = (await db.Users.FindAsync(sellerId))!;
            var recipient = (await db.Users.FindAsync(buyerId))!;
            owner.GitHubId = "999811"; owner.GitHubLogin = "fixture-seller"; owner.ProtectedToken = encryptedToken; owner.DemoGitHub = false;
            recipient.GitHubId = "999812"; recipient.GitHubLogin = "fixture-buyer"; recipient.ProtectedToken = encryptedToken;
            db.Projects.Add(listing);
            await db.SaveChangesAsync();
        });
        var checkout = await buyer.Json("/api/wallet/checkout/" + listing.Id, HttpMethod.Post, new { requestId = Guid.NewGuid(), expectedAmount = 2 });
        var deal = "/api/wallet/deals/" + checkout.GetProperty("id").GetGuid();
        var route = deal + "/repository-transfer";
        await buyer.Json(route, expected: 404);
        await outsider.Json(route, expected: 404);
        var target = await seller.Json(route);
        await seller.Json(route, HttpMethod.Post, new { repositoryId = 1, repository = "fixture-seller/sale", recipient = "other", recipientId = "1" }, 409);
        check(github.TransferAttempts == 0, "Checkout, preview and mismatched confirmation never transfer a repository");
        github.RejectTransfer = true;
        await seller.Json(route, HttpMethod.Post, target, 409);
        check((await buyer.Json(deal)).GetProperty("status").GetString() == "reserved", "GitHub rejection leaves seller able to retry");
        github.RejectTransfer = false;
        await seller.Json(route, HttpMethod.Post, target);
        await seller.Json(route, HttpMethod.Post, target, 409);
        await buyer.Json(deal, HttpMethod.Post, new { action = "confirm" }, 409);
        github.TransferAcceptedByBuyer = true;
        var completed = await buyer.Json(deal, HttpMethod.Post, new { action = "confirm" });
        check(github.TransferAttempts == 2 && completed.GetProperty("status").GetString() == "completed",
            "Repository transfer targets the confirmed account once and verifies its GitHub ownership before settlement");
    }

    public static async Task RunAsync(Func<Func<AppDb, Task>, Task> withDb, BrowserClient buyer, BrowserClient seller,
        BrowserClient admin, BrowserClient moderator, BrowserClient outsider, Guid soldId, Guid chatId,
        Guid sellerId, Guid buyerId, Guid adminId, Action<bool, string> check)
    {
        var purchases = (await buyer.Json("/api/dashboard")).GetProperty("purchases");
        check(purchases.EnumerateArray().Any(p => p.GetProperty("projectTitle").GetString() == "Wallet escrow fixture"),
            "Buyer receives a permanent cabinet record after confirmation");
        var file = Path.GetTempFileName();
        try
        {
            foreach (var mode in new[] { "none", "manual", "instant" })
            {
                var listing = new Project { SellerId = sellerId, Title = "Archive transfer fixture", Source = "zip",
                    TestCheckoutEnabled = true, AllowSourceTransfer = mode != "none", InstantArchiveDelivery = mode == "instant", ArchivePath = file, Review = "approved", Price = 1 };
                await withDb(async db => { db.Projects.Add(listing); await db.SaveChangesAsync(); });
                var deal = await buyer.Json("/api/wallet/checkout/" + listing.Id, HttpMethod.Post,
                    new { requestId = Guid.NewGuid(), expectedAmount = 1 });
                var route = "/api/wallet/deals/" + deal.GetProperty("id").GetGuid();
                var download = "/api/projects/" + listing.Id + "/archive";
                var row = (await buyer.Json("/api/dashboard")).GetProperty("purchases").EnumerateArray().Single(p => p.GetProperty("projectId").GetGuid() == listing.Id);
                check(row.GetProperty("archiveAvailable").GetBoolean() == (mode == "instant"), "Dashboard download mode: " + mode);
                if (mode != "instant")
                {
                    await buyer.Json(download, expected: 404);
                    await seller.Json(route, HttpMethod.Post, new { action = "deliver", note = "Archive ready" });
                }
                else
                    await buyer.Json(route, HttpMethod.Post, new { action = "cancel", note = "After automatic delivery" }, 409);
                check(await buyer.Status(download, HttpMethod.Get, new { }) == (mode != "none" ? 200 : 404),
                    "Delivered archive honors listing consent: " + mode);
                await outsider.Json(download, expected: 404);
                await seller.Json(route, HttpMethod.Post, new { action = "cancel", note = "Test refund" });
                await buyer.Json(download, expected: 404);
            }
        }
        finally { File.Delete(file); }

        var draft = new Project { SellerId = sellerId, Title = "Draft removal fixture", Review = "draft" };
        await withDb(async db => { db.Projects.Add(draft); await db.SaveChangesAsync(); });
        await buyer.Json("/api/projects/" + draft.Id + "/state/delete", HttpMethod.Post, expected: 403);
        await seller.Json("/api/projects/" + draft.Id + "/state/delete", HttpMethod.Post);
        await seller.Json("/api/projects/" + soldId + "/state/request-delete", HttpMethod.Post, expected: 409);
        await admin.Json("/api/admin/projects/" + soldId, HttpMethod.Post, new { action = "delete", reason = "Requires owner" }, 403);
        var message = await seller.Json("/api/conversations/" + chatId + "/messages", HttpMethod.Post, new { text = "Reported test text" });
        var messageId = message.GetProperty("id").GetGuid();
        await buyer.Json("/api/reports", HttpMethod.Post, new { messageId, reason = "Fixture violation" });
        Guid reportId = default;
        await withDb(async db => reportId = await db.Reports.Where(r => r.MessageId == messageId).Select(r => r.Id).SingleAsync());
        var reportPath = "/api/admin/reports/" + reportId;
        await moderator.Json(reportPath, HttpMethod.Post, new { decision = "clarify", reason = "Provide more information" });
        await moderator.Json(reportPath, HttpMethod.Post, new { decision = "hide-message", reason = "Fixture verified" });
        await moderator.Json(reportPath, HttpMethod.Post, new { decision = "dismiss", reason = "Repeat resolution" }, 409);
        var history = await buyer.Json("/api/conversations/" + chatId + "/messages");
        check(history.EnumerateArray().Single(m => m.GetProperty("id").GetGuid() == messageId).GetProperty("text").GetString() == "Сообщение скрыто модератором",
            "A hidden message is redacted in the participant's chat");
        await withDb(async db => {
            var report = await db.Reports.SingleAsync(r => r.Id == reportId);
            check(report.MessageSnapshot == "Reported test text" && report.DiscussionId.HasValue, "Moderation keeps the evidence and clarification history");
        });
        await buyer.Json("/api/reports", HttpMethod.Post, new { projectId = soldId, reason = "Review listing removal" });
        await withDb(async db => reportId = await db.Reports.Where(r => r.ProjectId == soldId && r.Reason == "Review listing removal").Select(r => r.Id).SingleAsync());
        await moderator.Json("/api/admin/reports/" + reportId, HttpMethod.Post, new { decision = "request-delete", reason = "Approve listing removal" });
        var ban = new { blocked = true, expectedBlocked = false, reason = "Fixture moderator sanction", durationMinutes = 60 };
        await moderator.Json("/api/admin/users/" + adminId, HttpMethod.Post, ban, 403);
        await moderator.Json("/api/admin/users/" + buyerId, HttpMethod.Post, ban);
        var email = (await admin.Session()).GetProperty("user").GetProperty("email").GetString();
        await withDb(async db => { (await db.Users.FindAsync(adminId))!.Role = "Owner"; await db.SaveChangesAsync(); });
        await admin.Session();
        await admin.Json("/api/auth/login", HttpMethod.Post, new { email, password = "TestPassword2026!" });
        await admin.Session();
        await admin.Json("/api/admin/projects/" + soldId, HttpMethod.Post, new { action = "reject-delete", reason = "Retain original listing" });
        await withDb(async db => {
            check(!((await db.Projects.FindAsync(soldId))!.Deleted) && (await db.Reports.FindAsync(reportId))!.Status == "resolved",
                "Owner rejection keeps the project and completes the associated report");
        });
        await seller.Json("/api/projects/" + soldId + "/state/delete", HttpMethod.Post);
        await outsider.Json("/api/projects/" + soldId, expected: 404);
        await withDb(async db => check(await db.UserBans.AnyAsync(b => b.UserId == buyerId && b.Until != null), "Moderator ban applies to a regular account with the chosen duration"));
    }
}
