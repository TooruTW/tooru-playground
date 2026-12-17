using System.ComponentModel;

internal static class ListCommand
{
    public static int Run()
    {
        if (!OperatingSystem.IsWindowsVersionAtLeast(5, 1, 2600))
        {
            Console.Error.WriteLine("請在 Windows 執行此命令。");
            return 1;
        }

        try
        {
            string[] aliases = CredentialManager.ListAliases();
            if (aliases.Length == 0)
                Console.WriteLine("目前沒有已儲存的別名。");
            foreach (string alias in aliases)
                Console.WriteLine(alias);
            return 0;
        }
        catch (Win32Exception error)
        {
            Console.Error.WriteLine($"無法存取 Windows 認證管理員（錯誤代碼 {error.NativeErrorCode}）。");
            return 1;
        }
    }
}
