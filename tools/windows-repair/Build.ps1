param([string]$Out = 'windows-qa-results\repair-tool')
$ErrorActionPreference='Stop'
New-Item -ItemType Directory -Path $Out -Force | Out-Null
$outPath=(Resolve-Path $Out).Path
$csc=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$automation=[System.Management.Automation.PSObject].Assembly.Location
& $csc /nologo /target:exe /platform:x64 /optimize+ /codepage:65001 "/win32manifest:$PSScriptRoot\repair.manifest" "/reference:$automation" "/resource:$PSScriptRoot\Repair-PMDesign.ps1,RepairScript" "/out:$outPath\PMDesign-DSH-Repair.exe" "$PSScriptRoot\Launcher.cs"
if($LASTEXITCODE -ne 0){throw 'Windows repair executable compilation failed'}
foreach($f in @('Repair.cmd','Diagnose.cmd','README.md','Repair-PMDesign.ps1','Launcher.cs','Build.ps1','repair.manifest','PMDesign-DSH-Repair.exe.config')){Copy-Item -LiteralPath (Join-Path $PSScriptRoot $f) -Destination $outPath}
Get-FileHash -LiteralPath (Join-Path $outPath 'PMDesign-DSH-Repair.exe') -Algorithm SHA256 | Format-List
