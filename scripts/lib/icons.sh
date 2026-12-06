# shellcheck shell=bash
# Icon theme component. Sourced by install.sh after lib/common.sh; defines install_icons.
# Needs: $REPO $NAME $ACCENT $DRY_RUN and the common.sh helpers.

install_icons() {
	if ! has node; then
		warn "node is missing, so the icon theme was skipped (it is rendered from src/tokens.json)"
		return 0
	fi
	step "Icons (folders, places, apps, file types)"
	local mode Mode dest="${XDG_DATA_HOME:-$HOME/.local/share}/icons"
	if [ "$DRY_RUN" = 1 ]; then info "(dry-run) render icons for accent $ACCENT"
	else node "$REPO/icons/src/render.mjs" --accent "$ACCENT" | sed 's/^/    /'; fi
	for Mode in Light Dark; do
		copy "$REPO/icons/$NAME-$Mode" "$dest/$NAME-$Mode"
		if has gtk-update-icon-cache; then
			run gtk-update-icon-cache -f -t -q "$dest/$NAME-$Mode"
		fi
	done
	mode="$(color_mode)"; Mode="Light"; [ "$mode" = dark ] && Mode="Dark"
	set_gsetting org.gnome.desktop.interface icon-theme "$NAME-$Mode"
	fix_absolute_icons "$dest/$NAME-Light"
}

# Apps whose .desktop file gives Icon= as an image path can't be themed. When we ship an
# icon for them (matched by the image's file name or the .desktop id), point Icon= at it:
# user .desktop files are backed up and edited, system ones get a user-level copy.
fix_absolute_icons() {
	local theme="$1" d f id icon cand found user="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
	[ -d "$theme/scalable/apps" ] || return 0
	for d in /usr/share/applications "$user" /var/lib/flatpak/exports/share/applications \
		"${XDG_DATA_HOME:-$HOME/.local/share}/flatpak/exports/share/applications"; do
		[ -d "$d" ] || continue
		for f in "$d"/*.desktop; do
			[ -f "$f" ] || continue
			icon="$(sed -n 's/^Icon=//p' "$f" | head -n 1)"
			case "$icon" in /*) ;; *) continue ;; esac
			id="$(basename "$f" .desktop)"
			found=""
			for cand in "$(basename "${icon%.*}")" "$id"; do
				cand="$(printf '%s' "$cand" | tr '[:upper:]' '[:lower:]')"
				[ -f "$theme/scalable/apps/$cand.svg" ] && { found="$cand"; break; }
			done
			[ -n "$found" ] || continue
			if [ "$d" = "$user" ]; then
				track "$f"
				[ "$DRY_RUN" = 1 ] || sed -i "s|^Icon=/.*|Icon=$found|" "$f"
			else
				[ -e "$user/$id.desktop" ] && continue # you already override it
				track "$user/$id.desktop"
				[ "$DRY_RUN" = 1 ] || { mkdir -p "$user"; sed "s|^Icon=/.*|Icon=$found|" "$f" > "$user/$id.desktop"; }
			fi
			info "$id: Icon= now uses the theme icon '$found'"
		done
	done
}

# Cursor theme (light + dark), rendered from the tokens by cursor/src/build.py.
install_cursor() {
	if ! python3 -c 'import gi; gi.require_version("GdkPixbuf", "2.0")' 2>/dev/null; then
		warn "python3-gi is missing, so the cursor theme was skipped"
		return 0
	fi
	step "Cursor"
	local mode Mode dest="${XDG_DATA_HOME:-$HOME/.local/share}/icons"
	if [ "$DRY_RUN" = 1 ]; then info "(dry-run) render cursors for accent $ACCENT"
	else python3 -I "$REPO/cursor/src/build.py" --accent "$ACCENT" | sed 's/^/    /'; fi
	for Mode in Light Dark; do
		copy "$REPO/themes/cursors/$NAME-Cursor-$Mode" "$dest/$NAME-Cursor-$Mode"
		# GNOME Shell loads cursors through libXcursor, which searches ~/.icons but not
		# ~/.local/share/icons (Flatpak apps see only the latter), so link it there too.
		track "$HOME/.icons/$NAME-Cursor-$Mode"
		run mkdir -p "$HOME/.icons"
		run rm -rf -- "$HOME/.icons/$NAME-Cursor-$Mode"
		run ln -s "$dest/$NAME-Cursor-$Mode" "$HOME/.icons/$NAME-Cursor-$Mode"
	done
	mode="$(color_mode)"; Mode="Light"; [ "$mode" = dark ] && Mode="Dark"
	set_gsetting org.gnome.desktop.interface cursor-theme "$NAME-Cursor-$Mode"
}
