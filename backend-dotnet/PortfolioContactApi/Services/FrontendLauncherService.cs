using System.Diagnostics;
using System.Net.Sockets;

namespace PortfolioContactApi.Services;

public sealed class FrontendLauncherService : IHostedService
{
    private readonly IWebHostEnvironment _environment;
    private readonly IConfiguration _configuration;
    private readonly ILogger<FrontendLauncherService> _logger;
    private Process? _frontendProcess;

    public FrontendLauncherService(
        IWebHostEnvironment environment,
        IConfiguration configuration,
        ILogger<FrontendLauncherService> logger)
    {
        _environment = environment;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task StartAsync(CancellationToken cancellationToken)
    {
        if (!_environment.IsDevelopment())
        {
            return;
        }

        var shouldLaunch = string.Equals(
            _configuration["LAUNCH_FRONTEND"],
            "true",
            StringComparison.OrdinalIgnoreCase);

        if (!shouldLaunch)
        {
            return;
        }

        if (await IsPortOpenAsync("127.0.0.1", 3000, cancellationToken))
        {
            _logger.LogInformation("Next.js frontend is already running on http://localhost:3000.");
            return;
        }

        var frontendRoot = FindPortfolioRoot(_environment.ContentRootPath);
        if (frontendRoot is null)
        {
            _logger.LogWarning("Could not locate Next.js package.json from {ContentRoot}.", _environment.ContentRootPath);
            return;
        }

        try
        {
            var startInfo = new ProcessStartInfo
            {
                FileName = OperatingSystem.IsWindows() ? "cmd.exe" : "npm",
                Arguments = OperatingSystem.IsWindows() ? "/c npm run dev:next" : "run dev:next",
                WorkingDirectory = frontendRoot,
                UseShellExecute = false,
                CreateNoWindow = true,
            };

            _frontendProcess = Process.Start(startInfo);
            _logger.LogInformation("Started Next.js frontend in {FrontendRoot} (http://localhost:3000).", frontendRoot);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to auto-launch Next.js frontend.");
        }
    }

    public Task StopAsync(CancellationToken cancellationToken)
    {
        if (_frontendProcess is { HasExited: false })
        {
            try
            {
                _frontendProcess.Kill(entireProcessTree: true);
                _frontendProcess.Dispose();
            }
            catch (Exception ex)
            {
                _logger.LogDebug(ex, "Error stopping Next.js frontend process.");
            }
        }

        return Task.CompletedTask;
    }

    private static string? FindPortfolioRoot(string startPath)
    {
        var dir = new DirectoryInfo(startPath);
        while (dir is not null)
        {
            var pkg = Path.Combine(dir.FullName, "package.json");
            if (File.Exists(pkg))
            {
                return dir.FullName;
            }
            dir = dir.Parent;
        }
        return null;
    }

    private static async Task<bool> IsPortOpenAsync(string host, int port, CancellationToken cancellationToken)
    {
        try
        {
            using var client = new TcpClient();
            using var cts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            cts.CancelAfter(600);
            await client.ConnectAsync(host, port, cts.Token);
            return true;
        }
        catch
        {
            return false;
        }
    }
}
