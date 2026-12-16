if (args is ["login"])
    return await OrcaLogin.Run();

if (args is ["--help"])
    return HelpCommand.Run();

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
