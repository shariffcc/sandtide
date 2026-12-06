#!/usr/bin/env bash
# Undo everything install.sh did, using its change log (newest change first).
#
#   ./scripts/uninstall.sh            asks first, then restores originals and removes files we created
#   ./scripts/uninstall.sh --yes      don't ask
#   ./scripts/uninstall.sh --dry-run  show what would happen
#   (to remove single parts: ./install.sh --remove cursor,vscode; see ./install.sh --status)

# shellcheck source=lib/common.sh
. "$(dirname "$0")/lib/common.sh"
# shellcheck source=lib/undo.sh
. "$(dirname "$0")/lib/undo.sh"

YES=0
for arg in "$@"; do
	case "$arg" in
		--dry-run|-n) DRY_RUN=1 ;;
		--yes|-y) YES=1 ;;
		-h|--help) sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
		*) die "unknown option: $arg (to remove single parts: ./install.sh --remove <part>)" ;;
	esac
done

[ -f "$MANIFEST" ] || die "nothing to undo: no change log at $MANIFEST"
banner "putting your desktop back the way it was"

# What will happen, then ask (a dry run changes nothing, so it doesn't ask)
changes="$(grep -cv '^#' "$MANIFEST" || true)"
parts="$(parts_installed | paste -sd' ' - | sed 's/ /, /g')"
say "  This undoes ${c_b}$changes changes${c_0} and puts back your own settings and files."
[ -z "$parts" ] || say "  Parts: $parts"
say "  Backups stay in $BACKUP_DIR"
say ""
if [ "$DRY_RUN" != 1 ] && [ "$YES" != 1 ]; then
	[ -t 0 ] || die "not a terminal: run ./uninstall.sh --yes to uninstall without asking"
	read -r -p "  Uninstall $NAME? [y/N] " ans
	[[ "$ans" =~ ^[Yy] ]] || { info "nothing changed"; exit 0; }
fi

step "Uninstalling $NAME$([ "$DRY_RUN" = 1 ] && echo ' — dry run')"
undo_all

if [ "$DRY_RUN" != 1 ]; then
	has systemctl && systemctl --user daemon-reload 2>/dev/null || true
	rmdir --ignore-fail-on-non-empty "$CONFIG/$NAME_LC" 2>/dev/null || true
	mv "$MANIFEST" "$MANIFEST.undone-$(date +%Y%m%d-%H%M%S)"
	info "change log archived; backups kept in $BACKUP_DIR"
fi
step "Done. Open a new terminal and restart open apps."
