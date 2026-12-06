# shellcheck shell=bash
# Shared helpers for install.sh / uninstall.sh.
#
# Every change is recorded in a manifest so uninstall.sh can undo it exactly:
#   backup  <path>          file existed: original saved under $BACKUP_DIR, restore on uninstall
#   created <path>          file did not exist: delete on uninstall
#   block   <path>          marked block added to a user file (rc files): remove on uninstall
#   dconf   <dir> <dump>    dconf dir dumped before changes: reset + reload on uninstall
#   gitinclude <path>       include.path added to ~/.gitconfig: unset on uninstall
#   gsetting <schema> <key> <old-value>   gsettings key changed: set back on uninstall
#   systemd <unit>          systemd user unit enabled: disable + stop on uninstall
#   gsettingdir <dir> <schema> <key> <old>   same as gsetting, for a schema outside the system dir
#   jsblock <path>          marked "// >>> name >>>" block in a JS file (Firefox user.js)
#   jsonkey <file> <key> <old>   top-level key in a JSONC file (VS Code settings.json)
#   vscode-ext <id>         VS Code extension installed: uninstall it
#   extension <uuid>        GNOME Shell extension added to enabled-extensions: remove it
# A path is backed up only the FIRST time, so reinstalling never overwrites your original.

set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=/dev/null
. "$REPO/theme.conf"
NAME_LC="$(printf '%s' "$NAME" | tr '[:upper:]' '[:lower:]')"
MONO="JetBrains Mono"

CONFIG="${XDG_CONFIG_HOME:-$HOME/.config}"
STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/${NAME_LC}"
BACKUP_DIR="$STATE_DIR/backup"
MANIFEST="$STATE_DIR/manifest"
MARK_BEGIN="# >>> ${NAME_LC} >>>"
MARK_END="# <<< ${NAME_LC} <<<"
DRY_RUN="${DRY_RUN:-0}"

c_dim=$'\e[2m'; c_ok=$'\e[32m'; c_warn=$'\e[33m'; c_err=$'\e[31m'; c_b=$'\e[1m'; c_0=$'\e[0m'
say()  { printf '%s\n' "$*"; }
step() { printf '%s==>%s %s%s%s\n' "$c_ok" "$c_0" "$c_b" "$*" "$c_0"; }
info() { printf '    %s%s%s\n' "$c_dim" "$*" "$c_0"; }
warn() { printf '%s  ! %s%s\n' "$c_warn" "$*" "$c_0"; }
die()  { printf '%s  ✘ %s%s\n' "$c_err" "$*" "$c_0" >&2; exit 1; }

# The name in big letters at the top of install/uninstall: water (the accent) over sand.
# Uses the terminal's own 16 colors, so it looks right in any palette. Plain text when the
# output isn't a terminal, NO_COLOR is set, the window is narrow, or the project is renamed.
BANNER_ROWS=(
	'███████╗ █████╗ ███╗   ██╗██████╗ ████████╗██╗██████╗ ███████╗'
	'██╔════╝██╔══██╗████╗  ██║██╔══██╗╚══██╔══╝██║██╔══██╗██╔════╝'
	'███████╗███████║██╔██╗ ██║██║  ██║   ██║   ██║██║  ██║█████╗'
	'╚════██║██╔══██║██║╚██╗██║██║  ██║   ██║   ██║██║  ██║██╔══╝'
	'███████║██║  ██║██║ ╚████║██████╔╝   ██║   ██║██████╔╝███████╗'
	'╚══════╝╚═╝  ╚═╝╚═╝  ╚═══╝╚═════╝    ╚═╝   ╚═╝╚═════╝ ╚══════╝'
)
banner() {
	local sub="${1:-a warm paper-and-ink theme for GNOME}" slot=6 file="$CONFIG/$NAME_LC/accent.sh" i
	if [ ! -t 1 ] || [ -n "${NO_COLOR:-}" ] || [ "$NAME" != Sandtide ] || [ "${COLUMNS:-$(tput cols 2>/dev/null || echo 80)}" -lt 66 ]; then
		printf '\n%s%s%s — %s\n\n' "$c_b" "$NAME" "$c_0" "$sub"
		return 0
	fi
	if [ -n "${ACCENT_ANSI:-}" ]; then slot="$ACCENT_ANSI"
	elif [ -r "$file" ]; then slot="$(sed -n 's/^SD_ACCENT_ANSI=//p' "$file")"; fi
	case "$slot" in [0-7]) ;; *) slot=6 ;; esac
	printf '\n'
	for i in 0 1 2 3 4 5; do
		if [ "$i" -lt 3 ]; then printf '  \e[1;3%sm%s%s\n' "$slot" "${BANNER_ROWS[$i]}" "$c_0"
		else printf '  \e[1;33m%s%s\n' "${BANNER_ROWS[$i]}" "$c_0"; fi
	done
	printf '  \e[3%sm≈≈≈%s %s%s%s \e[33m≈≈≈%s\n\n' "$slot" "$c_0" "$c_dim" "$sub" "$c_0" "$c_0"
}
has()  { command -v "$1" >/dev/null 2>&1; }
run()  { if [ "$DRY_RUN" = 1 ]; then info "(dry-run) $*"; else "$@"; fi; }

# The change log. Lines are tagged "@<part> " with the menu id of the part being installed
# (PART, set by install.sh), so one part can be removed later; see lib/undo.sh.
# The checks below ignore the tag: a change is logged once, with the value from before Sandtide.
PART=""
MANIFEST_V2="# $NAME_LC change log v2: lines start with @<part>"
manifest_has() {
	[ -f "$MANIFEST" ] && L="$1" awk '{ sub(/^@[a-z0-9-]+ /, "") } $0 == ENVIRON["L"] { f = 1; exit } END { exit !f }' "$MANIFEST"
}
# Is there a line starting with this text (ignoring the tag)?
manifest_has_prefix() {
	[ -f "$MANIFEST" ] && L="$1" awk '{ sub(/^@[a-z0-9-]+ /, "") } index($0, ENVIRON["L"]) == 1 { f = 1; exit } END { exit !f }' "$MANIFEST"
}
manifest_add() {
	[ "$DRY_RUN" = 1 ] && return 0
	mkdir -p "$STATE_DIR"
	[ -s "$MANIFEST" ] || printf '%s\n' "$MANIFEST_V2" > "$MANIFEST"
	manifest_has "$1" || printf '%s\n' "${PART:+@$PART }$1" >> "$MANIFEST"
}

# Remember the original state of a path before we touch it (first time only).
track() {
	local path="$1"
	manifest_has "backup $path" && return 0
	manifest_has "created $path" && return 0
	if [ -e "$path" ] || [ -L "$path" ]; then
		local dest="$BACKUP_DIR/${path#"$HOME"/}"
		run mkdir -p "$(dirname "$dest")"
		run cp -a "$path" "$dest"
		manifest_add "backup $path"
		info "backed up $path"
	else
		manifest_add "created $path"
	fi
}

# Copy a repo file to $dest, filling in @NAME@ @NAME_LC@ @MONO@ @ACCENT@ @ACCENT_ANSI@ @ACCENT_NAME@.
render() {
	local src="$1" dest="$2"
	track "$dest"
	run mkdir -p "$(dirname "$dest")"
	if [ "$DRY_RUN" = 1 ]; then info "(dry-run) write $dest"; return 0; fi
	sed -e "s|@NAME_LC@|$NAME_LC|g" -e "s|@NAME@|$NAME|g" -e "s|@MONO@|$MONO|g" \
		-e "s|@ACCENT_ANSI@|$ACCENT_ANSI|g" -e "s|@ACCENT_NAME@|$ACCENT_NAME|g" -e "s|@ACCENT@|$ACCENT|g" \
		"$src" > "$dest"
	info "wrote $dest"
}

# Nerd Font symbols (prompt chips) for terminals without built-in glyphs (Ghostty has them).
ensure_symbols_font() {
	local dest="$HOME/.local/share/fonts/SymbolsNerdFont" ver="3.4.0" tmp
	if ! fc-list : family 2>/dev/null | grep '^Symbols Nerd Font' >/dev/null; then
		has curl && has unzip || { warn "curl/unzip missing: install Symbols Nerd Font manually"; return 0; }
		tmp="$(mktemp -d)"
		info "downloading Symbols Nerd Font $ver (MIT)"
		run curl -fsSL -o "$tmp/s.zip" "https://github.com/ryanoasis/nerd-fonts/releases/download/v$ver/NerdFontsSymbolsOnly.zip"
		run unzip -qo "$tmp/s.zip" -d "$tmp/x"
		track "$dest"
		run mkdir -p "$dest"
		run cp "$tmp"/x/SymbolsNerdFont*.ttf "$dest/"
		[ -f "$tmp/x/LICENSE" ] && run cp "$tmp/x/LICENSE" "$dest/"
		rm -rf -- "$tmp"
	else
		info "Symbols Nerd Font already installed"
	fi
	render "$REPO/terminal/fontconfig/symbols.conf" "$CONFIG/fontconfig/conf.d/50-$NAME_LC-symbols.conf"
	run fc-cache -f >/dev/null 2>&1
}

# Copy a file or directory as-is (no placeholder filling), replacing what's there.
copy() {
	local src="$1" dest="$2"
	track "$dest"
	run mkdir -p "$(dirname "$dest")"
	run rm -rf -- "$dest"
	run cp -r "$src" "$dest"
	[ "$DRY_RUN" = 1 ] || info "wrote $dest"
}

# Set a gsettings key, logging its original value the first time.
# Skipped quietly when the schema isn't installed (e.g. gedit missing).
set_gsetting() {
	local schema="$1" key="$2" value="$3" old
	gsettings writable "$schema" "$key" >/dev/null 2>&1 || { info "$schema $key not available — skipped"; return 0; }
	if ! manifest_has_prefix "gsetting $schema $key "; then
		old="$(gsettings get "$schema" "$key")"
		manifest_add "gsetting $schema $key $old"
		[ "$DRY_RUN" = 1 ] || info "saved $schema $key = $old"
	fi
	run gsettings set "$schema" "$key" "$value"
}

# A color token as "rgb(r, g, b)": token_rgb <scss file> <name>  (for settings that want rgb)
token_rgb() {
	local hex
	hex="$(sed -nE "s/^\\\$$2: (#[0-9a-fA-F]{6});.*/\\1/p" "$1" | head -n 1)"
	[ -n "$hex" ] || die "token $2 not found in $1"
	printf 'rgb(%d, %d, %d)' "0x${hex:1:2}" "0x${hex:3:2}" "0x${hex:5:2}"
}

# Current GNOME mode: light or dark.
color_mode() {
	case "$(gsettings get org.gnome.desktop.interface color-scheme 2>/dev/null)" in
		*dark*) echo dark ;;
		*) echo light ;;
	esac
}

# Add (or replace) our marked block at the end of a user file.
add_block() {
	local file="$1" content="$2"
	[ -f "$file" ] || return 0
	if ! manifest_has "block $file"; then
		# keep a one-time safety copy too, even though uninstall only removes the block
		local dest="$BACKUP_DIR/${file#"$HOME"/}"
		[ -e "$dest" ] || { run mkdir -p "$(dirname "$dest")"; run cp -a "$file" "$dest"; }
	fi
	if [ "$DRY_RUN" = 1 ]; then info "(dry-run) add block to $file"; return 0; fi
	remove_block "$file"
	printf '\n%s\n%s\n%s\n' "$MARK_BEGIN" "$content" "$MARK_END" >> "$file"
	manifest_add "block $file"
	info "added block to $file"
}

remove_block() {
	local file="$1"
	[ -f "$file" ] || return 0
	grep -qxF "$MARK_BEGIN" "$file" || return 0
	local tmp; tmp="$(mktemp)"
	# drop the block and the one blank line add_block put before it
	awk -v b="$MARK_BEGIN" -v e="$MARK_END" '
		$0 == b { skip = 1; if (have && prev == "") have = 0; next }
		$0 == e { skip = 0; next }
		skip { next }
		{ if (have) print prev; prev = $0; have = 1 }
		END { if (have) print prev }
	' "$file" > "$tmp"
	cat "$tmp" > "$file"   # keep owner/permissions of the original file
	rm -f "$tmp"
}

# Accent name -> ANSI slot (terminal/accents.tsv) and starship color name.
set_accent() {
	ACCENT="$1"
	ACCENT_ANSI="$(awk -v a="$ACCENT" '$1 == a { print $2 }' "$REPO/terminal/accents.tsv")"
	[ -n "$ACCENT_ANSI" ] || die "unknown accent '$ACCENT' (choose: $(accent_list))"
	local names=(black red green yellow blue purple cyan white)
	ACCENT_NAME="${names[$ACCENT_ANSI]}"
}
accent_list() { awk '!/^#/ { printf "%s ", $1 }' "$REPO/terminal/accents.tsv"; }

ensure_font() {
	if fc-list : family 2>/dev/null | grep -i "^$MONO" >/dev/null; then info "$MONO already installed"; return 0; fi
	has curl && has unzip || { warn "curl/unzip missing: install $MONO manually"; return 0; }
	local ver="2.304" tmp dest="$HOME/.local/share/fonts/JetBrainsMono"
	tmp="$(mktemp -d)"
	info "downloading $MONO $ver (OFL-1.1)"
	run curl -fsSL -o "$tmp/jb.zip" "https://github.com/JetBrains/JetBrainsMono/releases/download/v$ver/JetBrainsMono-$ver.zip"
	run unzip -qo "$tmp/jb.zip" -d "$tmp/x"
	track "$dest"
	run mkdir -p "$dest"
	run cp "$tmp"/x/fonts/ttf/JetBrainsMono-*.ttf "$dest/"
	run fc-cache -f "$dest" >/dev/null
	rm -rf -- "$tmp"
}
