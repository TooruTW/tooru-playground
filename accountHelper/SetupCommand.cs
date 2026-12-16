using System.ComponentModel;
using System.Text;

internal static class SetupCommand
{
    public const string AliasHint = "建議別名使用「專案編號_帳號身分」，例如 pj0000000_admin 或 pj1111111_client。";

    public static int Run(string? alias = null)
    {
        if (!OperatingSystem.IsWindowsVersionAtLeast(5, 1, 2600) || Console.IsInputRedirected)
        {
            Console.Error.WriteLine("請在 Windows 的互動式終端機執行此命令。");
            return 1;
        }

        Console.WriteLine(AliasHint);
        while (alias is null)
        {
            Console.Write("請輸入這組帳號的別名：");
            string? input = Console.ReadLine();
            if (input is null)
                return 1;
            if (string.IsNullOrWhiteSpace(input) || input.Any(char.IsControl))
                Console.WriteLine("別名不可為空白或包含控制字元，請重新輸入。");
            else
                alias = input;
        }

        try
        {
            string target = $"accountHelper/{alias}";
            var existing = CredentialManager.Read(target);
            string? existingUsername = existing?.Username;
            if (existing is not null)
                Console.WriteLine($"別名「{alias}」已存在，接下來會更新這組認證。完成新密碼確認後才會覆蓋原資料，按 Ctrl+C 可取消。");
            string username;
            while (true)
            {
                Console.Write(existingUsername is null
                    ? "請輸入使用者名稱："
                    : $"請輸入使用者名稱（目前為 {existingUsername}，直接按 Enter 保留）：");
                string? input = Console.ReadLine();
                if (input is null)
                    return 1;
                username = input.Length == 0 ? existingUsername ?? "" : input;
                if (string.IsNullOrWhiteSpace(username))
                    continue;
                if (existingUsername is null || username == existingUsername)
                    break;

                Console.Write($"確定要將帳號從「{existingUsername}」改成「{username}」嗎？（y/N）：");
                string? answer = Console.ReadLine();
                if (answer is null)
                    return 1;
                if (string.Equals(answer.Trim(), "y", StringComparison.OrdinalIgnoreCase))
                    break;
            }

            while (true)
            {
                string password = ReadPassword(existing is null ? "請輸入密碼" : "請輸入新密碼");
                string confirmation = ReadPassword(existing is null ? "請再次輸入密碼" : "請再次輸入新密碼");
                if (!string.Equals(password, confirmation, StringComparison.Ordinal))
                {
                    Console.WriteLine("兩次輸入的密碼不一致，請重新輸入。");
                    continue;
                }

                CredentialManager.Save(target, username, password);
                Console.WriteLine(existing is null ? "認證已儲存。" : "認證已更新。");
                return 0;
            }
        }
        catch (Win32Exception error)
        {
            Console.Error.WriteLine($"無法存取 Windows 認證管理員（錯誤代碼 {error.NativeErrorCode}）。");
            return 1;
        }
    }

    private static string ReadPassword(string prompt)
    {
        const int MaxPasswordCodeUnits = 1280; // Windows allows 2560 bytes in a generic credential blob.
        var password = new StringBuilder();
        int characterCount = 0;
        int previousWidth = 0;
        while (true)
        {
            string mask = $"{new string('*', characterCount)}（{characterCount} 字元）";
            Console.Write($"\r{prompt}：{mask.PadRight(previousWidth)}");
            previousWidth = mask.Length;

            ConsoleKeyInfo key = Console.ReadKey(intercept: true);
            if (key.Key == ConsoleKey.Enter && password.Length > 0)
            {
                Console.WriteLine();
                if (password.Length <= MaxPasswordCodeUnits)
                    return password.ToString();

                Console.WriteLine("密碼超過 Windows 認證管理員的長度限制，請重新輸入。");
                password.Clear();
                characterCount = 0;
                previousWidth = 0;
            }
            else if (key.Key == ConsoleKey.Backspace && password.Length > 0)
            {
                bool endsWithPair = password.Length >= 2
                    && char.IsSurrogatePair(password[^2], password[^1]);
                password.Length -= endsWithPair ? 2 : 1;
                characterCount--;
            }
            else if (!char.IsControl(key.KeyChar))
            {
                if (password.Length == 0 || !char.IsSurrogatePair(password[^1], key.KeyChar))
                    characterCount++;
                password.Append(key.KeyChar);
            }
        }
    }
}
