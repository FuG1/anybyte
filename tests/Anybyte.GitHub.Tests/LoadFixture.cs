using Anybyte.Data;
using Anybyte.Extensions;
using Anybyte.Controllers;
using Anybyte.Middleware;
using Anybyte.Models;
using Anybyte.Servises;
using Anybyte.Hubs;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace Anybyte.GitHub.Tests;
public static class LoadFixture
{
    public static async Task RunAsync()
    {
        var root=Path.Combine(Directory.GetCurrentDirectory(),"artifacts/coursework/extended/load-host");
        Directory.CreateDirectory(root);
        var name="anybyte_load_"+Guid.NewGuid().ToString("N");
        await using(var c=new Npgsql.NpgsqlConnection("Host=127.0.0.1;Port=55440;Database=postgres;Username=fixture;Pooling=false"))
        {
            await c.OpenAsync();
            await using var q=new Npgsql.NpgsqlCommand($"CREATE DATABASE \"{name}\" TEMPLATE template0 LOCALE_PROVIDER builtin BUILTIN_LOCALE 'C.UTF-8'",c);
            await q.ExecuteNonQueryAsync();
        }
        var builder=WebApplication.CreateBuilder(new WebApplicationOptions{EnvironmentName="Development",ContentRootPath=root});
        builder.Configuration.Sources.Clear();
        builder.Configuration.AddInMemoryCollection(new Dictionary<string,string?>{
            ["Demo:Enabled"]="false",["Database:Provider"]="Postgres",["ConnectionStrings:Default"]=$"Host=127.0.0.1;Port=55440;Database={name};Username=fixture;Maximum Pool Size=50",
            ["AI:Enabled"]="false",["Email:Enabled"]="false"});
        builder.WebHost.UseUrls("http://127.0.0.1:5094");builder.Logging.ClearProviders();builder.Logging.AddConsole();builder.Logging.SetMinimumLevel(LogLevel.Warning);
        builder.Services.AddAnybyte(builder.Configuration,builder.Environment);
        // Isolated fixture: no background file scans or external providers. HTTP security remains active.
        foreach(var service in builder.Services.Where(x=>x.ServiceType==typeof(IHostedService)).ToArray())builder.Services.Remove(service);
        builder.Services.AddSingleton<IDataProtectionProvider>(new EphemeralDataProtectionProvider());
        builder.Services.AddControllers().AddApplicationPart(typeof(GitHubController).Assembly);
        await using var app=builder.Build();
        app.UseMiddleware<ApiExceptionMiddleware>();app.UseMiddleware<SecurityHeadersMiddleware>();app.UseRouting();app.UseRateLimiter();
        app.UseMiddleware<BanExpiryMiddleware>();app.UseAuthentication();app.UseMiddleware<AccountBanMiddleware>();app.UseAuthorization();app.UseMiddleware<CsrfMiddleware>();
        app.MapControllers();app.MapHub<ChatHub>("/hubs/chat");
        await using(var scope=app.Services.CreateAsyncScope())
        {
            var db=scope.ServiceProvider.GetRequiredService<AppDb>();await DatabaseMigrations.ApplyAsync(db);
            var sellers=Enumerable.Range(0,200).Select(i=>new User{Name=$"Load seller {i}",Email=$"load{i}@example.invalid"}).ToArray();
            db.Users.AddRange(sellers);await db.SaveChangesAsync();
            for(int start=0;start<10000;start+=250)
            {
                for(int i=start;i<start+250;i++)db.Projects.Add(new Project{SellerId=sellers[i%200].Id,Title=$"Project {i} {(i%2==0?"React CRM":"Python analytics")}",Tagline="Synthetic load fixture",Description=new string('x',1000),Price=1000+i*10,Review="approved",StackJson=i%2==0?"[\"React\",\"TypeScript\"]":"[\"Python\"]",Category=i%3==0?"SaaS":"Web",Views=i%1000,AuditScore=i%101,RightsConfirmed=true});
                await db.SaveChangesAsync();db.ChangeTracker.Clear();
            }
            await db.Database.ExecuteSqlRawAsync("ANALYZE");
            var ids=await db.Projects.OrderBy(p=>p.Id).Take(100).Select(p=>p.Id).ToArrayAsync();
            await File.WriteAllTextAsync(Path.Combine(root,"fixture.json"),JsonSerializer.Serialize(new{database=name,projects=10000,sellers=200,ids,processId=Environment.ProcessId,postgres="18",security="rate limiter, auth, CSRF unchanged",backgroundWorkers=false}));
        }
        Console.WriteLine("LOAD_FIXTURE_READY http://127.0.0.1:5094");await app.RunAsync();
    }
}
