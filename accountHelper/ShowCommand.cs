using System.ComponentModel;

internal static class ShowCommand
{
    public static int Run(string alias)
    {
        if (!OperatingSystem.IsWindowsVersionAtLeast(5, 1, 2600))
        {
            Console.Error.WriteLine("請在 Windows 執行此命令。");
            return 1;
        }

        try
        {
            var details = CredentialManager.Read($"accountHelper/{alias}");
            if (details is null)
            {
                Console.Error.WriteLine($"找不到別名「{alias}」的認證。");
                return 1;
            }

            const string format = "yyyy-MM-dd HH:mm:ss zzz";
            Console.WriteLine($"別名：{alias}");
            Console.WriteLine($"帳號：{details.Username}");
            Console.WriteLine($"建立時間：{details.CreatedAt?.ToLocalTime().ToString(format) ?? "未記錄"}");
            Console.WriteLine($"最後更新時間：{details.LastWritten.ToLocalTime().ToString(format)}");
            return 0;
        }
        catch (Win32Exception error)
        {
            Console.Error.WriteLine($"無法存取 Windows 認證管理員（錯誤代碼 {error.NativeErrorCode}）。");
            return 1;
        }
    }
}
