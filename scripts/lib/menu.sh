# shellcheck shell=bash
# Interactive install menu: pick the accent, what to change and what to leave alone, and the
# wallpaper. Uses whiptail (preinstalled on Ubuntu), falls back to plain questions.
# Sets ACCENT_ARG, ONLY, SKIP, WITH, WALLPAPER for install.sh.

# id | component | label | on/off
# A component is installed when any of its items is picked; unpicked items become --skip
# parts. Opt-in items (off by default) go to --with.
MENU_ITEMS=(
	"font|terminal|JetBrains Mono + Nerd Font symbols|on"
	"ghostty|terminal|Ghostty terminal colors|on"
	"gnome-terminal|terminal|GNOME Terminal profile (follows light/dark)|on"
	"starship|terminal|starship prompt (chips)|on"
	"shellrc|terminal|Shell colors: LS_COLORS, bat, fzf, eza|on"
	"vim|terminal|vim color scheme|on"
	"neofetch|terminal|neofetch logo|on"
	"extras|terminal|btop and git-delta colors|on"
	"gtk|gtk|GTK3 + GTK4/libadwaita theme|on"
	"editor|gtk|Text Editor and gedit color schemes|on"
	"gshell|shell|GNOME Shell theme (needs User Themes)|on"
	"dock|shell|Dock (aztaskbar) indicator colors|on"
	"icons|icons|Icon theme (folders, apps, file types)|on"
	"cursor|cursor|Cursor theme|on"
	"flatpak|apps|Flatpak apps use the GTK theme|on"
	"firefox|apps|Firefox (userChrome.css)|on"
	"chrome|apps|Chrome themes (you load them by hand)|on"
	"qt|apps|KDE/Qt colors + Kvantum theme|on"
	"telegram|apps|Telegram themes (you apply them by hand)|on"
	"vscode|apps|VS Code theme (replaces your current one)|off"
	"wallpaper|wallpaper|Wallpaper (light + dark pair)|on"
	"fonts|fonts|JetBrains Mono as the interface font, Hind Siliguri for Bangla|on"
	"sound|sound|Sound theme (soft wood and paper sounds)|on"
	"clock|clock|Desktop clock on the wallpaper (Shell extension)|on"
	"switcher|switcher|Automatic light/dark switching|on"
)
# menu id -> install.sh --skip part name (where they differ)
menu_part() { case "$1" in shellrc) echo shell ;; gshell) echo "" ;; *) echo "$1" ;; esac; }

MENU_WALLPAPERS="tide stack galaxy"

# Default tick for an item: the saved choice from the last run if there is one, else the item's default.
menu_default() {
	local id="$1" comp="$2" def="$3" part
	[ -n "${SD_COMPONENTS:-}" ] || { echo "$def"; return; }
	part="$(menu_part "$id")"
	[[ ",$SD_COMPONENTS," == *",$comp,"* ]] || { echo off; return; }
	if [ "$def" = off ]; then [[ ",${SD_WITH:-}," == *",$part,"* ]] && echo on || echo off; return; fi
	[ -n "$part" ] && [[ ",${SD_SKIP:-}," == *",$part,"* ]] && echo off || echo on
}

menu_whiptail() {
	local title="$NAME installer" picked accent design args=() a id comp label def
	export NEWT_COLORS='root=white,black window=white,black border=cyan,black title=cyan,black
		textbox=white,black button=black,cyan actbutton=black,white compactbutton=white,black
		checkbox=white,black actcheckbox=black,cyan listbox=white,black actlistbox=black,cyan
		sellistbox=black,cyan actsellistbox=black,white entry=white,black'
	# accent
	args=()
	for a in $(accent_list); do
		args+=("$a" "" "$([ "$a" = "$current_accent" ] && echo on || echo off)")
	done
	accent="$(whiptail --title "$title" --radiolist "Accent color (focus rings, selection, buttons, folders):" \
		18 60 8 "${args[@]}" 3>&1 1>&2 2>&3)" || return 1
	# what to change
	args=()
	for a in "${MENU_ITEMS[@]}"; do
		IFS='|' read -r id comp label def <<<"$a"
		[ "$id" = clock ] && ! declare -F install_clock >/dev/null && continue
		args+=("$id" "$label" "$(menu_default "$id" "$comp" "$def")")
	done
	picked="$(whiptail --title "$title" --separate-output --checklist \
		"Pick what to change. Unticked items are left as they are.\n(Space toggles, Enter confirms. Everything can be undone with ./uninstall.sh)" \
		28 76 20 "${args[@]}" 3>&1 1>&2 2>&3)" || return 1
	# wallpaper design
	design="${SD_WALLPAPER:-tide}"
	if grep -qx wallpaper <<<"$picked"; then
		args=()
		for a in $MENU_WALLPAPERS; do args+=("$a" "" "$([ "$a" = "$design" ] && echo on || echo off)"); done
		design="$(whiptail --title "$title" --radiolist \
			"Wallpaper design (each has a light and a dark version; all of them show up in Settings > Appearance):" \
			18 64 8 "${args[@]}" 3>&1 1>&2 2>&3)" || return 1
	fi
	menu_apply "$accent" "$picked" "$design"
	whiptail --title "$title" --yesno "Install now?\n\nAccent: $ACCENT_ARG\nComponents: ${ONLY//,/, }\nLeft alone: ${MENU_LEFT:-nothing}" \
		16 70 || return 1
}

menu_plain() {
	local a id comp label def ans picked="" accent design="tide"
	say "${c_b}$NAME installer${c_0}"
	read -r -p "Accent ($(accent_list)) [$current_accent]: " accent
	read -r -p "Install everything that's on by default? [Y/n] " ans
	for a in "${MENU_ITEMS[@]}"; do
		IFS='|' read -r id comp label def <<<"$a"
		[ "$id" = clock ] && ! declare -F install_clock >/dev/null && continue
		def="$(menu_default "$id" "$comp" "$def")"
		if [[ "$ans" =~ ^[Nn] ]]; then
			local q="[Y/n]"; [ "$def" = off ] && q="[y/N]"
			read -r -p "  $label? $q " yn
			if [ -z "$yn" ]; then [ "$def" = on ] && picked+="$id"$'\n'
			elif [[ "$yn" =~ ^[Yy] ]]; then picked+="$id"$'\n'; fi
		elif [ "$def" = on ]; then picked+="$id"$'\n'; fi
	done
	if grep -qx wallpaper <<<"$picked"; then
		read -r -p "Wallpaper ($MENU_WALLPAPERS) [${SD_WALLPAPER:-tide}]: " design
	fi
	menu_apply "${accent:-$current_accent}" "$picked" "${design:-${SD_WALLPAPER:-tide}}"
}

# menu_apply <accent> <picked ids, one per line> <wallpaper design>
menu_apply() {
	local picked="$2" a id comp label def part comps="" skips="" withs="" left=""
	ACCENT_ARG="$1"
	WALLPAPER="$3"
	for a in "${MENU_ITEMS[@]}"; do
		IFS='|' read -r id comp label def <<<"$a"
		part="$(menu_part "$id")"
		if grep -qx "$id" <<<"$picked"; then
			[[ ",$comps," == *",$comp,"* ]] || comps+="${comps:+,}$comp"
			[ "$def" = off ] && withs+="${withs:+,}$part"
		else
			[ -n "$part" ] && [ "$part" != "$comp" ] && skips+="${skips:+,}$part"
			left+="${left:+, }$id"
		fi
	done
	[ -n "$comps" ] || die "nothing picked"
	ONLY="$comps" SKIP="$skips" WITH="$withs" MENU_LEFT="$left"
	export WALLPAPER
}

run_menu() {
	if has whiptail; then menu_whiptail || die "cancelled"
	else menu_plain; fi
}
