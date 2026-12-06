# shellcheck shell=bash
# Interactive install menu: pick the accent, what to change and what to leave alone, and the
# wallpaper. A full-screen menu in plain bash (menu_tui); whiptail when the window is too small,
# and plain questions without either. Sets ACCENT_ARG, ONLY, SKIP, WITH, WALLPAPER and PICKED
# for install.sh.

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
menu_part() { case "$1" in shellrc) echo shell ;; gtk) echo gtk-theme ;; gshell) echo shell-theme ;; *) echo "$1" ;; esac; }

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
		"Pick what to change. Unticked items stay as they are; unticking an installed part removes it.\n(Space toggles, Enter confirms. Everything can be undone with ./uninstall.sh)" \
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
	local rm; rm="$(menu_removals)"
	whiptail --title "$title" --yesno "Install now?\n\nAccent: $ACCENT_ARG\nComponents: ${ONLY//,/, }\nLeft alone: ${MENU_LEFT:-nothing}${rm:+\nRemove: ${rm//,/, }}" \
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
	local rm; rm="$(menu_removals)"
	if [ -n "$rm" ]; then
		warn "These installed parts are not picked and will be removed: ${rm//,/, }"
		read -r -p "Go on? [y/N] " ans
		[[ "$ans" =~ ^[Yy] ]] || die "cancelled"
	fi
}

# Installed parts that the last menu_apply left out (plus the parts that need them), comma list.
menu_removals() {
	local rm
	rm="$(parts_installed | grep -vxF -f <(printf '%s\n' "$PICKED") | paste -sd, -)" || true
	[ -z "$rm" ] || parts_with_dependents "$rm"
	return 0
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
	[ -n "$comps" ] || comps=none   # nothing ticked: install nothing
	ONLY="$comps" SKIP="$skips" WITH="$withs" MENU_LEFT="$left" PICKED="$picked"
	export WALLPAPER
}

run_menu() {
	local size rows=0 cols=0
	size="$(stty size </dev/tty 2>/dev/null)" && read -r rows cols <<<"$size"
	if [ "$rows" -ge 20 ] && [ "$cols" -ge 64 ]; then menu_tui || die "cancelled"
	elif has whiptail; then menu_whiptail || die "cancelled"
	else menu_plain; fi
}

# ---------- full-screen menu ----------
# Section titles over the items, by component.
menu_section() {
	case "$1" in
		terminal) echo "Terminal" ;;
		gtk) echo "Apps and windows" ;;
		shell) echo "Top bar and dock" ;;
		icons|cursor) echo "Icons and cursor" ;;
		apps) echo "Other apps" ;;
		*) echo "Desktop" ;;
	esac
}

# "name r;g;b" for each accent, from the tokens (its brand color).
menu_swatches() {
	python3 -I - "$REPO/src/tokens.json" <<'PY' 2>/dev/null || true
import json, sys
for name, a in json.load(open(sys.argv[1]))["accents"].items():
    h = a["light"]["colors"]["brand"].lstrip("#")
    print(name, ";".join(str(int(h[i:i + 2], 16)) for i in (0, 2, 4)))
PY
}

_TUI_STTY=""
_tui_restore() {
	printf '\e[0m\e[?25h\e[?1049l' >/dev/tty
	if [ -n "$_TUI_STTY" ]; then stty "$_TUI_STTY" </dev/tty 2>/dev/null || true; fi
}

menu_tui() {
	local -a kind=() key=() label=() on=() inst=() accents=() walls=()
	local -A rgb=()
	local a id comp label_ def sec="" n i cur=0 top=0 k rest rows cols size installed tagged=0
	local accent="$current_accent" wall="${SD_WALLPAPER:-tide}" truecolor=0 screen=list
	read -r -a accents <<<"$(accent_list)"
	read -r -a walls <<<"$MENU_WALLPAPERS"
	while read -r a k; do [ -n "$a" ] && rgb[$a]="$k"; done < <(menu_swatches)
	case "${COLORTERM:-}" in truecolor|24bit) truecolor=1 ;; esac
	installed="$(parts_installed)"
	manifest_tagged && [ -n "$installed" ] && tagged=1

	# rows: accent, wallpaper, then section headers and items
	kind+=(accent); key+=(""); label+=("Accent color"); on+=(""); inst+=("")
	kind+=(wall); key+=(""); label+=("Wallpaper"); on+=(""); inst+=("")
	for a in "${MENU_ITEMS[@]}"; do
		IFS='|' read -r id comp label_ def <<<"$a"
		[ "$id" = clock ] && ! declare -F install_clock >/dev/null && continue
		if [ "$(menu_section "$comp")" != "$sec" ]; then
			sec="$(menu_section "$comp")"
			kind+=(head); key+=(""); label+=("$sec"); on+=(""); inst+=("")
		fi
		kind+=(item); key+=("$id"); label+=("$label_"); on+=("$(menu_default "$id" "$comp" "$def")")
		if grep -qxF -- "$id" <<<"$installed"; then inst+=(1); else inst+=(0); fi
	done
	n=${#kind[@]}

	_tui_color() { # accent color escape for the current accent
		local slot
		if [ "$truecolor" = 1 ] && [ -n "${rgb[$accent]:-}" ]; then printf '\e[38;2;%sm' "${rgb[$accent]}"
		else slot="$(awk -v a="$accent" '$1 == a { print $2 }' "$REPO/terminal/accents.tsv")"; printf '\e[3%sm' "${slot:-6}"; fi
	}
	_tui_cycle() { # _tui_cycle <list name> <current> <step>
		local -n arr="$1"; local j
		for j in "${!arr[@]}"; do
			if [ "${arr[$j]}" = "$2" ]; then printf '%s' "${arr[$(( (j + $3 + ${#arr[@]}) % ${#arr[@]} ))]}"; return 0; fi
		done
		printf '%s' "${arr[0]}"
	}
	_tui_picked() { local j; for j in "${!kind[@]}"; do [ "${kind[$j]}" = item ] && [ "${on[$j]}" = on ] && printf '%s\n' "${key[$j]}"; done; return 0; }
	_tui_draw() {
		local A B=$'\e[1m' D=$'\e[2m' R=$'\e[0m' W=$'\e[33m' K=$'\e[K' out="" j row view body mark tag sw
		A="$(_tui_color)"
		size="$(stty size </dev/tty)"; read -r rows cols <<<"$size"
		out+=$'\e[H'"$K"$'\n'
		if [ "$rows" -ge 44 ] && [ "$NAME" = Sandtide ]; then
			# the big name: water (accent) over sand, as in banner()
			for j in 0 1 2 3 4 5; do
				if [ "$j" -lt 3 ]; then out+="  ${A}${B}${BANNER_ROWS[$j]}${R}$K"$'\n'
				else out+="  "$'\e[1;33m'"${BANNER_ROWS[$j]}${R}$K"$'\n'; fi
			done
			out+="  ${A}≈≈≈${R} ${D}installer · a warm paper-and-ink theme for GNOME${R} "$'\e[33m'"≈≈≈${R}$K"$'\n'"$K"$'\n'
			body=$(( rows - 12 ))
		else
			out+="  ${A}${B}≈≈ $NAME ≈≈${R}  ${D}installer${R}$K"$'\n'
			out+="  ${D}a warm paper-and-ink theme for GNOME${R}$K"$'\n'"$K"$'\n'
			body=$(( rows - 7 ))
		fi
		if [ "$screen" = list ]; then
			[ "$cur" -lt "$top" ] && top=$cur
			[ "$cur" -ge $(( top + body )) ] && top=$(( cur - body + 1 ))
			for (( j = top; j < n && j < top + body; j++ )); do
				if [ "$j" = "$cur" ]; then mark="${A}${B}›${R}"; else mark=" "; fi
				case "${kind[$j]}" in
					head)
						printf -v sw '%*s' $(( 44 - ${#label[$j]} )) ''
						row="  ${D}── ${R}${B}${label[$j]}${R} ${D}${sw// /─}${R}" ;;
					accent)
						sw="${A}██${R}"
						row=" $mark ${label[$j]}   ${D}‹${R} $sw ${B}${accent}${R} ${D}›${R}" ;;
					wall) row=" $mark ${label[$j]}      ${D}‹${R} ${B}${wall}${R} ${D}›${R}   ${D}light and dark versions${R}" ;;
					item)
						if [ "${on[$j]}" = on ]; then view="${A}${B}[✔]${R}"; else view="${D}[ ]${R}"; fi
						tag=""
						if [ "$tagged" = 1 ]; then
							if [ "${inst[$j]}" = 1 ] && [ "${on[$j]}" = on ]; then tag="  ${D}installed${R}"
							elif [ "${inst[$j]}" = 1 ]; then tag="  ${W}will be removed${R}"
							elif [ "${on[$j]}" = on ]; then tag="  ${A}new${R}"; fi
						fi
						if [ "$j" = "$cur" ]; then row=" $mark $view ${B}${label[$j]}${R}$tag"
						else row=" $mark $view ${label[$j]}$tag"; fi ;;
				esac
				out+="$row$K"$'\n'
			done
			out+=$'\e[J'
			out+=$'\e['"$(( rows - 1 ))"';1H'"$K"
			out+="  ${D}↑↓ move · space tick · ←→ change · a all · n none · ${R}${B}enter${R}${D} next · q quit${R}$K"
		else
			local inst_l="" left_l="" rm_l=""
			for j in "${!kind[@]}"; do
				[ "${kind[$j]}" = item ] || continue
				if [ "${on[$j]}" = on ]; then inst_l+="${inst_l:+, }${key[$j]}"
				elif [ "${inst[$j]}" = 1 ] && [ "$tagged" = 1 ]; then rm_l+="${rm_l:+, }${key[$j]}"
				else left_l+="${left_l:+, }${key[$j]}"; fi
			done
			if [ -n "$rm_l" ]; then
				rm_l="$(parts_with_dependents "${rm_l//, /,}")"
				inst_l="$(tr ',' '\n' <<<"${inst_l//, /,}" | { grep -vxF -f <(tr ',' '\n' <<<"$rm_l") || true; } | paste -sd, - | sed 's/,/, /g')"
			fi
			out+="  ${B}Ready to install${R}$K"$'\n'"$K"$'\n'
			out+="  Accent      ${A}██ ${B}${accent}${R}$K"$'\n'
			out+="  Wallpaper   ${B}${wall}${R}$K"$'\n'"$K"$'\n'
			out+="$(fold -s -w $(( cols - 16 )) <<<"${inst_l:-nothing}" | sed "1s/^/  Install     /; 2,\$s/^/              /; s/\$/$K/")"$'\n'
			[ -z "$left_l" ] || out+="$(fold -s -w $(( cols - 16 )) <<<"$left_l" | sed "1s/^/  ${D}Leave alone /; 2,\$s/^/              /; s/\$/${R}$K/")"$'\n'
			[ -z "$rm_l" ] || out+="$(fold -s -w $(( cols - 16 )) <<<"${rm_l//,/, }" | sed "1s/^/  ${W}Remove      /; 2,\$s/^/              /; s/\$/${R}$K/")"$'\n'
			out+="$K"$'\n'"  ${D}Everything is backed up first. ./uninstall.sh puts it all back.${R}$K"$'\n'
			out+=$'\e[J'
			out+=$'\e['"$(( rows - 1 ))"';1H'"$K"
			out+="  ${B}enter${R}${D} install · b back · q quit${R}$K"
		fi
		printf '%s' "$out" >/dev/tty
	}

	# start on the first item
	for (( i = 0; i < n; i++ )); do [ "${kind[$i]}" = accent ] && { cur=$i; break; }; done
	_TUI_STTY="$(stty -g </dev/tty 2>/dev/null)" || _TUI_STTY=""
	stty -echo </dev/tty 2>/dev/null || true
	trap '_tui_restore' EXIT
	trap '_tui_restore; exit 130' INT TERM
	printf '\e[?1049h\e[?25l\e[H\e[2J' >/dev/tty
	while true; do
		_tui_draw
		IFS= read -rsn1 k </dev/tty || k=q
		if [ "$k" = $'\e' ]; then
			rest=""; IFS= read -rsn2 -t 0.05 rest </dev/tty || true
			case "$rest" in
				'[A'|'OA') k=up ;; '[B'|'OB') k=down ;; '[C'|'OC') k=right ;; '[D'|'OD') k=left ;;
				'') k=esc ;; *) k=ignore ;;
			esac
		fi
		if [ "$screen" = confirm ]; then
			case "$k" in
				'') break ;;
				b|B|esc|left) screen=list ;;
				q|Q) _tui_restore; trap - EXIT INT TERM; return 1 ;;
			esac
			continue
		fi
		case "$k" in
			up|k)   i=$cur; while [ "$i" -gt 0 ]; do i=$(( i - 1 )); [ "${kind[$i]}" = head ] || { cur=$i; break; }; done ;;
			down|j) i=$cur; while [ "$i" -lt $(( n - 1 )) ]; do i=$(( i + 1 )); [ "${kind[$i]}" = head ] || { cur=$i; break; }; done ;;
			' '|right|left|l|h)
				local st=1; case "$k" in left|h) st=-1 ;; esac
				case "${kind[$cur]}" in
					accent) accent="$(_tui_cycle accents "$accent" "$st")" ;;
					wall) wall="$(_tui_cycle walls "$wall" "$st")" ;;
					item) if [ "$k" = ' ' ]; then [ "${on[$cur]}" = on ] && on[$cur]=off || on[$cur]=on; fi ;;
				esac ;;
			a|A) for (( i = 0; i < n; i++ )); do [ "${kind[$i]}" = item ] && on[$i]=on; done ;;
			n|N) for (( i = 0; i < n; i++ )); do [ "${kind[$i]}" = item ] && on[$i]=off; done ;;
			'') if [ -n "$(_tui_picked)" ]; then screen=confirm; fi ;;
			q|Q|esc) _tui_restore; trap - EXIT INT TERM; return 1 ;;
		esac
	done
	_tui_restore
	trap - EXIT INT TERM
	menu_apply "$accent" "$(_tui_picked)" "$wall"
}
