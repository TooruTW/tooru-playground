using System.ComponentModel;
using System.Diagnostics;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

internal static class OrcaLogin
{
    private static readonly string OrcaExecutable = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "Programs", "orca", "resources", "bin", "orca.exe");

    public static async Task<int> Run(string? alias = null, string? url = null, string? page = null)
    {
        if (!File.Exists(OrcaExecutable))
        {
            Console.Error.WriteLine("找不到 Orca 命令列工具。登入填表目前僅支援 Orca 瀏覽器，請確認已安裝 Orca 後再試。");
            return 1;
        }

        if (url is null)
        {
            Console.Write("完整登入網址：");
            url = Console.ReadLine()?.Trim();
        }
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https"))
        {
            Console.Error.WriteLine("請輸入完整的 HTTP 或 HTTPS 登入網址。");
            return 1;
        }
        try
        {
            while (page is null)
            {
                using var document = JsonDocument.Parse(await Invoke(["tab", "list", "--json"]));
                var pages = document.RootElement.GetProperty("result").GetProperty("tabs").EnumerateArray()
                    .Where(tab => tab.GetProperty("url").GetString() == url)
                    .Select(tab => tab.GetProperty("browserPageId").GetString())
                    .ToArray();
                if (pages is [string matchedPage])
                {
                    page = matchedPage;
                    break;
                }
                if (pages.Length > 0)
                {
                    Console.Error.WriteLine("無法判定目標分頁，請用 --page 指定。");
                    return 1;
                }
                Console.Error.WriteLine("找不到這個登入分頁。請在目標 Orca 專案中開啟瀏覽器，前往剛才輸入的網址。");
                if (alias is not null)
                    return 1;
                if (!ConfirmRetry())
                    return 0;
            }
        }
        catch (Exception e) when (e is JsonException or KeyNotFoundException or IOException or Win32Exception or InvalidOperationException)
        {
            Console.Error.WriteLine("無法取得 Orca 分頁清單。");
            return 1;
        }
        if (alias is null)
        {
            Console.Write("已找到登入分頁。請輸入帳號別名：");
            alias = Console.ReadLine()?.Trim();
        }
        if (string.IsNullOrWhiteSpace(alias) || alias.Any(char.IsControl))
        {
            Console.Error.WriteLine("請輸入有效的帳號別名。");
            return 1;
        }
        return await FillPage(alias, page, url!);
    }

    private static bool ConfirmRetry()
    {
        while (true)
        {
            Console.Write("開好後輸入 y 重新檢查，或輸入 n 結束：");
            switch (Console.ReadLine()?.Trim().ToLowerInvariant())
            {
                case "y": return true;
                case "n":
                case null: return false;
            }
        }
    }

    private static async Task<int> FillPage(string alias, string page, string url)
    {
        if (!OperatingSystem.IsWindowsVersionAtLeast(5, 1, 2600) ||
            !Guid.TryParseExact(page, "D", out _))
        {
            Console.Error.WriteLine("請指定受支援的 Windows 登入別名及 Orca 分頁 ID。");
            return 1;
        }

        try
        {
            string snapshot = await Invoke(["snapshot", "--page", page, "--interactive"]);
            string username = Field(snapshot, "帳號");
            string password = Field(snapshot, "密碼");
            var login = CredentialManager.ReadLogin($"accountHelper/{alias}");
            await Fill(username, login.Username);
            await Fill(password, login.Password);
            Console.WriteLine("已填入帳密。請在原分頁輸入驗證碼，再按登入。");
            return 0;
        }
        catch (Exception e) when (e is Win32Exception or IOException or InvalidOperationException)
        {
            Console.Error.WriteLine("登入填表未完成。請確認認證、Orca 分頁網址與登入欄位。");
            return 1;
        }

        Task<string> Fill(string element, string value) => Invoke(
            ["fill", "--page", page, "--expect-url", url, "--element", element, "--value-stdin"], value);
    }

    private static string Field(string snapshot, string label)
    {
        var matches = Regex.Matches(snapshot, $"""(?m)^- textbox "{label}(?: ?\*)?" \[ref=(e\d+)\]""");
        if (matches.Count != 1)
            throw new InvalidOperationException("找不到唯一的登入欄位。");
        return matches[0].Groups[1].Value;
    }

    private static async Task<string> Invoke(string[] arguments, string? input = null)
    {
        var start = new ProcessStartInfo(OrcaExecutable)
        {
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            RedirectStandardInput = input is not null,
            StandardOutputEncoding = Encoding.UTF8,
            CreateNoWindow = true
        };
        if (input is not null)
            start.StandardInputEncoding = new UTF8Encoding(false);
        foreach (string argument in arguments)
            start.ArgumentList.Add(argument);
        using var process = Process.Start(start) ?? throw new InvalidOperationException();
        var output = process.StandardOutput.ReadToEndAsync();
        var errors = process.StandardError.BaseStream.CopyToAsync(Stream.Null);
        if (input is not null)
        {
            await process.StandardInput.WriteAsync(input);
            process.StandardInput.Close();
        }
        await Task.WhenAll(output, errors, process.WaitForExitAsync());
        if (process.ExitCode != 0)
            throw new InvalidOperationException("Orca 命令失敗。");
        return await output;
    }
}
