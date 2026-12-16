using System.ComponentModel;

internal static class DeleteCommand
{
    public static int Run(string alias)
    {
        if (!OperatingSystem.IsWindowsVersionAtLeast(5, 1, 2600))
        {
            Console.Error.WriteLine("請在 Windows 執行此命令。");
            return 1;
        }

        string target = $"accountHelper/{alias}";
        try
        {
            if (CredentialManager.Read(target) is null)
            {
                Console.Error.WriteLine($"找不到別名「{alias}」的認證。");
                return 1;
            }

            Console.Write($"確定要刪除「{alias}」的認證嗎？（y/N）：");
            if (!string.Equals(Console.ReadLine()?.Trim(), "y", StringComparison.OrdinalIgnoreCase))
            {
                Console.WriteLine("已取消刪除。");
                return 0;
            }

            if (!CredentialManager.Delete(target))
            {
                Console.Error.WriteLine($"找不到別名「{alias}」的認證。");
                return 1;
            }

            Console.WriteLine($"已刪除「{alias}」的認證。");
            return 0;
        }
        catch (Win32Exception error)
        {
            Console.Error.WriteLine($"無法刪除 Windows 認證（錯誤代碼 {error.NativeErrorCode}）。");
            return 1;
        }
    }
}
