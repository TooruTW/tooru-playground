internal static class HelpCommand
{
    public static int Run()
    {
        Console.WriteLine($"""
            accountHelper 用於管理 Windows 認證管理員中的一般認證。

            用法：
              accountHelper setup          依提示輸入別名，新增或更新認證
              accountHelper list           列出已儲存的別名
              accountHelper show <別名>    查詢別名、帳號、建立時間及最後更新時間
              accountHelper delete <別名>  確認後刪除指定認證
              accountHelper login                       輸入完整登入網址，找到分頁後再輸入帳號別名
              accountHelper login <別名> --page <分頁ID>  詢問登入網址後填入指定的 Orca 分頁
              accountHelper login <別名> --url <網址>     自動尋找已開啟的登入分頁並填入帳密
              accountHelper --help         顯示此說明

            請在 Windows 互動式終端機執行 setup，依序輸入別名、使用者名稱、密碼，再確認密碼。
            {SetupCommand.AliasHint}
            認證會儲存為 accountHelper/<別名>。再次使用相同別名可更新密碼，
            在使用者名稱提示直接按 Enter 即可保留原帳號。

            互動式登入找不到分頁時，可手動開啟後輸入 y 重新檢查，或輸入 n 結束。
            範例：accountHelper setup
            """);
        return 0;
    }

    public static int ShowUsageError()
    {
        Console.Error.WriteLine("請執行 accountHelper --help 查看指令用法。");
        return 1;
    }
}
