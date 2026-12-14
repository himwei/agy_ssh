$ErrorActionPreference = 'Stop'

$RepoUrl = if ($env:AGY_SSH_REPO) { $env:AGY_SSH_REPO } else { 'https://github.com/himwei/agy_ssh.git' }
$Branch = if ($env:AGY_SSH_BRANCH) { $env:AGY_SSH_BRANCH } else { 'main' }
$PluginDir = Join-Path $env:USERPROFILE '.gemini\config\plugins\agy-ssh'

function Require-Command($Name) {
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    throw "Required command '$Name' was not found in PATH. Please install it first."
  }
}

Require-Command 'git'
Require-Command 'node'
Require-Command 'npm'

$nodeMajor = [int]((node -v).TrimStart('v').Split('.')[0])
if ($nodeMajor -lt 20) {
  throw "Node.js >= 20 is required (current: $(node -v))."
}

$pluginsRoot = Split-Path -Parent $PluginDir
if (-not (Test-Path $pluginsRoot)) {
  New-Item -ItemType Directory -Force -Path $pluginsRoot | Out-Null
}

if (Test-Path (Join-Path $PluginDir '.git')) {
  Write-Host "[AGY SSH] Updating existing installation in $PluginDir ..." -ForegroundColor Cyan
  git -C $PluginDir fetch origin $Branch
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  git -C $PluginDir checkout $Branch
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  git -C $PluginDir pull --ff-only origin $Branch
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} elseif (Test-Path $PluginDir) {
  throw "Target directory $PluginDir already exists and is not a git repository. Remove it first or run uninstall.ps1."
} else {
  Write-Host "[AGY SSH] Cloning $RepoUrl ($Branch) -> $PluginDir ..." -ForegroundColor Cyan
  git clone --depth 1 --branch $Branch $RepoUrl $PluginDir
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Write-Host "[AGY SSH] Installing runtime dependencies ..." -ForegroundColor Cyan
Push-Location $PluginDir
try {
  npm ci --omit=dev
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
  Pop-Location
}

Write-Host ""
Write-Host "[AGY SSH] Installed successfully!" -ForegroundColor Green
Write-Host "  Plugin path : $PluginDir"
Write-Host "  Next step   : Open Antigravity -> click 'SSH Hosts' in the left sidebar (or '+' -> 'SSH' in the side pane)."
Write-Host "  From dsh_ssh: Open 'SSH Hosts' -> 'DSH Migrate' tab to import your policies and vault credentials in one click."
