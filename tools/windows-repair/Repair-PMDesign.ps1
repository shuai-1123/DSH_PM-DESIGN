#requires -Version 5.1
[CmdletBinding()]
param([switch]$DiagnoseOnly, [switch]$NoPause, [string]$Profile = 'desktop', [string]$UpdateJob = '')
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
# Use the operating system's Windows PowerShell modules even when launched by
# a host that exports a PowerShell 7 PSModulePath. No user modules are needed.
foreach ($module in @('Microsoft.PowerShell.Management','Microsoft.PowerShell.Utility','Microsoft.PowerShell.Security','CimCmdlets')) {
    Import-Module ($env:WINDIR+'\System32\WindowsPowerShell\v1.0\Modules\'+$module+'\'+$module+'.psd1') -ErrorAction Stop
}

function Assert-SafePath([string]$Path) {
    $p = [IO.Path]::GetFullPath($Path)
    while ($p) {
        if (Test-Path -LiteralPath $p) {
            $item = Get-Item -LiteralPath $p -Force
            if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Unsafe directory link: $p. No changes made through this link." }
        }
        $parent = [IO.Path]::GetDirectoryName($p)
        if ($parent -eq $p) { break }; $p = $parent
    }
}
function Get-Layout([string]$HomePath, [string]$ProfileName) {
    if ($ProfileName -notmatch '^[a-zA-Z0-9_-]+$') { throw 'Invalid DSH profile name.' }
    $homeFull = [IO.Path]::GetFullPath($HomePath)
    $profilePath = Join-Path $homeFull "profiles\$ProfileName"
    $target = Join-Path $profilePath 'node_modules\@pm-design\harness-app'
    Assert-SafePath $target
    return @{ Home=$homeFull; Profile=$profilePath; Root=$target; Scope=[IO.Path]::GetDirectoryName($target); Data=(Join-Path $homeFull 'storages\pm-design-app') }
}
function Get-FileDigest([string]$Path) {
    $hash=[Security.Cryptography.SHA256]::Create(); $stream=[IO.File]::OpenRead($Path)
    try {return [BitConverter]::ToString($hash.ComputeHash($stream)).Replace('-','').ToLowerInvariant()}
    finally {$stream.Dispose();$hash.Dispose()}
}
function Assert-Package([string]$Path, [string]$Version = '') {
    Assert-SafePath $Path
    $m = Get-Content -LiteralPath (Join-Path $Path 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($m.name -ne '@pm-design/harness-app') { throw 'Unexpected package identity. Refusing replacement.' }
    if ($Version -and $m.version -ne $Version) { throw 'Package version does not match verified release.' }
    foreach ($f in @('src\index.mjs','runtime\bin\node.exe','dist\client.js')) {
        if (-not (Test-Path -LiteralPath (Join-Path $Path $f) -PathType Leaf)) { throw "Incomplete package: $f" }
    }
    return $m.version
}
function Get-DataSnapshot([string[]]$Paths) {
    $result = @{}
    foreach ($p in $Paths) {
        if (-not (Test-Path -LiteralPath $p)) { continue }
        Assert-SafePath $p
        $pending = New-Object 'Collections.Generic.Stack[string]'; $pending.Push($p)
        while ($pending.Count) {
            $dir = $pending.Pop()
            foreach ($item in @(Get-ChildItem -LiteralPath $dir -Force)) {
                if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Data contains directory/file links; manual diagnosis required: $($item.FullName)" }
                if ($item.PSIsContainer) { $pending.Push($item.FullName) }
                else { $result[$item.FullName] = Get-FileDigest $item.FullName }
            }
        }
    }
    return $result
}
function Assert-Snapshot($Before, [string[]]$Paths) {
    $after = Get-DataSnapshot $Paths
    if ($Before.Count -ne $after.Count) { throw 'Data file set changed during repair. Backups retained; inspect report.' }
    foreach ($key in $Before.Keys) { if (-not $after.ContainsKey($key) -or $after[$key] -ne $Before[$key]) { throw "Data changed during repair: $key" } }
}
function Get-PluginProcesses($Layout) {
    $prefix = $Layout.Scope.TrimEnd('\') + '\'
    $exact = (Join-Path $Layout.Root 'runtime\bin\node.exe')
    $managedPrefix = (Join-Path $Layout.Data 'managed-runtime').TrimEnd('\') + '\'
    return @(Get-CimInstance Win32_Process | Where-Object {
        if(-not $_.ExecutablePath){return $false}
        if($_.ExecutablePath.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase) -and ($_.ExecutablePath -eq $exact -or $_.ExecutablePath.Substring($prefix.Length) -match '^harness-app_tmp_[0-9_]+\\runtime\\bin\\node\.exe$')){return $true}
        if($_.ExecutablePath.StartsWith($managedPrefix,[StringComparison]::OrdinalIgnoreCase) -and $_.ExecutablePath.Substring($managedPrefix.Length) -match '^([0-9]+\.[0-9]+\.[0-9]+)-([0-9a-f]{16})\\runtime\\bin\\node\.exe$'){
            $cacheRoot=Join-Path $managedPrefix ($Matches[1]+'-'+$Matches[2]); $cacheKey=$Matches[2]
            try{
                Assert-SafePath $_.ExecutablePath
                $identity=Get-Content -LiteralPath (Join-Path $cacheRoot 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
                $marker=Get-Content -LiteralPath (Join-Path $cacheRoot '.runtime-ready.json') -Raw -Encoding UTF8 | ConvertFrom-Json
                return ($identity.name -eq '@pm-design/harness-app' -and $marker.key -eq $cacheKey)
            }catch{return $false}
        }
        return $false
    })
}
function Assert-HostClosed($Layout, $PluginProcesses) {
    $hosts = @(Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^(DeepSeek[ -]?Harness(?:[ -]?Desktop)?|dsh)(\.exe)?$' })
    if ($hosts.Count) { throw 'DSH is still running. Save your work and completely exit DSH, including its tray icon, then run this tool again.' }
    $lock = Join-Path $Layout.Data 'runtime.lock'
    if (Test-Path -LiteralPath $lock) {
        $owner = Get-Content -LiteralPath $lock -Raw | ConvertFrom-Json
        if ($owner.pid -and (Get-CimInstance Win32_Process -Filter "ProcessId=$([int]$owner.pid)")) { throw 'The plugin runtime owner is still active. Completely exit DSH before repairing.' }
    }
    foreach ($p in $PluginProcesses) {
        if (Get-CimInstance Win32_Process -Filter "ProcessId=$([int]$p.ParentProcessId)") { throw "Plugin process $($p.ProcessId) still has a running parent. Exit DSH completely; this tool will not terminate the host." }
    }
}
function Stop-OrphanPluginProcesses($Layout, $Processes) {
    $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    foreach ($p in $Processes) {
        $live = Get-CimInstance Win32_Process -Filter "ProcessId=$($p.ProcessId)"
        if (-not $live) { continue }
        if ($live.CreationDate -ne $p.CreationDate -or $live.ExecutablePath -ne $p.ExecutablePath) { throw 'Process changed during diagnosis. Run diagnosis again.' }
        $owner = Invoke-CimMethod -InputObject $live -MethodName GetOwnerSid
        if ($owner.ReturnValue -ne 0 -or $owner.Sid -ne $sid) { throw 'Plugin process ownership could not be verified. No process terminated.' }
        Assert-HostClosed $Layout @($live)
        $process=[Diagnostics.Process]::GetProcessById($live.ProcessId)
        try { $process.Kill(); if(-not $process.WaitForExit(10000)){throw 'Orphan plugin process did not exit.'} }
        finally { $process.Dispose() }
    }
}
function Get-SiteResponse([string]$Url) {
    $u = [Uri]$Url
    if ($u.Scheme -ne 'https' -or $u.Host -ne 'pmhub.fun' -or -not $u.IsDefaultPort -or $u.UserInfo -or $u.Query -or $u.Fragment) { throw 'Only the original HTTPS distribution site is allowed.' }
    if ($u.AbsolutePath -ne '/dsh/updates/stable.json' -and $u.AbsolutePath -notmatch '^/dsh/install/[0-9]+\.[0-9]+\.[0-9]+/pm-design-harness-[0-9]+\.[0-9]+\.[0-9]+-win32-x64\.zip$') { throw 'Unexpected distribution path.' }
    $request = [Net.HttpWebRequest]::Create($u); $request.AllowAutoRedirect = $false; $request.Timeout = 45000; $request.ReadWriteTimeout = 120000
    $response = $request.GetResponse()
    if ([int]$response.StatusCode -ne 200) { $response.Close(); throw 'Download redirects and non-200 responses are refused.' }
    return $response
}
function Get-Release {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $response = Get-SiteResponse 'https://pmhub.fun/dsh/updates/stable.json'
    try { $reader = New-Object IO.StreamReader($response.GetResponseStream()); $manifest = $reader.ReadToEnd() | ConvertFrom-Json }
    finally { if ($reader) { $reader.Dispose() }; $response.Close() }
    if ($manifest.version -notmatch '^[0-9]+\.[0-9]+\.[0-9]+$') { throw 'Invalid release version.' }
    $name = "pm-design-harness-$($manifest.version)-win32-x64.zip"
    $assets = @($manifest.assets | Where-Object { $_.name -eq $name })
    if ($assets.Count -ne 1) { throw 'Missing or duplicate Windows asset.' }; $asset = $assets[0]
    if ($asset.url -cne "https://pmhub.fun/dsh/install/$($manifest.version)/$name" -or $asset.sha256 -notmatch '^[0-9a-fA-F]{64}$' -or $asset.size -le 0 -or $asset.size -gt 367001600) { throw 'Invalid Windows asset metadata.' }
    return @{ Version=$manifest.version; Asset=$asset }
}
function Save-Release($Release, [string]$Cache) {
    New-Item -ItemType Directory -Path $Cache -Force | Out-Null
    $asset=$Release.Asset; $dest=Join-Path $Cache ($asset.sha256.ToLowerInvariant()+'.zip')
    if ((Test-Path -LiteralPath $dest) -and (Get-Item -LiteralPath $dest).Length -eq $asset.size -and (Get-FileDigest $dest) -eq $asset.sha256.ToLowerInvariant()) { return $dest }
    $partial = $dest + '.' + [Guid]::NewGuid().ToString('N') + '.partial'
    $response=$null; $file=$null
    try {
        $response=Get-SiteResponse $asset.url; $stream=$response.GetResponseStream(); $file=[IO.File]::Create($partial)
        $buffer=New-Object byte[] 1048576; $total=0L; $timer=[Diagnostics.Stopwatch]::StartNew()
        while (($read=$stream.Read($buffer,0,$buffer.Length)) -gt 0) {
            $total += $read
            if ($total -gt $asset.size -or $timer.Elapsed.TotalMinutes -gt 20) { throw 'Download exceeded expected size or timeout.' }
            $file.Write($buffer,0,$read)
            Write-Progress -Activity 'Downloading verified Windows plugin from pmhub.fun' -Status "$([Math]::Round($total/1MB)) MB / $([Math]::Round($asset.size/1MB)) MB" -PercentComplete ([int](100*$total/$asset.size))
        }
        $file.Dispose(); $file=$null
        if ($total -ne $asset.size -or (Get-FileDigest $partial) -ne $asset.sha256.ToLowerInvariant()) { throw 'SHA256 or size verification failed. Existing plugin left untouched.' }
        Move-Item -LiteralPath $partial -Destination $dest -Force
        return $dest
    } finally { if ($file) {$file.Dispose()}; if ($response) {$response.Close()}; if (Test-Path -LiteralPath $partial) {Remove-Item -LiteralPath $partial}; Write-Progress -Activity 'Downloading verified Windows plugin from pmhub.fun' -Completed }
}
function Expand-VerifiedPackage([string]$Archive, [string]$Stage, [string]$Version) {
    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    if (Test-Path -LiteralPath $Stage) { throw 'Staging directory already exists.' }
    [IO.Directory]::CreateDirectory($Stage) | Out-Null
    $zip=[IO.Compression.ZipFile]::OpenRead($Archive)
    try {
        $names=New-Object 'Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
        $total=0L
        if ($zip.Entries.Count -gt 40000) { throw 'Archive contains too many entries.' }
        foreach ($entry in $zip.Entries) {
            $name=$entry.FullName
            if ($name -notmatch '^pm-design-harness-win-x64/' -or $name.Contains('\') -or $name.Contains(':') -or $name -match '(^|/)\.\.?(/|$)' -or (($entry.ExternalAttributes -shr 16) -band 61440) -eq 40960) { throw 'Unsafe archive entry.' }
            $dest=[IO.Path]::GetFullPath((Join-Path $Stage $name))
            if (-not $dest.StartsWith($Stage.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase) -or -not $names.Add($dest.TrimEnd('\'))) { throw 'Duplicate or escaping archive entry.' }
            $total += $entry.Length; if ($total -gt 2147483648) { throw 'Expanded archive is too large.' }
            if ($name.EndsWith('/')) { [IO.Directory]::CreateDirectory($dest) | Out-Null }
            else { [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest)) | Out-Null; [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$dest,$false) }
        }
    } finally { $zip.Dispose() }
    $root=Join-Path $Stage 'pm-design-harness-win-x64'; $null=Assert-Package $root $Version
    return $root
}
function Install-Code([string]$Root, [string]$StagedRoot, [scriptblock]$Move = {param($a,$b) [IO.Directory]::Move($a,$b)}) {
    Assert-SafePath $Root; Assert-SafePath $StagedRoot
    $backup=$null
    if (Test-Path -LiteralPath $Root) {
        $null=Assert-Package $Root
        $backup=$Root+'.backup-repair-'+[DateTime]::UtcNow.ToString('yyyyMMddHHmmss')+'-'+[Guid]::NewGuid().ToString('N').Substring(0,8)
        & $Move $Root $backup
    }
    try { & $Move $StagedRoot $Root }
    catch {
        $reason=$_
        if ($backup -and -not (Test-Path -LiteralPath $Root)) { [IO.Directory]::Move($backup,$Root) }
        throw $reason
    }
    return $backup
}
function Invoke-UpdateRepair([string]$JobFile) {
    $job=Get-Content -LiteralPath $JobFile -Raw -Encoding UTF8 | ConvertFrom-Json
    Assert-SafePath $job.root; Assert-SafePath $job.staged; Assert-SafePath $job.dataDir
    $null=Assert-Package $job.staged $job.version
    if(Test-Path -LiteralPath $job.root){$null=Assert-Package $job.root}
    $rootFull=[IO.Path]::GetFullPath($job.root).TrimEnd('\')+'\'
    if([IO.Path]::GetFullPath($job.dataDir).StartsWith($rootFull,[StringComparison]::OrdinalIgnoreCase)){throw 'Data path must remain outside plugin code.'}
    $layout=@{Root=$job.root;Scope=[IO.Path]::GetDirectoryName($job.root);Data=$job.dataDir}
    $processes=@(Get-PluginProcesses $layout)
    Assert-HostClosed $layout $processes
    Stop-OrphanPluginProcesses $layout $processes
    @{checked=$true;orphanProcessesStopped=$processes.Count;permissionChanges=$false;projectDataWritten=$false} | ConvertTo-Json -Compress
}
function Invoke-Repair {
    [Console]::OutputEncoding=New-Object Text.UTF8Encoding($false)
    Write-Host 'PM Design - DSH plugin diagnosis and safe repair / 插件诊断修复'
    Write-Host 'Save your work and fully exit DSH first. No administrator privileges requested.'
    $dshHome=if ($env:DSH_HOME) {$env:DSH_HOME} else {Join-Path $env:USERPROFILE '.dsh'}
    $layout=Get-Layout $dshHome $Profile
    $report=@{toolVersion='1.0.0'; time=[DateTime]::UtcNow.ToString('o'); target=$layout.Root; diagnoseOnly=[bool]$DiagnoseOnly; status='checking'; backup=$null; projectDataWritten=$false; permissionChanges=$false}
    $work=Join-Path $env:LOCALAPPDATA 'PMDesignDSHRepair'; Assert-SafePath $work; New-Item -ItemType Directory -Path $work -Force | Out-Null
    $log=Join-Path $work ('report-'+[DateTime]::UtcNow.ToString('yyyyMMddHHmmss')+'-'+[Guid]::NewGuid().ToString('N').Substring(0,8)+'.json')
    $stage=$null
    try {
        Write-Host "Plugin: $($layout.Root)"
        if (-not (Test-Path -LiteralPath $layout.Profile -PathType Container)) { throw 'DSH desktop profile not found. This tool repairs an existing installation only.' }
        if (-not (Test-Path -LiteralPath $layout.Root)) { throw 'Existing plugin directory not found. Install the plugin in DSH first; this tool does not create plugin registrations.' }
        $report.oldVersion=Assert-Package $layout.Root
        foreach ($p in @('data','runtime\data')) { if (Test-Path -LiteralPath (Join-Path $layout.Root $p)) { throw 'Data directory found inside plugin code. Refusing replacement to protect data.' } }
        $dataPaths=@($layout.Data)
        if ($env:PM_DESIGN_HARNESS_DATA_DIR) { $dataPaths+= [IO.Path]::GetFullPath($env:PM_DESIGN_HARNESS_DATA_DIR) }
        foreach ($p in $dataPaths) { if ([IO.Path]::GetFullPath($p).StartsWith($layout.Root.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase)) { throw 'Custom data path is inside plugin code; manual migration required.' } }
        $processes=@(Get-PluginProcesses $layout); $report.pluginProcessCount=$processes.Count
        $acl=Get-Acl -LiteralPath $layout.Scope; $report.owner=$acl.Owner; $report.currentUser=[Security.Principal.WindowsIdentity]::GetCurrent().Name
        $report.oldVersion | Out-Host
        Assert-HostClosed $layout $processes
        if ($DiagnoseOnly) { $report.status='diagnosis-complete'; Write-Host 'Diagnosis complete. No plugin files, processes or project data changed.'; return }
        Stop-OrphanPluginProcesses $layout $processes
        $before=Get-DataSnapshot $dataPaths; $report.protectedFileCount=$before.Count
        $profileFiles=@{}; foreach($f in @('package.json','pnpm-lock.yaml','package-lock.json','yarn.lock')) { $p=Join-Path $layout.Profile $f; if(Test-Path -LiteralPath $p) {$profileFiles[$p]=Get-FileDigest $p} }
        $probe=Join-Path $layout.Scope ('.pm-design-repair-probe-'+[Guid]::NewGuid().ToString('N'))
        try { [IO.File]::WriteAllText($probe,'probe'); [IO.File]::Move($probe,$probe+'.moved') }
        finally { foreach ($p in @($probe,$probe+'.moved')) { if(Test-Path -LiteralPath $p) {Remove-Item -LiteralPath $p} } }
        $release=Get-Release; $report.newVersion=$release.Version
        $archive=Save-Release $release (Join-Path $work 'cache')
        $stage=Join-Path $layout.Scope ('.pm-design-repair-stage-'+[Guid]::NewGuid().ToString('N'))
        $fresh=Expand-VerifiedPackage $archive $stage $release.Version
        Assert-HostClosed $layout @(Get-PluginProcesses $layout)
        if (@(Get-PluginProcesses $layout).Count) { throw 'Plugin restarted during download. Exit DSH and run again.' }
        Assert-Snapshot $before $dataPaths
        $report.backup=Install-Code $layout.Root $fresh
        Assert-Snapshot $before $dataPaths
        foreach($p in $profileFiles.Keys) { if((Get-FileDigest $p) -ne $profileFiles[$p]) {throw 'DSH registration changed concurrently. Review report before continuing.'} }
        $report.status='repaired'
        Write-Host 'Repair complete / 修复完成. Reopen DSH and enable PM Design. Do not reinstall over a running plugin.' -ForegroundColor Green
        Write-Host "Old code backup: $($report.backup)"
        Write-Host "Protected project files verified unchanged: $($before.Count)"
    } catch {
        $report.status='blocked'; $report.error=$_.Exception.Message
        Write-Host "Repair stopped safely / 已安全停止: $($report.error)" -ForegroundColor Yellow
        Write-Host 'If access is denied, check security-software quarantine and directory ownership with your administrator. This tool never changes ACLs or disables protection.'
        throw
    } finally {
        $report | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $log -Encoding UTF8
        Write-Host "Local report (not uploaded): $log"
        # Stages/backups deliberately retained after failure; no recursive deletion.
        if ($stage -and (Test-Path -LiteralPath $stage)) { Write-Host "Staging directory: $stage" }
    }
}
if ($MyInvocation.InvocationName -ne '.') {
    $code=0
    try { Invoke-Repair } catch { $code=1; Write-Host $_.Exception.Message }
    if (-not $NoPause) { $null=Read-Host 'Press Enter to close / 按回车关闭' }
    exit $code
}
