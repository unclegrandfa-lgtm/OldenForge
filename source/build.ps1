$ErrorActionPreference = 'Stop'
$packageRoot = Split-Path -Parent $PSScriptRoot
$compilerPath = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$references = @('System.dll','System.Core.dll','System.Drawing.dll','System.Windows.Forms.dll','System.Web.Extensions.dll',(Join-Path $packageRoot 'Microsoft.Web.WebView2.Core.dll'),(Join-Path $packageRoot 'Microsoft.Web.WebView2.WinForms.dll'))
$compilerArguments = @('/nologo','/target:winexe','/platform:x64','/optimize+',('/out:' + (Join-Path $packageRoot 'OldenForge.exe')),('/win32manifest:' + (Join-Path $PSScriptRoot 'app.manifest')))
if (Test-Path -LiteralPath (Join-Path $packageRoot 'forge.ico')) { $compilerArguments += '/win32icon:' + (Join-Path $packageRoot 'forge.ico') }
foreach ($referencePath in $references) { $compilerArguments += '/reference:' + $referencePath }
$compilerArguments += Join-Path $PSScriptRoot 'OldenForge.cs'
$compilerArguments += Join-Path $PSScriptRoot 'AssemblyInfo.cs'
& $compilerPath @compilerArguments
if ($LASTEXITCODE -ne 0) { throw 'C# compilation failed' }
Write-Output 'Built OldenForge.exe'
