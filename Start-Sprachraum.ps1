param([switch]$Lan)
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
if (-not (Test-Path -LiteralPath "node_modules")) {
    npm ci
    if ($LASTEXITCODE) { throw "Could not install local packages." }
}
if (-not (Test-Path -LiteralPath "dist/sw.js")) {
    npm run build
    if ($LASTEXITCODE) { throw "Could not build Sprachraum." }
}
if ($Lan) { node tools/serve.mjs --lan }
else { node tools/serve.mjs }
