# shellcheck shell=bash
# Desktop components (Phase 7): wallpaper pair and fonts. Sourced by install.sh after
# lib/common.sh. Needs: $REPO $NAME $NAME_LC $ACCENT $MONO $DRY_RUN and the common.sh helpers.

# Light + dark wallpaper pairs rendered from the tokens. GNOME switches between
# picture-uri and picture-uri-dark by itself, so the switcher isn't involved.
install_wallpaper() {
	if ! python3 -c 'import gi; gi.require_version("GdkPixbuf", "2.0")' 2>/dev/null; then
		warn "python3-gi is missing, so the wallpapers were skipped"
		return 0
	fi
	step "Wallpaper (light + dark pair)"
	local data="${XDG_DATA_HOME:-$HOME/.local/share}" build="$REPO/themes/wallpapers"
	local dest="$data/backgrounds/$NAME_LC" xml="$data/gnome-background-properties/$NAME_LC.xml"
	local design="${WALLPAPER:-tide}"
	if [ "$DRY_RUN" = 1 ]; then info "(dry-run) render wallpapers for accent $ACCENT"
	else python3 -I "$REPO/wallpapers/src/render.py" --accent "$ACCENT" | sed 's/^/    /'; fi
	if [ "$DRY_RUN" != 1 ] && [ ! -f "$build/$NAME_LC-$design-light.png" ]; then
		warn "no wallpaper design '$design' (see wallpapers/src/render.py)"; return 0
	fi
	track "$dest"
	run rm -rf -- "$dest"
	run mkdir -p "$dest"
	[ "$DRY_RUN" = 1 ] || cp "$build"/*.png "$dest/"
	info "wrote $dest"
	# Lists the pairs in Settings > Appearance
	track "$xml"
	run mkdir -p "$(dirname "$xml")"
	[ "$DRY_RUN" = 1 ] || sed "s|@DIR@|$dest|g" "$build/$NAME_LC.xml.in" > "$xml"
	info "wrote $xml"
	set_gsetting org.gnome.desktop.background picture-uri "file://$dest/$NAME_LC-$design-light.png"
	set_gsetting org.gnome.desktop.background picture-uri-dark "file://$dest/$NAME_LC-$design-dark.png"
	set_gsetting org.gnome.desktop.background picture-options "zoom"
	info "Other designs: Settings > Appearance > Background"
}

# JetBrains Mono for the interface, documents, monospace and window titles (preview pick).
install_fonts() {
	step "Fonts: $MONO everywhere"
	ensure_font
	local ui="${SD_UI_FONT_SIZE:-10}" mono="${SD_MONO_FONT_SIZE:-11}"
	set_gsetting org.gnome.desktop.interface font-name "$MONO $ui"
	set_gsetting org.gnome.desktop.interface document-font-name "$MONO $ui"
	set_gsetting org.gnome.desktop.interface monospace-font-name "$MONO $mono"
	set_gsetting org.gnome.desktop.wm.preferences titlebar-font "$MONO Bold $ui"
}
