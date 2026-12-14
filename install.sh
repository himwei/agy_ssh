#!/usr/bin/env bash
set -euo pipefail

REPO_URL="${AGY_SSH_REPO:-https://github.com/himwei/agy_ssh.git}"
BRANCH="${AGY_SSH_BRANCH:-main}"
PLUGIN_DIR="${HOME}/.gemini/config/plugins/agy-ssh"

for cmd in git node npm; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "[AGY SSH] Error: '$cmd' is required but not found in PATH." >&2
    exit 1
  fi
done

NODE_MAJOR="$(node -v | sed 's/^v//' | cut -d. -f1)"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "[AGY SSH] Error: Node.js >= 20 is required (current: $(node -v))." >&2
  exit 1
fi

mkdir -p "$(dirname "$PLUGIN_DIR")"

if [ -d "$PLUGIN_DIR/.git" ]; then
  echo "[AGY SSH] Updating existing installation in $PLUGIN_DIR ..."
  git -C "$PLUGIN_DIR" fetch origin "$BRANCH"
  git -C "$PLUGIN_DIR" checkout "$BRANCH"
  git -C "$PLUGIN_DIR" pull --ff-only origin "$BRANCH"
elif [ -e "$PLUGIN_DIR" ]; then
  echo "[AGY SSH] Error: $PLUGIN_DIR already exists and is not a git repo. Remove it first." >&2
  exit 1
else
  echo "[AGY SSH] Cloning $REPO_URL ($BRANCH) -> $PLUGIN_DIR ..."
  git clone --depth 1 --branch "$BRANCH" "$REPO_URL" "$PLUGIN_DIR"
fi

echo "[AGY SSH] Installing runtime dependencies ..."
(cd "$PLUGIN_DIR" && npm ci --omit=dev)

echo ""
echo "[AGY SSH] Installed successfully!"
echo "  Plugin path : $PLUGIN_DIR"
echo "  Next step   : Open Antigravity -> click 'SSH Hosts' in the left sidebar (or '+' -> 'SSH' in the side pane)."
echo "  From dsh_ssh: Open 'SSH Hosts' -> 'DSH Migrate' tab to import your policies and vault credentials in one click."
