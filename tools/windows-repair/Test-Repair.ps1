#requires -Version 5.1
param([Parameter(Mandatory=$true)][string]$Fixture, [Parameter(Mandatory=$true)][string]$Out)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
. "$PSScriptRoot\Repair-PMDesign.ps1"
$outPath=[IO.Path]::GetFullPath($Out); New-Item -ItemType Directory -Path $outPath -Force | Out-Null
$temp=Join-Path $env:TEMP ('pm-design-repair-tests-'+[Guid]::NewGuid().ToString('N')); New-Item -ItemType Directory -Path $temp | Out-Null
$checks=New-Object 'Collections.Generic.List[string]'
$report=@{passed=$false; platform=[Environment]::OSVersion.VersionString; powershell=$PSVersionTable.PSVersion.ToString(); checks=$checks; originalSourceTouched=$false}
function Check([bool]$Value,[string]$Message) {if(-not $Value){throw $Message}}
function Reject([scriptblock]$Action,[string]$Label) { $rejected=$false; try {& $Action | Out-Null} catch {$rejected=$true}; Check $rejected $Label; $checks.Add($Label) }
function Make-Package([string]$Root,[string]$Version) {
    foreach($d in @('src','dist','runtime\bin')) { New-Item -ItemType Directory -Path (Join-Path $Root $d) -Force | Out-Null }
    [IO.File]::WriteAllText((Join-Path $Root 'package.json'),('{"name":"@pm-design/harness-app","version":"'+$Version+'"}'))
    foreach($f in @('src\index.mjs','dist\client.js','runtime\bin\node.exe')) {[IO.File]::WriteAllText((Join-Path $Root $f),'fixture')}
}
try {
    & "$PSScriptRoot\Build.ps1" -Out (Join-Path $outPath 'repair-tool')
    $homeDir=Join-Path $temp 'home'; $layout=Get-Layout $homeDir 'desktop'; Make-Package $layout.Root '0.1.18'
    New-Item -ItemType Directory -Path $layout.Data -Force | Out-Null
    $original=Join-Path $temp 'original-pm-design'; New-Item -ItemType Directory -Path $original | Out-Null
    [IO.File]::WriteAllText((Join-Path $original 'source.ts'),'ORIGINAL_SOURCE_UNCHANGED')
    [IO.File]::WriteAllText((Join-Path $layout.Data 'attachment.png'),'ATTACHMENT_UNCHANGED')
    [IO.File]::WriteAllText((Join-Path $layout.Data 'account.json'),'SECRET_SENTINEL_DO_NOT_LOG')
    [IO.File]::WriteAllText((Join-Path $layout.Profile 'package.json'),'{"dependencies":{"@pm-design/harness-app":"existing-registration"}}')
    [IO.File]::WriteAllText((Join-Path $layout.Profile 'pnpm-lock.yaml'),'UNCHANGED_LOCK')
    $node=Join-Path $Fixture 'runtime\bin\node.exe'
    Copy-Item -LiteralPath $node -Destination (Join-Path $layout.Root 'runtime\bin\node.exe') -Force
    $unrelated=Start-Process -FilePath $node -ArgumentList @('-e','"setInterval(()=>{},1000)"') -PassThru -WindowStyle Hidden
    $child=Start-Process -FilePath (Join-Path $layout.Root 'runtime\bin\node.exe') -ArgumentList @('-e','"setInterval(()=>{},1000)"') -PassThru -WindowStyle Hidden
    try {
        $matched=@(Get-PluginProcesses $layout)
        Check ($matched.Count -eq 1 -and $matched[0].ProcessId -eq $child.Id) 'Only exact plugin executable matched'
        Reject {Stop-OrphanPluginProcesses $layout $matched} 'Live parent blocks process termination; unrelated Node remains alive'
        Check (-not $child.HasExited -and -not $unrelated.HasExited) 'No active or unrelated process killed'
    } finally {if(-not $child.HasExited){$child.Kill();$child.WaitForExit()}; if(-not $unrelated.HasExited){$unrelated.Kill();$unrelated.WaitForExit()}; $child.Dispose();$unrelated.Dispose()}
    $orphanExe=Join-Path $layout.Root 'runtime\bin\node.exe'
    $spawnScript='$p=Start-Process -FilePath '''+$orphanExe.Replace("'","''")+''' -ArgumentList @(''-e'',''"setInterval(()=>{},1000)"'') -WindowStyle Hidden -PassThru; $p.Id | Set-Content -LiteralPath '''+(Join-Path $temp 'orphan-pid.txt')+''''
    $encoded=[Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($spawnScript))
    $helper=Start-Process powershell.exe -ArgumentList @('-NoLogo','-NoProfile','-EncodedCommand',$encoded) -PassThru -WindowStyle Hidden
    $helper.WaitForExit(); Check ($helper.ExitCode -eq 0) 'Create real orphan plugin process'; $helper.Dispose()
    $orphanPid=[int](Get-Content -LiteralPath (Join-Path $temp 'orphan-pid.txt'))
    try { $matched=@(Get-PluginProcesses $layout); Check ($matched.Count -eq 1) 'Orphan plugin found'; Stop-OrphanPluginProcesses $layout $matched; Check (-not(Get-CimInstance Win32_Process -Filter "ProcessId=$orphanPid")) 'Orphan stopped'; $checks.Add('Real orphan Windows Node process scoped to plugin and current user is stopped after parent exit') }
    finally { $remaining=Get-CimInstance Win32_Process -Filter "ProcessId=$orphanPid"; if($remaining){Stop-Process -Id $orphanPid} }
    $create=Join-Path $temp 'create.cjs'
    [IO.File]::WriteAllText($create,'const {createRequire}=require("node:module");const r=createRequire(process.argv[2]+"/runtime/package.json");const DB=r("better-sqlite3");const db=new DB(process.argv[3]);db.exec("CREATE TABLE projects(name TEXT); INSERT INTO projects VALUES(''saved local project'')");db.close();')
    & $node $create $Fixture (Join-Path $layout.Data 'pm-design.sqlite'); Check ($LASTEXITCODE -eq 0) 'Create actual SQLite fixture'
    $protected=Get-DataSnapshot @($layout.Data,$original)
    $registration=Get-FileDigest (Join-Path $layout.Profile 'package.json'); $lock=Get-FileDigest (Join-Path $layout.Profile 'pnpm-lock.yaml')
    $fresh=Join-Path $temp 'fresh'; Make-Package $fresh '0.1.19'
    $backup=Install-Code $layout.Root $fresh
    Check ((Assert-Package $layout.Root) -eq '0.1.19') 'New code installed'; Check ((Assert-Package $backup) -eq '0.1.18') 'Old code retained'
    Assert-Snapshot $protected @($layout.Data,$original)
    Check ((Get-FileDigest (Join-Path $layout.Profile 'package.json')) -eq $registration) 'Registration unchanged'
    Check ((Get-FileDigest (Join-Path $layout.Profile 'pnpm-lock.yaml')) -eq $lock) 'Lockfile unchanged'
    $checks.Add('Atomic replacement retains complete old code, real SQLite, attachments, credentials, registration, lockfile and original-source sentinel')
    $read=Join-Path $temp 'read.cjs'; [IO.File]::WriteAllText($read,'const {createRequire}=require("node:module");const r=createRequire(process.argv[2]+"/runtime/package.json");const DB=r("better-sqlite3");const db=new DB(process.argv[3],{readonly:true});if(db.prepare("SELECT name FROM projects").get().name!=="saved local project")throw Error("data lost");db.close();')
    & $node $read $Fixture (Join-Path $layout.Data 'pm-design.sqlite'); Check ($LASTEXITCODE -eq 0) 'Existing SQLite project readable after repair'; $checks.Add('Actual bundled Windows Node22/SQLite reads the saved project after replacement')
    $fresh2=Join-Path $temp 'fresh2'; Make-Package $fresh2 '0.1.20'
    $oldDigest=Get-FileDigest (Join-Path $layout.Root 'package.json')
    Reject { Install-Code $layout.Root $fresh2 {param($a,$b) if($a -eq $fresh2){throw 'Injected second rename failure'}; [IO.Directory]::Move($a,$b)} } 'Second rename failure automatically restores the old plugin'
    Check ((Get-FileDigest (Join-Path $layout.Root 'package.json')) -eq $oldDigest) 'Rollback restored exact code'
    $unknown=Join-Path $temp 'unknown'; Make-Package $unknown '1.0.0'; [IO.File]::WriteAllText((Join-Path $unknown 'package.json'),'{"name":"other-plugin","version":"1.0.0"}')
    Reject {Install-Code $unknown $fresh2} 'Unknown plugin identity refused'
    Reject {Get-Layout $homeDir '..\..\other'} 'Profile path traversal refused'
    $junction=Join-Path $temp 'junction'; & cmd.exe /c "mklink /J `"$junction`" `"$original`"" | Out-Null; Check ($LASTEXITCODE -eq 0) 'Create junction fixture'
    Reject {Assert-SafePath (Join-Path $junction 'node_modules\@pm-design\harness-app')} 'Ancestor junction refused without touching its external target'
    Reject {Get-SiteResponse 'https://github.com/example/package.zip'} 'GitHub and arbitrary origins refused before network'
    Reject {Get-SiteResponse 'https://pmhub.fun/dsh/install/0.1.19/wrong.zip'} 'Unexpected download paths refused before network'
    $release=Get-Release; Check ($release.Version -match '^\d+\.\d+\.\d+$') 'Live original-site manifest valid'; $checks.Add('Live HTTPS original-site manifest passes strict Windows asset validation')
    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $bad=Join-Path $temp 'bad.zip'; $zip=[IO.Compression.ZipFile]::Open($bad,[IO.Compression.ZipArchiveMode]::Create); $null=$zip.CreateEntry('pm-design-harness-win-x64/../../escaped.txt'); $zip.Dispose()
    Reject {Expand-VerifiedPackage $bad (Join-Path $temp 'bad-stage') '0.1.19'} 'ZIP traversal refused before writing escaped files'
    Check (-not(Test-Path -LiteralPath (Join-Path $temp 'escaped.txt'))) 'No escaped file created'
    $envHome=$env:DSH_HOME; $envLocal=$env:LOCALAPPDATA; $envData=$env:PM_DESIGN_HARNESS_DATA_DIR
    try {
        $env:DSH_HOME=$homeDir; $env:LOCALAPPDATA=Join-Path $temp 'local'; $env:PM_DESIGN_HARNESS_DATA_DIR=$null
        $script:DiagnoseOnly=$true; $script:Profile='desktop'
        Invoke-Repair
        & (Join-Path $outPath 'repair-tool\PMDesign-DSH-Repair.exe') --diagnose --no-pause
        Check ($LASTEXITCODE -eq 0) 'Built standalone EXE diagnosis succeeds without PowerShell execution-policy flags'
        Assert-Snapshot $protected @($layout.Data,$original)
        Check ((Get-FileDigest (Join-Path $layout.Root 'package.json')) -eq $oldDigest) 'Diagnosis code unchanged'
        $checks.Add('Production diagnosis runs on an isolated DSH profile without changing code, data or registration')
        [IO.File]::WriteAllText((Join-Path $layout.Data 'runtime.lock'),('{"pid":'+$PID+'}'))
        Reject {Assert-HostClosed $layout @()} 'Active runtime-owner PID blocks repair; host is never terminated'
        Remove-Item -LiteralPath (Join-Path $layout.Data 'runtime.lock')
        $logs=@(Get-ChildItem -LiteralPath (Join-Path $env:LOCALAPPDATA 'PMDesignDSHRepair') -Filter '*.json')
        foreach($log in $logs) {Check (-not((Get-Content -LiteralPath $log.FullName -Raw).Contains('SECRET_SENTINEL_DO_NOT_LOG'))) 'Report excludes account secret'}
        $verifiedZip=Join-Path ([IO.Path]::GetDirectoryName([IO.Path]::GetFullPath($Fixture))) 'verified-package.zip'
        Check ((Get-FileDigest $verifiedZip) -eq $release.Asset.sha256) 'Original-site full ZIP SHA256 verified'
        $cache=Join-Path $env:LOCALAPPDATA 'PMDesignDSHRepair\cache'; New-Item -ItemType Directory -Path $cache -Force | Out-Null
        Copy-Item -LiteralPath $verifiedZip -Destination (Join-Path $cache ($release.Asset.sha256+'.zip'))
        & (Join-Path $outPath 'repair-tool\PMDesign-DSH-Repair.exe') --no-pause
        Check ($LASTEXITCODE -eq 0) 'Production executable completes actual official Windows-package repair'
        Check ((Assert-Package $layout.Root) -eq $release.Version) 'Production repair installs official release'
        Assert-Snapshot $protected @($layout.Data,$original)
        Check ((Get-FileDigest (Join-Path $layout.Profile 'package.json')) -eq $registration) 'Production registration unchanged'
        Check ((Get-FileDigest (Join-Path $layout.Profile 'pnpm-lock.yaml')) -eq $lock) 'Production lockfile unchanged'
        $checks.Add('Production EXE end-to-end: live manifest, official 100MB Windows ZIP, SHA256/cache, safe extraction, code backup/replacement and all protected file hashes retained')
        & (Join-Path $layout.Root 'runtime\bin\node.exe') $read $layout.Root (Join-Path $layout.Data 'pm-design.sqlite')
        Check ($LASTEXITCODE -eq 0) 'Repaired runtime can read the retained SQLite project'
        & (Join-Path $layout.Root 'runtime\bin\node.exe') (Join-Path $layout.Root 'src\windows-check.mjs')
        Check ($LASTEXITCODE -eq 0) 'Repaired package starts actual business service, MCP and native dependencies'
        Assert-Snapshot $protected @($layout.Data,$original)
        $checks.Add('Repaired official package restarts business service and MCP, loads native canvas and reads retained SQLite project with its own bundled runtime')
    } finally {$env:DSH_HOME=$envHome; $env:LOCALAPPDATA=$envLocal; $env:PM_DESIGN_HARNESS_DATA_DIR=$envData}
    Assert-Snapshot $protected @($layout.Data,$original)
    $repo=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
    $integrated=Join-Path $repo 'scripts\windows-integrated-repair-qa.mjs'
    if(Test-Path -LiteralPath $integrated){
        Copy-Item -LiteralPath (Join-Path $outPath 'repair-tool\PMDesign-DSH-Repair.exe') -Destination (Join-Path $repo 'src\repair\PMDesign-DSH-Maintenance.exe')
        Copy-Item -LiteralPath (Join-Path $outPath 'repair-tool\PMDesign-DSH-Repair.exe.config') -Destination (Join-Path $repo 'src\repair\PMDesign-DSH-Maintenance.exe.config')
        & $node $integrated $Fixture $outPath
        Check ($LASTEXITCODE -eq 0) 'Integrated installer, update repair and external runtime QA'
    }
    $report.passed=$true
} catch { $report.error=$_.Exception.ToString(); throw }
finally {
    $report | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $outPath 'repair-report.json') -Encoding UTF8
    # Leave isolated fixtures for inspection; never traverse a junction during cleanup.
    Write-Host ($report | ConvertTo-Json -Depth 8)
}
