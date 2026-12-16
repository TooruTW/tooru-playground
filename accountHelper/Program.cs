if (args is ["--help"])
    return HelpCommand.Run();

if (args is [var command, var alias] && !string.IsNullOrWhiteSpace(alias) && !alias.Any(char.IsControl))
    return command switch
    {
        "setup" => SetupCommand.Run(alias),
        "show" => ShowCommand.Run(alias),
        "delete" => DeleteCommand.Run(alias),
        _ => HelpCommand.ShowUsageError()
    };

return HelpCommand.ShowUsageError();
