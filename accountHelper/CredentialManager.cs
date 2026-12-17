using System.ComponentModel;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Runtime.Versioning;
using Windows.Win32;
using Windows.Win32.Foundation;
using Windows.Win32.Security.Credentials;

[SupportedOSPlatform("windows5.1.2600")]
internal static unsafe class CredentialManager
{
    private const string TargetPrefix = "accountHelper/";
    private const string CreatedPrefix = "accountHelper.CreatedAt=";

    internal sealed record Details(string? Username, string? Comment, DateTimeOffset LastWritten)
    {
        public DateTimeOffset? CreatedAt =>
            Comment?.StartsWith(CreatedPrefix, StringComparison.Ordinal) == true &&
            DateTimeOffset.TryParseExact(Comment[CreatedPrefix.Length..], "O", CultureInfo.InvariantCulture,
                DateTimeStyles.None, out var created) ? created : null;
    }

    public static Details? Read(string target)
    {
        // 依名稱查詢一般認證，保留旗標填 0。成功時才使用 Windows 傳回的位址。
        fixed (char* targetName = target)
        {
            CREDENTIALW* credential;

            bool readSucceeded = PInvoke.CredRead(
                targetName,
                CRED_TYPE.CRED_TYPE_GENERIC,
                0,
                &credential
            );

            if (!readSucceeded)
            {
                int error = Marshal.GetLastPInvokeError();

                if (error == (int)WIN32_ERROR.ERROR_NOT_FOUND)
                    return null;

                throw new Win32Exception(error);
            }

            try
            {
                // UserName 指向 UTF-16 文字，先複製成 C# 字串，再釋放整筆認證。
                PWSTR userNameField = credential->UserName;
                char* pointer = userNameField.Value;
                IntPtr pointerForMarshal = (IntPtr)pointer;
                string? username = Marshal.PtrToStringUni(pointerForMarshal);
                var written = credential->LastWritten;
                long fileTime = ((long)(uint)written.dwHighDateTime << 32) | (uint)written.dwLowDateTime;
                return new Details(username, Marshal.PtrToStringUni((IntPtr)credential->Comment.Value),
                    DateTimeOffset.FromFileTime(fileTime));
            }
            finally
            {
                PInvoke.CredFree(credential);
            }
        }
    }

    public static string[] ListAliases()
    {
        fixed (char* filter = TargetPrefix + "*")
        {
            uint count;
            CREDENTIALW** entries;
            if (!PInvoke.CredEnumerate(filter, default, &count, &entries))
            {
                int error = Marshal.GetLastPInvokeError();
                if (error == (int)WIN32_ERROR.ERROR_NOT_FOUND)
                    return [];
                throw new Win32Exception(error);
            }
            try
            {
                var aliases = new List<string>();
                for (uint i = 0; i < count; i++)
                {
                    // 只取本程式使用的一般認證，略過同名前綴的其他類型。
                    if (entries[i]->Type == CRED_TYPE.CRED_TYPE_GENERIC)
                        aliases.Add(entries[i]->TargetName.ToString()[TargetPrefix.Length..]);
                }
                aliases.Sort(StringComparer.OrdinalIgnoreCase);
                return [.. aliases];
            }
            finally
            {
                PInvoke.CredFree(entries);
            }
        }
    }

    public static bool Delete(string target)
    {
        fixed (char* targetName = target)
        {
            if (PInvoke.CredDelete(targetName, CRED_TYPE.CRED_TYPE_GENERIC, 0))
                return true;

            int error = Marshal.GetLastPInvokeError();
            if (error == (int)WIN32_ERROR.ERROR_NOT_FOUND)
                return false;
            throw new Win32Exception(error);
        }
    }

    public static (string Username, string Password) ReadLogin(string target)
    {
        fixed (char* name = target)
        {
            CREDENTIALW* entry;
            if (!PInvoke.CredRead(name, CRED_TYPE.CRED_TYPE_GENERIC, 0, &entry))
                throw new Win32Exception(Marshal.GetLastPInvokeError());
            try
            {
                if (entry->CredentialBlobSize == 0 || entry->CredentialBlobSize % 2 != 0)
                    throw new InvalidOperationException("認證密碼格式不符。");
                return (entry->UserName.ToString(),
                    new string((char*)entry->CredentialBlob, 0, checked((int)entry->CredentialBlobSize / 2)));
            }
            finally
            {
                PInvoke.CredFree(entry);
            }
        }
    }

    public static void Save(string target, string username, string password)
    {
        var existing = Read(target);
        string? comment = existing is null
            ? CreatedPrefix + DateTimeOffset.UtcNow.ToString("O", CultureInfo.InvariantCulture)
            : existing.Comment;
        fixed (char* targetName = target, userName = username, passwordText = password, commentText = comment)
        {
            var credential = new CREDENTIALW
            {
                Type = CRED_TYPE.CRED_TYPE_GENERIC,
                TargetName = targetName,
                UserName = userName,
                Comment = commentText,
                CredentialBlobSize = (uint)(password.Length * sizeof(char)),
                CredentialBlob = (byte*)passwordText,
                Persist = CRED_PERSIST.CRED_PERSIST_LOCAL_MACHINE
            };

            bool writeSucceeded = PInvoke.CredWrite(in credential, 0);

            if (!writeSucceeded)
            {
                int errorCode = Marshal.GetLastPInvokeError();

                throw new Win32Exception(errorCode);

            }
        }
    }
}
