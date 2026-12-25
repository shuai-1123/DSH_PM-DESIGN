The Windows maintenance executable is compiled from `tools/windows-repair/Launcher.cs`
with the shared PowerShell implementation embedded as a resource. Windows QA copies
the verified executable and config here before packaging. It runs only scoped local
process checks, never downloads a separate tool, changes ACLs, or terminates DSH.
