#!/usr/bin/env bash
# Install the theme for the current user. Nothing here needs sudo.
#
#   ./scripts/install.sh                     interactive menu: accent, what to change, wallpaper
#   ./scripts/install.sh -y                  no menu: install the defaults (accent: current or cyan)
#   ./scripts/install.sh --accent violet     pick the accent directly; rerun to change it
#   ./scripts/install.sh --only gtk          install selected components only (terminal, gtk, shell, icons, cursor, apps, wallpaper, fonts, sound, clock, switcher)
#   ./scripts/install.sh --skip neofetch,vim skip parts (font ghostty gnome-terminal starship shell vim
#                                            neofetch extras | gtk-theme editor | shell-theme dock |
#                                            vscode firefox chrome qt telegram flatpak)
#   ./scripts/install.sh --with vscode       also install opt-in parts (vscode: replaces your VS Code theme)
#   ./scripts/install.sh --add vscode,cursor add parts, keep the rest as it is (names: --status)
#   ./scripts/install.sh --remove cursor     remove parts and put back what they changed
#   ./scripts/install.sh --status            list the parts and which are installed
#   ./scripts/install.sh --dry-run           show what would change
#
# Components (default: all available): terminal gtk shell icons cursor apps wallpaper fonts sound clock switcher
# Undo everything with ./scripts/uninstall.sh

# shellcheck source=lib/common.sh
. "$(dirname "$0")/lib/common.sh"
# shellcheck source=lib/undo.sh
. "$(dirname "$0")/lib/undo.sh"
# shellcheck source=lib/shell.sh
. "$(dirname "$0")/lib/shell.sh"
# shellcheck source=lib/icons.sh
. "$(dirname "$0")/lib/icons.sh"
# shellcheck source=lib/desktop.sh
. "$(dirname "$0")/lib/desktop.sh"
# shellcheck source=lib/clock.sh
. "$(dirname "$0")/lib/clock.sh"
# shellcheck source=lib/menu.sh
. "$(dirname "$0")/lib/menu.sh"
# App themes: one lib per app, each defines install_<app>
for _lib in "$(dirname "$0")"/lib/apps-*.sh; do
	# shellcheck source=/dev/null
	[ -f "$_lib" ] && . "$_lib"
done

COMPONENTS_ALL="terminal gtk shell icons cursor apps wallpaper fonts sound clock switcher"
ONLY=""
SKIP=""
WITH=""
YES=0
MENU=0
ACCENT_ARG=""
ADD="" REMOVE="" STATUS=0
while [ $# -gt 0 ]; do
	case "$1" in
		--accent) ACCENT_ARG="${2:-}"; shift ;;
		--accent=*) ACCENT_ARG="${1#*=}" ;;
		--only) ONLY="${2:-}"; shift ;;
		--only=*) ONLY="${1#*=}" ;;
		--skip) SKIP="${2:-}"; shift ;;
		--skip=*) SKIP="${1#*=}" ;;
		--with) WITH="${2:-}"; shift ;;
		--with=*) WITH="${1#*=}" ;;
		--add) ADD="${2:-}"; shift ;;
		--add=*) ADD="${1#*=}" ;;
		--remove) REMOVE="${2:-}"; shift ;;
		--remove=*) REMOVE="${1#*=}" ;;
		--status) STATUS=1 ;;
		--dry-run|-n) DRY_RUN=1 ;;
		--yes|-y) YES=1 ;;
		--menu) MENU=1 ;;
		-h|--help) sed -n '2,19p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
		*) die "unknown option: $1" ;;
	esac
	shift
done
want() { [ -z "$ONLY" ] || [[ ",$ONLY," == *",$1,"* ]]; }
skip() { [[ ",$SKIP," == *",$1,"* ]] && { [ -n "$ONLY_IDS" ] || info "$1 — skipped (--skip)"; }; }
# part <menu id> <command>: run one install step and tag its changes with the part, so
# --remove can undo just that part. With --add, only the added parts run.
ONLY_IDS=""
part() {
	local id="$1"; shift
	[ -z "$ONLY_IDS" ] || [[ ",$ONLY_IDS," == *",$id,"* ]] || return 0
	PART="$id"
	"$@"
	PART=""
}

# ---------- accent ----------
ACCENT_FILE="$CONFIG/$NAME_LC/accent.sh"
current_accent="cyan"
[ -r "$ACCENT_FILE" ] && current_accent="$(sed -n 's/^SD_ACCENT=//p' "$ACCENT_FILE")"
# Saved choices from the last menu / -y run (see README "Changing settings later")
SETTINGS_FILE="$CONFIG/$NAME_LC/config"
SD_COMPONENTS="" SD_SKIP="" SD_WITH="" SD_WALLPAPER="" SD_UI_FONT_SIZE="" SD_MONO_FONT_SIZE="" SD_BANGLA_FONT=""
SD_BANGLA_SERIF_FONT="" SD_KNOWN=""
# shellcheck source=/dev/null
[ -r "$SETTINGS_FILE" ] && . "$SETTINGS_FILE"
# Components added since the settings were saved are on by default (configs from before SD_KNOWN
# existed knew this list).
if [ -n "$SD_COMPONENTS" ]; then
	_known="${SD_KNOWN:-terminal,gtk,shell,icons,cursor,apps,wallpaper,fonts,clock,switcher}"
	for _c in $COMPONENTS_ALL; do
		[[ ",$_known," == *",$_c,"* ]] || SD_COMPONENTS+=",$_c"
	done
fi
[ -n "${SD_ACCENT:-}" ] && current_accent="$SD_ACCENT"

# ---------- --status ----------
if [ "$STATUS" = 1 ]; then
	say "${c_b}$NAME parts${c_0}   (✔ installed · add with --add <name>, remove with --remove <name>)"
	[ ! -s "$MANIFEST" ] || manifest_tagged || warn "made by an older $NAME: run ./uninstall.sh and ./install.sh once to track single parts"
	_inst="$(parts_installed)"
	for _a in "${MENU_ITEMS[@]}"; do
		IFS='|' read -r _id _comp _label _def <<<"$_a"
		if grep -qxF -- "$_id" <<<"$_inst"; then _m="${c_ok}✔${c_0}"; else _m="${c_dim}·${c_0}"; fi
		printf '  %s %-15s %s%s%s\n' "$_m" "$_id" "$c_dim" "$_label" "$c_0"
	done
	exit 0
fi

SAVE_SETTINGS=0 RAN_MENU=0 REMOVE_IDS=""
# --add / --remove: change single parts, keep everything else (and update the saved choices)
if [ -n "$ADD$REMOVE" ]; then
	_ids=" $(for _a in "${MENU_ITEMS[@]}"; do printf '%s ' "${_a%%|*}"; done)"
	for _id in ${ADD//,/ } ${REMOVE//,/ }; do
		[[ "$_ids" == *" $_id "* ]] || die "unknown part '$_id' (see ./install.sh --status)"
	done
	if [ -n "$REMOVE" ] && [ -s "$MANIFEST" ] && ! manifest_tagged; then
		die "this install was made by an older $NAME, which doesn't record which part changed what. Run ./uninstall.sh once, then ./install.sh"
	fi
	[ -z "$REMOVE" ] || REMOVE_IDS="$(parts_with_dependents "$REMOVE")"
	_picked=""
	for _a in "${MENU_ITEMS[@]}"; do
		IFS='|' read -r _id _comp _label _def <<<"$_a"
		[[ ",$REMOVE_IDS," == *",$_id,"* ]] && continue
		if [[ ",$ADD," == *",$_id,"* ]]; then _picked+="$_id"$'\n'; continue; fi
		if [ -n "$SD_COMPONENTS" ]; then _on="$(menu_default "$_id" "$_comp" "$_def")"
		elif part_installed "$_id"; then _on=on; else _on=off; fi
		if [ "$_on" = on ]; then
			_picked+="$_id"$'\n'
		fi
	done
	menu_apply "${ACCENT_ARG:-$current_accent}" "$_picked" "${SD_WALLPAPER:-tide}"
	ONLY_IDS="${ADD:-none}"
	SAVE_SETTINGS=1 YES=1
# No options on a terminal (or --menu): let the user pick everything in a menu
elif [ "$MENU" = 1 ] || { [ "$YES" = 0 ] && [ -z "$ONLY$SKIP$WITH$ACCENT_ARG" ] && [ -t 0 ] && [ -t 1 ]; }; then
	run_menu
	SAVE_SETTINGS=1 RAN_MENU=1
	# unticking something that is installed removes it (with the parts that need it)
	REMOVE_IDS="$(menu_removals)"
	if [ -n "$REMOVE_IDS" ]; then
		_p="$(grep -vxF -f <(tr ',' '\n' <<<"$REMOVE_IDS") <<<"$PICKED")" || true
		menu_apply "$ACCENT_ARG" "$_p" "$WALLPAPER"
	fi
elif [ -z "$ONLY$SKIP$WITH" ]; then
	# -y / not a terminal: repeat the saved choices (or the defaults on a first install)
	ONLY="$SD_COMPONENTS" SKIP="$SD_SKIP" WITH="$SD_WITH"
	SAVE_SETTINGS=1
fi
WALLPAPER="${WALLPAPER:-${SD_WALLPAPER:-tide}}"
export WALLPAPER
if [ -z "$ACCENT_ARG" ] && [ -t 0 ] && [ "$YES" = 0 ]; then
	say "${c_b}$NAME${c_0} — accent color: $(accent_list)"
	read -r -p "Accent [$current_accent]: " ACCENT_ARG
fi
set_accent "${ACCENT_ARG:-$current_accent}"
banner
if [ "$ONLY_IDS" = none ]; then step "Updating $NAME$([ "$DRY_RUN" = 1 ] && echo ' — dry run')"
else step "Installing $NAME (accent: $ACCENT)$([ "$DRY_RUN" = 1 ] && echo ' — dry run')"; fi

render_accent_file() {
	track "$ACCENT_FILE"
	run mkdir -p "$(dirname "$ACCENT_FILE")"
	[ "$DRY_RUN" = 1 ] || printf 'SD_ACCENT=%s\nSD_ACCENT_ANSI=%s\n' "$ACCENT" "$ACCENT_ANSI" > "$ACCENT_FILE"
}

# ---------- terminal ----------
install_ghostty() {
	has ghostty || { info "ghostty not found — skipped"; return 0; }
	step "Ghostty"
	local dir="$CONFIG/ghostty" mode main
	for mode in Light Dark; do
		render "$REPO/terminal/ghostty/themes/$ACCENT/$mode" "$dir/themes/$NAME-$mode"
	done
	render "$REPO/terminal/ghostty/config.ghostty" "$dir/$NAME_LC.ghostty"
	main="$dir/config.ghostty"
	[ -f "$main" ] || { [ -f "$dir/config" ] && main="$dir/config"; }
	if [ ! -f "$main" ]; then track "$main"; run mkdir -p "$dir"; run touch "$main"; fi
	add_block "$main" "config-file = $NAME_LC.ghostty"
	if [ "$DRY_RUN" != 1 ] && ! ghostty +validate-config >/dev/null 2>&1; then
		warn "ghostty reports config problems: run 'ghostty +validate-config'"
	fi
}

install_gnome_terminal() {
	has gnome-terminal && has dconf || { info "GNOME Terminal not found — skipped"; return 0; }
	step "GNOME Terminal profiles"
	local root="/org/gnome/terminal/legacy/profiles:/" dump="$BACKUP_DIR/gnome-terminal-profiles.dconf"
	# shellcheck source=/dev/null
	. "$REPO/terminal/gnome-terminal/uuids"
	if ! manifest_has "dconf $root $dump"; then
		run mkdir -p "$BACKUP_DIR"
		[ "$DRY_RUN" = 1 ] || dconf dump "$root" > "$dump"
		[ "$DRY_RUN" = 1 ] || {
			printf 'list=%s\ndefault=%s\n' "$(gsettings get org.gnome.Terminal.ProfilesList list)" \
				"$(gsettings get org.gnome.Terminal.ProfilesList default)" > "$dump.keys"
		}
		manifest_add "dconf $root $dump"
		info "backed up GNOME Terminal profiles"
	fi
	if [ "$DRY_RUN" = 1 ]; then info "(dry-run) dconf load $ACCENT profiles"; return 0; fi
	sed -e "s|@NAME@|$NAME|g" -e "s|@MONO@|$MONO|g" "$REPO/terminal/gnome-terminal/$ACCENT.dconf" | dconf load "$root"
	# "<Name>" is the default profile. The switcher copies the Light or Dark colors into it,
	# and GNOME Terminal recolors open tabs that use it straight away.
	local list src
	[ "$(color_mode)" = dark ] && src="$dark" || src="$light"
	dconf dump "$root:$src/" | dconf load "$root:$auto/"
	dconf write "$root:$auto/visible-name" "'$NAME'"
	list="$(gsettings get org.gnome.Terminal.ProfilesList list)"
	for id in "$light" "$dark" "$auto"; do
		[[ "$list" == *"$id"* ]] || list="${list%]}, '$id']"
	done
	gsettings set org.gnome.Terminal.ProfilesList list "$list"
	gsettings set org.gnome.Terminal.ProfilesList default "$auto"
	info "added '$NAME' (default, follows Light/Dark) plus fixed '$NAME Light' and '$NAME Dark'"
}

install_starship() {
	has starship || { info "starship not found — skipped"; return 0; }
	step "starship prompt"
	render "$REPO/terminal/starship.toml" "${STARSHIP_CONFIG:-$CONFIG/starship.toml}"
}

install_shell_env() {
	step "Shell colors (LS_COLORS, bat, fzf, eza)"
	render "$REPO/terminal/cli/dircolors" "$CONFIG/$NAME_LC/dircolors"
	render "$REPO/terminal/cli/shell.sh" "$CONFIG/$NAME_LC/shell.sh"
	local line="[ -r \"\${XDG_CONFIG_HOME:-\$HOME/.config}/$NAME_LC/shell.sh\" ] && . \"\${XDG_CONFIG_HOME:-\$HOME/.config}/$NAME_LC/shell.sh\""
	local rc
	for rc in "$HOME/.zshrc" "$HOME/.bashrc"; do
		[ -f "$rc" ] && add_block "$rc" "$line"
	done
}

install_vim() {
	has vim || has nvim || { info "vim not found — skipped"; return 0; }
	step "vim colorscheme"
	render "$REPO/terminal/cli/vim/colors.vim" "$HOME/.vim/colors/$NAME_LC.vim"
	render "$REPO/terminal/cli/vim/plugin.vim" "$HOME/.vim/plugin/$NAME_LC.vim"
}

install_neofetch() {
	has neofetch || { info "neofetch not found — skipped"; return 0; }
	step "neofetch logo"
	local dir="$CONFIG/neofetch" cfg="$CONFIG/neofetch/config.conf" bright=$((ACCENT_ANSI + 8))
	render "$REPO/terminal/cli/neofetch/logo.txt" "$dir/$NAME_LC-logo.txt"
	track "$cfg"
	[ "$DRY_RUN" = 1 ] && return 0
	[ -f "$cfg" ] || { mkdir -p "$dir"; neofetch --print_config > "$cfg"; }
	sed -i \
		-e "s|^image_backend=.*|image_backend=\"ascii\"|" \
		-e "s|^image_source=.*|image_source=\"$dir/$NAME_LC-logo.txt\"|" \
		-e "s|^ascii_colors=.*|ascii_colors=($ACCENT_ANSI fg $bright)|" \
		-e "s|^colors=.*|colors=($ACCENT_ANSI fg 8 $ACCENT_ANSI 8 fg)|" \
		"$cfg"
	info "updated $cfg"
}

install_extras() {
	if has btop; then
		step "btop"
		local cfg="$CONFIG/btop/btop.conf"
		track "$cfg"
		if [ "$DRY_RUN" != 1 ]; then
			mkdir -p "$(dirname "$cfg")"; touch "$cfg"
			sed -i -e '/^color_theme *=/d' -e '/^theme_background *=/d' "$cfg"
			grep -v '^#' "$REPO/terminal/cli/btop.conf" >> "$cfg"
		fi
	fi
	if has delta; then
		step "git-delta"
		local inc="$CONFIG/$NAME_LC/delta.gitconfig"
		render "$REPO/terminal/cli/delta.gitconfig" "$inc"
		if ! git config --global --get-all include.path 2>/dev/null | grep -xF "$inc" >/dev/null; then
			run git config --global --add include.path "$inc"
			manifest_add "gitinclude $inc"
		fi
	fi
}

# ---------- gtk ----------
install_gtk() {
	if ! has sassc; then
		warn "sassc is missing, so the GTK themes were skipped. Install it with: sudo apt install sassc"
		return 0
	fi
	step "GTK3 and GTK4 themes"
	if [ "$DRY_RUN" = 1 ]; then info "(dry-run) build themes for accent $ACCENT"
	else "$REPO/scripts/build.sh" --accent "$ACCENT" | sed 's/^/  /'; fi
	local mode Mode g3="$CONFIG/gtk-3.0" g4="$CONFIG/gtk-4.0"
	mode="$(color_mode)"; Mode="Light"; [ "$mode" = dark ] && Mode="Dark"

	# GTK3: theme folders + gtk-theme. Your old gtk-3.0/gtk.css is backed up and replaced
	# by a stub, since its titlebar rules would cover the theme's.
	copy "$REPO/themes/$NAME-Light" "$HOME/.themes/$NAME-Light"
	copy "$REPO/themes/$NAME-Dark" "$HOME/.themes/$NAME-Dark"
	render "$REPO/src/gtk/gtk3-user.css" "$g3/gtk.css"
	set_gsetting org.gnome.desktop.interface gtk-theme "$NAME-$Mode"

	# GTK4/libadwaita: both variants live next to gtk.css; gtk.css is a copy of the active one.
	copy "$REPO/themes/gtk4/$NAME_LC-light.css" "$g4/$NAME_LC-light.css"
	copy "$REPO/themes/gtk4/$NAME_LC-dark.css" "$g4/$NAME_LC-dark.css"
	copy "$REPO/themes/gtk4/$NAME_LC-$mode.css" "$g4/gtk.css"

	# Switch helper (the automatic switcher calls the same script)
	local light dark auto
	# shellcheck source=/dev/null
	. "$REPO/terminal/gnome-terminal/uuids"
	render "$REPO/src/gtk/apply-mode.sh" "$CONFIG/$NAME_LC/apply-mode.sh"
	[ "$DRY_RUN" = 1 ] || sed -i -e "s|@GT_LIGHT@|$light|" -e "s|@GT_DARK@|$dark|" -e "s|@GT_AUTO@|$auto|" \
		-e "s|@DOCK_FOCUS_LIGHT@|$(token_rgb "$REPO/src/accents/_$ACCENT-light.scss" focus)|" \
		-e "s|@DOCK_FOCUS_DARK@|$(token_rgb "$REPO/src/accents/_$ACCENT-dark.scss" focus)|" \
		-e "s|@DOCK_RUN_LIGHT@|$(token_rgb "$REPO/src/_tokens-light.scss" muted)|" \
		-e "s|@DOCK_RUN_DARK@|$(token_rgb "$REPO/src/_tokens-dark.scss" muted)|" \
		"$CONFIG/$NAME_LC/apply-mode.sh"
	run chmod +x "$CONFIG/$NAME_LC/apply-mode.sh"
}

# ---------- shell + dock ----------
AZ_UUID="aztaskbar@aztaskbar.gitlab.com"
install_dock() {
	local dir="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$AZ_UUID/schemas"
	[ -f "$dir/gschemas.compiled" ] || { info "aztaskbar not found — dock colors skipped"; return 0; }
	step "Dock (aztaskbar) indicator colors"
	local mode s="org.gnome.shell.extensions.aztaskbar" tokens accent
	mode="$(color_mode)"
	tokens="$REPO/src/_tokens-$mode.scss"; accent="$REPO/src/accents/_$ACCENT-$mode.scss"
	# Its indicators are drawn in code, not CSS, so they are set here and flipped by apply-mode.sh.
	_set_gsetting_dir "$dir" "$s" indicator-color-use-system-accent-color false
	_set_gsetting_dir "$dir" "$s" indicator-color-focused "$(token_rgb "$accent" focus)"
	_set_gsetting_dir "$dir" "$s" indicator-color-running "$(token_rgb "$tokens" muted)"
	_set_gsetting_dir "$dir" "$s" panel-transparent-in-overview true
}

# ---------- switcher ----------
install_switcher() {
	has systemctl || { warn "no systemd: light/dark switching stays manual (run ~/.config/$NAME_LC/apply-mode.sh)"; return 0; }
	[ -f "$CONFIG/$NAME_LC/apply-mode.sh" ] || [ "$DRY_RUN" = 1 ] ||
		{ warn "install the gtk component first: the switcher runs its apply-mode.sh"; return 0; }
	step "Light/dark switcher (systemd user service)"
	if has htop; then
		local h="$CONFIG/htop/htoprc"
		track "$h"
		if [ "$DRY_RUN" != 1 ]; then
			mkdir -p "$(dirname "$h")"
			[ -f "$h" ] || printf '# Created by %s so its light/dark switcher can set the color scheme.
' "$NAME" > "$h"
			grep -q '^color_scheme=' "$h" || printf 'color_scheme=0\n' >> "$h"
		fi
	fi
	local unit="$NAME_LC-mode.service"
	render "$REPO/src/switcher/watch-mode.sh" "$CONFIG/$NAME_LC/watch-mode.sh"
	run chmod +x "$CONFIG/$NAME_LC/watch-mode.sh"
	render "$REPO/src/switcher/mode.service" "$CONFIG/systemd/user/$unit"
	run systemctl --user daemon-reload
	run systemctl --user enable "$unit" >/dev/null 2>&1
	run systemctl --user restart "$unit"
	manifest_add "systemd $unit"
	info "enabled $unit: it re-applies the theme whenever Light/Dark changes"
}

install_editor_schemes() {
	local data="${XDG_DATA_HOME:-$HOME/.local/share}" mode
	if has gnome-text-editor || [ -d /usr/share/gtksourceview-5 ]; then
		step "Text Editor color schemes"
		for mode in light dark; do
			render "$REPO/apps/gtksourceview/$ACCENT/$mode.xml" "$data/gtksourceview-5/styles/$NAME_LC-$mode.xml"
		done
		# Text Editor picks the dark one itself through the scheme's dark-variant metadata.
		set_gsetting org.gnome.TextEditor style-scheme "$NAME_LC-light"
	fi
	if has gedit; then
		step "gedit color schemes"
		local dir="$data/libgedit-gtksourceview-300/styles"
		for mode in light dark; do
			render "$REPO/apps/gtksourceview/$ACCENT/$mode.xml" "$dir/$NAME_LC-$mode.xml"
			# gedit's GtkSourceView fork rejects <metadata> and would skip the whole file
			[ "$DRY_RUN" = 1 ] || sed -i '/<metadata>/,/<\/metadata>/d' "$dir/$NAME_LC-$mode.xml"
		done
		set_gsetting org.gnome.gedit.preferences.editor scheme "$NAME_LC-$(color_mode)"
	fi
}

render_accent_file

# Remember the choices so a later ./install.sh (menu or -y) starts from them
save_settings() {
	[ "$SAVE_SETTINGS" = 1 ] || return 0
	track "$SETTINGS_FILE"
	[ "$DRY_RUN" = 1 ] && return 0
	mkdir -p "$(dirname "$SETTINGS_FILE")"
	cat > "$SETTINGS_FILE" <<CONF
# $NAME settings, written by install.sh.
# Change them in the menu (./install.sh), or edit this file and run ./install.sh -y
SD_ACCENT=$ACCENT              # $(accent_list)
SD_COMPONENTS=${ONLY:-$(tr ' ' ',' <<<"$COMPONENTS_ALL")}
SD_SKIP=$SKIP                  # parts left alone (see ./install.sh --help)
SD_WITH=$WITH                  # opt-in parts (vscode)
SD_WALLPAPER=$WALLPAPER        # $MENU_WALLPAPERS
SD_UI_FONT_SIZE=${SD_UI_FONT_SIZE:-10}
SD_MONO_FONT_SIZE=${SD_MONO_FONT_SIZE:-11}
SD_BANGLA_FONT="${SD_BANGLA_FONT:-Hind Siliguri}"   # Hind Siliguri is downloaded; any other installed Bangla font works too
SD_BANGLA_SERIF_FONT="${SD_BANGLA_SERIF_FONT:-Noto Serif Bengali}"
SD_KNOWN=$(tr ' ' ',' <<<"$COMPONENTS_ALL")   # components this version knew (newer ones start ticked)
CONF
	info "saved your choices to $SETTINGS_FILE"
}
save_settings

# Removed parts first (unticked in the menu, or --remove)
if [ -n "$REMOVE_IDS" ]; then
	remove_parts "$REMOVE_IDS" || true
fi

install_font() { step "Font: $MONO + Nerd Font symbols"; ensure_font; ensure_symbols_font; }

if want terminal; then
	skip font || part font install_font
	skip ghostty || part ghostty install_ghostty
	skip gnome-terminal || part gnome-terminal install_gnome_terminal
	skip starship || part starship install_starship
	skip shell || part shellrc install_shell_env
	skip vim || part vim install_vim
	skip neofetch || part neofetch install_neofetch
	skip extras || part extras install_extras
fi

if want gtk; then
	skip gtk-theme || part gtk install_gtk
	skip editor || part editor install_editor_schemes
fi

if want shell; then
	skip shell-theme || part gshell install_shell
	skip dock || part dock install_dock
fi

want icons && part icons install_icons
want cursor && part cursor install_cursor
if want apps; then
	for _app in flatpak vscode firefox chrome qt telegram; do
		declare -F "install_$_app" >/dev/null || continue
		# opt-in parts change something you chose yourself (your VS Code theme)
		if [ "$_app" = vscode ] && [[ ",$WITH," != *",vscode,"* ]]; then
			[ -n "$ONLY_IDS" ] || part_installed vscode \
				|| info "vscode — not installed (opt-in: tick it in the menu, or ./install.sh --add vscode)"
			continue
		fi
		skip "$_app" || part "$_app" "install_$_app"
	done
fi
want wallpaper && part wallpaper install_wallpaper
want fonts && part fonts install_fonts
want sound && part sound install_sound
want clock && part clock install_clock
want switcher && part switcher install_switcher

step "Done."
info "Backups and the change log: $STATE_DIR"
info "Open a new terminal and restart open apps to see the changes. Undo with: ./scripts/uninstall.sh"
