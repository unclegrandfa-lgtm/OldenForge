# SPDX-License-Identifier: MIT
$ErrorActionPreference = 'Stop'
$testFiles = Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'source') -Filter '*.test.cjs' | ForEach-Object { $_.FullName }
& node --test @testFiles
if ($LASTEXITCODE -ne 0) { throw 'JavaScript tests failed' }
