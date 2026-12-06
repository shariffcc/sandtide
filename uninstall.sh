#!/usr/bin/env bash
# Sandtide: undo everything the installer changed (restores your original files and settings).
exec "$(dirname "$0")/scripts/uninstall.sh" "$@"
