#!/usr/bin/env bash
# System parts: the login screen (GDM) and the boot splash (Plymouth).
# Run it as yourself: it builds the files as you, then asks for your sudo password for the
# few steps that write to /usr/share. Both are switched with update-alternatives, so
# uninstall puts back exactly what you had (Yaru for GDM, bgrt for Plymouth).
#
#   ./scripts/system.sh install gdm plymouth          light or dark: follows your current mode
#   ./scripts/system.sh install gdm --light           force a mode (--light / --dark)
#   ./scripts/system.sh uninstall gdm plymouth        restore the previous ones
#   ./scripts/system.sh build gdm plymouth            only build (into themes/system), no sudo
#   ./scripts/system.sh status                        show what is active
#
# Changes show at the next login screen / boot. If the login screen ever looks wrong, switch to
# a text console (Ctrl+Alt+F3), log in and run: sudo update-alternatives --auto gdm-theme.gresource

set -euo pipefail
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NAME="$(sed -n 's/^NAME=//p' "$REPO/theme.conf" 2>/dev/null)"; NAME="${NAME:-Sandtide}"
NAME_LC="$(tr '[:upper:]' '[:lower:]' <<<"$NAME")"
STATE=/var/lib/$NAME_LC
GDM_DIR=/usr/share/gnome-shell/theme/$NAME
GDM_RES=$GDM_DIR/gnome-shell-theme.gresource
PLY_DIR=/usr/share/plymouth/themes/$NAME_LC
PLY_FILE=$PLY_DIR/$NAME_LC.plymouth

say()  { printf '%s\n' "$*"; }
step() { printf '\033[32m==>\033[0m \033[1m%s\033[0m\n' "$*"; }
info() { printf '    %s\n' "$*"; }
die()  { printf '  ✘ %s\n' "$*" >&2; exit 1; }
usage() { sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }
alt_value() { update-alternatives --query "$1" 2>/dev/null | sed -n 's/^Value: //p'; }

# ---------------- root part (re-run through sudo) ----------------

root_install_gdm() {
	local build="$1" prev
	[ -f "$build/gdm/$NAME_LC-gdm.gresource" ] || die "missing build: $build/gdm"
	prev="$(alt_value gdm-theme.gresource)"
	mkdir -p "$STATE"
	[ "$prev" = "$GDM_RES" ] || printf '%s\n' "$prev" > "$STATE/gdm-previous"
	install -D -m 644 "$build/gdm/$NAME_LC-gdm.gresource" "$GDM_RES"
	update-alternatives --install /usr/share/gnome-shell/gdm-theme.gresource gdm-theme.gresource "$GDM_RES" 0
	update-alternatives --set gdm-theme.gresource "$GDM_RES"
	info "login screen: $NAME (was: ${prev:-?}). It shows at the next login screen."
}

root_uninstall_gdm() {
	local prev
	prev="$(cat "$STATE/gdm-previous" 2>/dev/null || true)"
	if [ -n "$prev" ] && [ -f "$prev" ]; then update-alternatives --set gdm-theme.gresource "$prev"
	else update-alternatives --auto gdm-theme.gresource; fi
	update-alternatives --remove gdm-theme.gresource "$GDM_RES" 2>/dev/null || true
	rm -rf -- "$GDM_DIR" "$STATE/gdm-previous"
	info "login screen restored: $(alt_value gdm-theme.gresource)"
}

root_install_plymouth() {
	local build="$1" prev f
	[ -f "$build/plymouth/$NAME_LC.plymouth" ] || die "missing build: $build/plymouth"
	prev="$(alt_value default.plymouth)"
	mkdir -p "$STATE"
	[ "$prev" = "$PLY_FILE" ] || printf '%s\n' "$prev" > "$STATE/plymouth-previous"
	rm -rf -- "$PLY_DIR"
	install -d -m 755 "$PLY_DIR"
	install -m 644 "$build"/plymouth/* "$PLY_DIR/"
	# password prompt images (disk encryption) from the stock spinner theme
	for f in entry bullet lock capslock keyboard keymap-render; do
		[ -f "/usr/share/plymouth/themes/spinner/$f.png" ] && install -m 644 "/usr/share/plymouth/themes/spinner/$f.png" "$PLY_DIR/"
	done
	update-alternatives --install /usr/share/plymouth/themes/default.plymouth default.plymouth "$PLY_FILE" 0
	update-alternatives --set default.plymouth "$PLY_FILE"
	info "updating the initramfs (takes a minute)"
	update-initramfs -u
	info "boot splash: $NAME (was: ${prev:-?}). It shows at the next boot."
}

root_uninstall_plymouth() {
	local prev
	prev="$(cat "$STATE/plymouth-previous" 2>/dev/null || true)"
	if [ -n "$prev" ] && [ -f "$prev" ]; then update-alternatives --set default.plymouth "$prev"
	else update-alternatives --auto default.plymouth; fi
	update-alternatives --remove default.plymouth "$PLY_FILE" 2>/dev/null || true
	rm -rf -- "$PLY_DIR" "$STATE/plymouth-previous"
	info "updating the initramfs (takes a minute)"
	update-initramfs -u
	info "boot splash restored: $(alt_value default.plymouth)"
}

if [ "${1:-}" = __root ]; then
	[ "$EUID" = 0 ] || die "internal: needs root"
	action="$2" build="$3"; shift 3
	for part in "$@"; do "root_${action}_${part}" "$build"; done
	rmdir "$STATE" 2>/dev/null || true
	exit 0
fi

# ---------------- user part ----------------

[ "$EUID" != 0 ] || die "run it without sudo: it builds as you and asks for sudo itself"
action="${1:-}"; [ -n "$action" ] || usage 1; shift
parts=() mode=""
for a in "$@"; do
	case "$a" in
		gdm|plymouth) parts+=("$a") ;;
		--light) mode=light ;;
		--dark) mode=dark ;;
		-h|--help) usage ;;
		*) die "unknown argument: $a" ;;
	esac
done

case "$action" in
	status)
		say "login screen (gdm-theme.gresource): $(alt_value gdm-theme.gresource)"
		say "boot splash (default.plymouth):     $(alt_value default.plymouth)"
		exit 0 ;;
	install|uninstall|build) [ "${#parts[@]}" -gt 0 ] || die "say which: gdm and/or plymouth" ;;
	-h|--help) usage ;;
	*) die "unknown action: $action" ;;
esac

if [ "$action" = uninstall ]; then
	step "Restoring: ${parts[*]} (asks for your sudo password)"
	exec sudo "$0" __root uninstall /nonexistent "${parts[@]}"
fi

cfg="${XDG_CONFIG_HOME:-$HOME/.config}/$NAME_LC"
ACCENT="cyan" SD_WALLPAPER="tide"
[ -r "$cfg/accent.sh" ] && ACCENT="$(sed -n 's/^SD_ACCENT=//p' "$cfg/accent.sh")"
# shellcheck source=/dev/null
[ -r "$cfg/config" ] && . "$cfg/config"
if [ -z "$mode" ]; then
	case "$(gsettings get org.gnome.desktop.interface color-scheme 2>/dev/null)" in *dark*) mode=dark ;; *) mode=light ;; esac
fi
Mode="${mode^}"
BUILD="$REPO/themes/system"
rm -rf -- "$BUILD"; mkdir -p "$BUILD"

build_gdm() {
	step "Building the login screen theme ($mode, accent $ACCENT)"
	local css="$REPO/themes/$NAME-$Mode/gnome-shell/gnome-shell.css" w="$BUILD/gdm" res r paper wp
	[ -f "$css" ] || "$REPO/scripts/build.sh" --accent "$ACCENT"
	[ -f "$css" ] || die "no Shell theme at $css"
	res="$w/res/org/gnome/shell/theme"
	mkdir -p "$res"
	# GNOME's own images that the stylesheet refers to as resource:///org/gnome/shell/theme/...
	for r in $(gresource list /usr/share/gnome-shell/gnome-shell-theme.gresource | grep -v '\.css$'); do
		mkdir -p "$w/res$(dirname "$r")"
		gresource extract /usr/share/gnome-shell/gnome-shell-theme.gresource "$r" > "$w/res$r"
	done
	cp "$css" "$res/gdm.css"
	cp -r "$(dirname "$css")/assets" "$res/assets"
	paper="$(python3 -I -c "import json,sys; print(json.load(open(sys.argv[1]))[sys.argv[2]]['paper'])" "$REPO/src/tokens.json" "$mode")"
	wp="$HOME/.local/share/backgrounds/$NAME_LC/$NAME_LC-$SD_WALLPAPER-$mode.png"
	if [ -f "$wp" ]; then
		# the wallpaper behind the login box, scaled to 1920 wide to keep the file small
		python3 -I -c "
import gi, sys; gi.require_version('GdkPixbuf', '2.0'); from gi.repository import GdkPixbuf
p = GdkPixbuf.Pixbuf.new_from_file_at_scale(sys.argv[1], 1920, -1, True); p.savev(sys.argv[2], 'png', [], [])" "$wp" "$res/$NAME_LC-background.png"
		printf '\n/* %s login screen background */\n#lockDialogGroup { background: %s url("resource:///org/gnome/shell/theme/%s-background.png"); background-size: cover; background-position: center; }\n' \
			"$NAME" "$paper" "$NAME_LC" >> "$res/gdm.css"
		info "background: $SD_WALLPAPER ($mode)"
	else
		printf '\n#lockDialogGroup { background-color: %s; }\n' "$paper" >> "$res/gdm.css"
	fi
	{
		echo '<?xml version="1.0" encoding="UTF-8"?>'
		echo '<gresources><gresource prefix="/">'
		(cd "$w/res" && find . -type f | sed 's|^\./||' | sort | sed 's|.*|<file>&</file>|')
		echo '</gresource></gresources>'
	} > "$w/gdm.gresource.xml"
	glib-compile-resources --sourcedir="$w/res" --target="$w/$NAME_LC-gdm.gresource" "$w/gdm.gresource.xml"
	gresource list "$w/$NAME_LC-gdm.gresource" | grep -qx /org/gnome/shell/theme/gdm.css || die "gdm.css missing from the gresource"
	info "built $w/$NAME_LC-gdm.gresource"
}

build_plymouth() {
	step "Building the boot splash ($mode, accent $ACCENT)"
	command -v node >/dev/null || die "node is needed to draw the logo"
	node --input-type=module -e "
import { logoSVG } from '$REPO/icons/src/folders.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const T = JSON.parse(readFileSync('$REPO/src/tokens.json', 'utf8'));
writeFileSync('$BUILD/logo.svg', logoSVG({ ...T['$mode'], ...T.accents['$ACCENT']['$mode'].colors }, 160));"
	python3 -I "$REPO/system/plymouth/render.py" --logo "$BUILD/logo.svg" --out "$BUILD/plymouth" --mode "$mode" --accent "$ACCENT" | sed 's/^/    /'
}

for part in "${parts[@]}"; do "build_$part"; done
[ "$action" = build ] && exit 0
step "Installing: ${parts[*]} (asks for your sudo password)"
exec sudo "$0" __root install "$BUILD" "${parts[@]}"
