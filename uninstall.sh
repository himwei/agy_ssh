#!/usr/bin/env bash
set -euo pipefail

PLUGIN_DIR="${HOME}/.gemini/config/plugins/agy-ssh"
DATA_DIR="${HOME}/.gemini/antigravity/plugin_data/agy-ssh"

if [ -d "$PLUGIN_DIR" ]; then
  echo "[AGY SSH] Removing plugin directory: $PLUGIN_DIR"
  rm -rf "$PLUGIN_DIR"
  echo "[AGY SSH] Plugin removed."
else
  echo "[AGY SSH] Plugin directory not found: $PLUGIN_DIR"
fi

if [ -d "$DATA_DIR" ]; then
  echo "[AGY SSH] Note: Policy data was preserved at $DATA_DIR (delete manually if no longer needed)."
fi
echo "[AGY SSH] Note: ~/.ssh/config and OS credential vault entries were not modified."
