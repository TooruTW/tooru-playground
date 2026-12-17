if (!OperatingSystem.IsWindows())
{
    Console.Error.WriteLine("accountHelper 僅支援 Windows，請在 Windows 上執行。");
    return 1;
}

if (args is ["login"])
    return await OrcaLogin.Run();

if (args is ["--help"])
    return HelpCommand.Run();

if (args is ["list"])
    return ListCommand.Run();

if (args is ["setup"])
    return SetupCommand.Run();

if (args is ["login", var loginAlias, "--page", var page])
    return await OrcaLogin.Run(loginAlias, page: page);

if (args is ["login", var urlAlias, "--url", var url])
    return await OrcaLogin.Run(urlAlias, url);

if (args is [var command, var alias] && !string.IsNullOrWhiteSpace(alias) && !alias.Any(char.IsControl))
    return command switch
    {
        "setup" => SetupCommand.Run(alias),
        "show" => ShowCommand.Run(alias),
        "delete" => DeleteCommand.Run(alias),
        _ => HelpCommand.ShowUsageError()
    };

return HelpCommand.ShowUsageError();
