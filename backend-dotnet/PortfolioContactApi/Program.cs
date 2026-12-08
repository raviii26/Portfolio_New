using System.Net;
using System.Text;
using PortfolioContactApi.Services;

var builder = WebApplication.CreateBuilder(args);

var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddSingleton<SqlContactRepository>();
builder.Services.AddHostedService<FrontendLauncherService>();

var configuredOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
var extraOrigins = (Environment.GetEnvironmentVariable("CORS_ORIGINS") ?? "")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

var allowedOrigins = configuredOrigins
    .Concat(extraOrigins)
    .Concat(["http://localhost:3000", "http://127.0.0.1:3000"])
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray();

builder.Services.AddCors(options =>
{
    options.AddPolicy("PortfolioCors", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseCors("PortfolioCors");

app.UseSwagger();
app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/swagger/v1/swagger.json", "Portfolio Contact API v1");
    options.RoutePrefix = "swagger";
});

app.MapGet("/", async (SqlContactRepository repo, CancellationToken ct) =>
{
    var rows = await repo.GetAllAsync(ct);
    var sb = new StringBuilder();
    sb.Append("""
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>Portfolio Contact API — SQL Server</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; background: #09090b; color: #f4f4f5; margin: 0; padding: 32px; }
            .wrap { max-width: 1000px; margin: 0 auto; }
            .top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 24px; }
            h1 { margin: 0; font-size: 24px; }
            .links a { color: #a855f7; text-decoration: none; margin-left: 16px; font-weight: 600; }
            .card { background: #18181b; border: 1px solid #27272a; border-radius: 12px; overflow: hidden; }
            table { width: 100%; border-collapse: collapse; font-size: 14px; }
            th, td { text-align: left; padding: 12px 16px; border-bottom: 1px solid #27272a; vertical-align: top; }
            th { background: #27272a; color: #a1a1aa; text-transform: uppercase; font-size: 11px; letter-spacing: 0.08em; }
            .empty { padding: 32px; text-align: center; color: #a1a1aa; }
          </style>
        </head>
        <body>
          <div class="wrap">
            <div class="top">
              <div>
                <h1>PortfolioContactDB — Contact Submissions</h1>
                <p style="color:#a1a1aa;margin:4px 0 0;font-size:13px;">ASP.NET Core Web API connected to SQL Server (dbo.Contacts)</p>
              </div>
              <div class="links">
                <a href="/swagger">Swagger UI</a>
                <a href="/api/contacts">JSON (/api/contacts)</a>
                <a href="/api/health">Health (/api/health)</a>
              </div>
            </div>
            <div class="card">
        """);

    if (rows.Count == 0)
    {
        sb.Append("<div class='empty'>No contact submissions in dbo.Contacts yet.</div>");
    }
    else
    {
        sb.Append("<table><thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Subject</th><th>Message</th><th>Created (UTC)</th></tr></thead><tbody>");
        foreach (var row in rows)
        {
            sb.Append($"<tr><td>#{row.Id}</td><td>{WebUtility.HtmlEncode(row.Name)}</td><td>{WebUtility.HtmlEncode(row.Email)}</td><td>{WebUtility.HtmlEncode(row.Subject)}</td><td>{WebUtility.HtmlEncode(row.Message)}</td><td>{row.CreatedAt:yyyy-MM-dd HH:mm:ss}</td></tr>");
        }
        sb.Append("</tbody></table>");
    }

    sb.Append("</div></div></body></html>");
    return Results.Content(sb.ToString(), "text/html");
});

app.MapControllers();

try
{
    using var scope = app.Services.CreateScope();
    var repo = scope.ServiceProvider.GetRequiredService<SqlContactRepository>();
    await repo.EnsureSchemaAsync();
}
catch (Exception ex)
{
    app.Logger.LogWarning(ex, "Could not verify SQL Server schema during startup.");
}

app.Run();
