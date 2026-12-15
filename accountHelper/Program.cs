using System.ComponentModel;
using System.Runtime.InteropServices;
using System.Text;
using System.Runtime.Versioning;
using Windows.Win32;
using Windows.Win32.Foundation;
using Windows.Win32.Security.Credentials;

if (args is not ["setup", var alias] || string.IsNullOrWhiteSpace(alias) || alias.Any(char.IsControl))
{
    Console.Error.WriteLine("用法：accountHelper setup <別名>");
    return 1;
}

if (!OperatingSystem.IsWindowsVersionAtLeast(5, 1, 2600) || Console.IsInputRedirected)
{
    Console.Error.WriteLine("請在 Windows 的互動式終端機執行此命令。");
    return 1;
}

try
{
    string target = $"accountHelper/{alias}";
    string? existingUsername = CredentialManager.ReadUsername(target);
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
        string password = ReadPassword("請輸入密碼");
        string confirmation = ReadPassword("請再次輸入密碼");
        if (!string.Equals(password, confirmation, StringComparison.Ordinal))
        {
            Console.WriteLine("兩次輸入的密碼不一致，請重新輸入。");
            continue;
        }

        CredentialManager.Save(target, username, password);
        Console.WriteLine("認證已儲存。");
        return 0;
    }
}
catch (Win32Exception error)
{
    Console.Error.WriteLine($"無法存取 Windows 認證管理員（錯誤代碼 {error.NativeErrorCode}）。");
    return 1;
}

static string ReadPassword(string prompt)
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

[SupportedOSPlatform("windows5.1.2600")]
internal static unsafe class CredentialManager
{
    public static string? ReadUsername(string target)
    {
        // 依名稱查詢一般認證，保留旗標填 0。成功時才使用 Windows 傳回的位址。
        fixed (char* targetName = target)
        {
            CREDENTIALW* credential;
            if (!PInvoke.CredRead(targetName, CRED_TYPE.CRED_TYPE_GENERIC, 0, &credential))
            {
                int error = Marshal.GetLastPInvokeError();
                return error == (int)WIN32_ERROR.ERROR_NOT_FOUND ? null : throw new Win32Exception(error);
            }

            try
            {
                // UserName 指向 UTF-16 文字，先複製成 C# 字串，再釋放整筆認證。
                return Marshal.PtrToStringUni((IntPtr)credential->UserName.Value);
            }
            finally
            {
                PInvoke.CredFree(credential);
            }
        }
    }

    public static void Save(string target, string username, string password)
    {
        fixed (char* targetName = target, userName = username, passwordText = password)
        {
            var credential = new CREDENTIALW
            {
                Type = CRED_TYPE.CRED_TYPE_GENERIC,
                TargetName = targetName,
                UserName = userName,
                CredentialBlobSize = (uint)(password.Length * sizeof(char)),
                CredentialBlob = (byte*)passwordText,
                Persist = CRED_PERSIST.CRED_PERSIST_LOCAL_MACHINE
            };

            if (!PInvoke.CredWrite(in credential, 0))
                throw new Win32Exception(Marshal.GetLastPInvokeError());
        }
    }
}
