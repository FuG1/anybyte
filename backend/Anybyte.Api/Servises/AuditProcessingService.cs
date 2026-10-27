using Microsoft.EntityFrameworkCore;

namespace Anybyte.Servises;
public sealed class AuditProcessingService(
    AppDb db,
    IRepositoryService repos,
    IConfiguration config,
    IAiExplanationService explanations) : IAuditProcessingService
{
    public async Task ProcessNextAsync(CancellationToken ct)
    {
        var stale = DateTime.UtcNow.AddMinutes(-3);
        var run = await db.Audits.Where(x => x.Status == "queued" || (x.Status == "running" && x.StartedAt < stale)).OrderBy(x => x.CreatedAt).FirstOrDefaultAsync(ct);
        if (run == null)
            return;
        if (run.Attempts >= 3)
        {
            run.Status = "failed";
            run.Error = "Превышено число попыток. Запустите аудит заново.";
            await db.SaveChangesAsync(ct);
            return;
        }

        var started = DateTime.UtcNow;
        var claimed = await db.Audits.Where(x => x.Id == run.Id && (x.Status == "queued" || (x.Status == "running" && x.StartedAt < stale))).ExecuteUpdateAsync(s => s.SetProperty(x => x.Status, "running").SetProperty(x => x.StartedAt, started).SetProperty(x => x.Attempts, x => x.Attempts + 1), ct);
        if (claimed == 0)
            return;
        await db.Entry(run).ReloadAsync(ct);
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(90));
        try
        {
            var project = await db.Projects.FindAsync([run.ProjectId], ct) ?? throw new ApiException(404, "Проект удалён");
            var user = await db.Users.FindAsync([run.UserId], ct) ?? throw new ApiException(404, "Пользователь удалён");
            if (user.Blocked || project.Deleted)
                throw new ApiException(403, "Аудит недоступен");
            object result;
            if (project.Source == "demo")
            {
                await Task.Delay(1500, timeout.Token);
                result = AuditReportFactory.CreateDemo(project);
            }
            else
            {
                byte[] zip = project.Source == "zip" ? await File.ReadAllBytesAsync(project.ArchivePath!, timeout.Token) : await repos.Snapshot(project, user, timeout.Token);
                var f = RepositoryInspector.Inspect(zip);
                project.StackJson = DataJson.Encode(f.Stack);
                if (project.Source == "zip")
                    project.LanguagesJson = DataJson.Encode(RepositoryInspector.Percent(f.LanguageBytes));
                var score = 35 + (f.Documentation ? 15 : 0) + (f.Tests ? 20 : 0) + (f.Lockfile ? 10 : 0) + (f.Launch ? 10 : 0) + (f.License ? 10 : 0);
                project.AuditScore = score;
                project.AuditSummary = $"Статически: {f.Files} файлов · {(f.Tests ? "есть признаки тестов" : "тесты не найдены")} · {(f.Documentation ? "есть README" : "нет README")}";
                var facts = new[]
                {
                    $"Рассмотрено файлов: {f.Files}; объём: {f.Bytes} байт.",
                    f.Documentation ? "README найден." : "README не найден.",
                    f.Tests ? "Найдены имена файлов тестов; тесты не запускались." : "Файлы с признаками тестов не найдены.",
                    f.Lockfile ? "Найден lock-файл зависимостей." : "Lock-файл не найден.",
                    f.License ? "Найден файл лицензии; условия не интерпретировались." : "Файл лицензии не найден.",
                    f.Launch ? "Найдена конфигурация запуска; запуск не проверен." : "Типовая конфигурация запуска не найдена."
                };
                var risks = new List<string>
                {
                    "Известные уязвимости и актуальность версий не проверены по внешней базе.",
                    "Качество архитектуры, работоспособность и права продавца не подтверждены."
                };
                if (f.SecretFiles)
                    risks.Add("Найдены имена потенциально чувствительных файлов. Содержимое не выводится; проверьте секреты и отзовите скомпрометированные ключи.");
                object? ai = null;
                if (run.AiConsent && config.GetValue<bool>("AI:Enabled") && !string.IsNullOrEmpty(config["AI:ApiKey"]))
                    ai = await explanations.ExplainAsync(f, timeout.Token);
                result = new
                {
                    mode = ai == null ? "static" : "ai-assisted",
                    score,
                    confidence = "Низкая: только статические признаки",
                    coverage = "Метаданные и структура файлов; код не выполнялся",
                    date = DateTime.UtcNow,
                    commitSha = project.CommitSha,
                    facts,
                    strengths = facts.Where(x => x.Contains("найден", StringComparison.OrdinalIgnoreCase) && !x.Contains("не найден")).ToArray(),
                    risks,
                    recommendations = new[]
                    {
                        "Проверить сборку и тесты в изолированной среде.",
                        "Проверить лицензии зависимостей и цепочку прав.",
                        "Обновить зависимости после проверки совместимости.",
                        "Уточнить состав активов, затраты и подтверждение спроса."
                    },
                    effort = "Не определён: нужна проверка сценариев продукта и ручное ревью.",
                    valuation = new
                    {
                        low = (int? )null,
                        high = (int? )null,
                        explanation = "Недостаточно данных для обоснованного ценового диапазона. Цена продавца не является оценкой аудита."
                    },
                    profitability = "Нет данных о выручке, расходах и спросе. Реальную рентабельность определить невозможно.",
                    monetization = new[]
                    {
                        "Гипотеза: подписка на размещённую версию продукта.",
                        "Гипотеза: лицензирование исходного кода или заказная доработка. Спрос требует проверки."
                    },
                    ai
                };
            }

            // Three-minute lease exceeds the enforced 90-second task budget; a restarted worker retries it.
            project.AuditAt = DateTime.UtcNow;
            if (project.Source == "demo")
                project.AuditScore ??= 82;
            run.Status = "completed";
            run.CompletedAt = DateTime.UtcNow;
            run.ResultJson = DataJson.Encode(result);
            db.Notify(user.Id, $"Аудит «{project.Title}» завершён", "/dashboard?tab=audits");
            await db.SaveChangesAsync(ct);
        }
        catch (Exception e)when (!ct.IsCancellationRequested)
        {
            run.Status = "failed";
            run.CompletedAt = DateTime.UtcNow;
            run.Error = e is ApiException ? e.Message : "Не удалось завершить анализ. Проверьте доступ и лимиты репозитория.";
            db.Notify(run.UserId, "Аудит не завершён. Подробности в кабинете.");
            await db.SaveChangesAsync(ct);
        }
    }
}
