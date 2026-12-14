$ErrorActionPreference = 'Stop'

$PluginDir = Join-Path $env:USERPROFILE '.gemini\config\plugins\agy-ssh'
$DataDir = Join-Path $env:USERPROFILE '.gemini\antigravity\plugin_data\agy-ssh'

if (Test-Path $PluginDir) {
  Write-Host "[AGY SSH] Removing plugin directory: $PluginDir" -ForegroundColor Yellow
  Remove-Item -Recurse -Force $PluginDir
  Write-Host "[AGY SSH] Plugin removed." -ForegroundColor Green
} else {
  Write-Host "[AGY SSH] Plugin directory not found: $PluginDir"
}

if (Test-Path $DataDir) {
  Write-Host "[AGY SSH] Note: Policy data was preserved at $DataDir (delete manually if no longer needed)."
}
Write-Host "[AGY SSH] Note: ~/.ssh/config and OS Credential Manager entries were not modified."
