internal static class HelpCommand
{
    public static int Run()
    {
        Console.WriteLine("""
            accountHelper 用於管理 Windows 認證管理員中的一般認證。

            用法：
              accountHelper setup <別名>   新增或更新認證
              accountHelper show <別名>    查詢別名、帳號、建立時間及最後更新時間
              accountHelper delete <別名>  確認後刪除指定認證
              accountHelper --help         顯示此說明

            請在 Windows 互動式終端機執行 setup，依提示輸入使用者名稱並確認密碼。
            認證會儲存為 accountHelper/<別名>。再次使用相同別名可更新密碼，
            在使用者名稱提示直接按 Enter 即可保留原帳號。

            範例：accountHelper setup demo
            """);
        return 0;
    }

    public static int ShowUsageError()
    {
        Console.Error.WriteLine("用法：accountHelper <setup|show|delete> <別名>。執行 accountHelper --help 查看說明。");
        return 1;
    }
}
