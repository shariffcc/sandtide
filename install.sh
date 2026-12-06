#!/usr/bin/env bash
# Sandtide: one command to install. Opens a menu where you pick the accent, what to change
# and what to leave alone. Options are passed on (see ./install.sh --help).
exec "$(dirname "$0")/scripts/install.sh" "$@"
