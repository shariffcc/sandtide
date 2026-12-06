# shellcheck shell=bash
# Desktop components: wallpaper pair, fonts and the sound theme. Sourced by install.sh after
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

# JetBrains Mono for the interface, documents, monospace and window titles.
install_fonts() {
	step "Fonts: $MONO everywhere"
	ensure_font
	local ui="${SD_UI_FONT_SIZE:-10}" mono="${SD_MONO_FONT_SIZE:-11}"
	set_gsetting org.gnome.desktop.interface font-name "$MONO $ui"
	set_gsetting org.gnome.desktop.interface document-font-name "$MONO $ui"
	set_gsetting org.gnome.desktop.interface monospace-font-name "$MONO $mono"
	set_gsetting org.gnome.desktop.wm.preferences titlebar-font "$MONO Bold $ui"
	install_bangla_font
}

# Bangla text: a fontconfig rule so Bengali script uses a proper Bangla font after JetBrains Mono
# (UI, terminal, apps, web) instead of whatever fallback comes first (FreeSerif for monospace).
# The default, Hind Siliguri (OFL-1.1), is downloaded for your user if it isn't installed.
# SD_BANGLA_FONT picks any other installed Bangla font. Serif text keeps Noto Serif Bengali
# (fonts-noto-core, preinstalled on Ubuntu) because Hind Siliguri has no serif.
BANGLA_DEFAULT="Hind Siliguri"

# Download Hind Siliguri from the Google Fonts repository into ~/.local/share/fonts.
ensure_hind_siliguri() {
	local base="https://github.com/google/fonts/raw/main/ofl/hindsiliguri" dest="$HOME/.local/share/fonts/HindSiliguri" w tmp
	has curl || { warn "curl is missing: install $BANGLA_DEFAULT by hand"; return 1; }
	info "downloading $BANGLA_DEFAULT (OFL-1.1)"
	[ "$DRY_RUN" = 1 ] && { track "$dest"; return 0; }
	# all weights into a temp dir first: a half-finished download must not look installed
	tmp="$(mktemp -d)"
	for w in Light Regular Medium SemiBold Bold; do
		curl -fsSL --retry 2 --max-time 60 -o "$tmp/HindSiliguri-$w.ttf" "$base/HindSiliguri-$w.ttf" \
			|| { warn "download failed: HindSiliguri-$w.ttf"; rm -rf -- "$tmp"; return 1; }
	done
	curl -fsSL --retry 2 --max-time 60 -o "$tmp/OFL.txt" "$base/OFL.txt" || true
	track "$dest"
	mkdir -p "$dest"
	mv "$tmp"/* "$dest/"
	rm -rf -- "$tmp"
	fc-cache -f "$dest" >/dev/null 2>&1 || true
}

install_bangla_font() {
	local sans="${SD_BANGLA_FONT:-$BANGLA_DEFAULT}" serif="${SD_BANGLA_SERIF_FONT:-Noto Serif Bengali}"
	local dest="$CONFIG/fontconfig/conf.d/64-$NAME_LC-bangla.conf"
	local fams; fams="$(fc-list : family | tr "," "\n")" # read fully first (grep -q + pipefail = SIGPIPE)
	if ! grep -qxF "$sans" <<<"$fams"; then
		if [ "$sans" = "$BANGLA_DEFAULT" ] && ensure_hind_siliguri; then :
		else
			warn "Bangla font '$sans' isn't installed (install it, or set SD_BANGLA_FONT to one that is)"
			return 0
		fi
	fi
	grep -qxF "$serif" <<<"$fams" || serif="$sans"
	# the Latin sans-serif font, so the sans-serif rule can keep it first (see bangla.conf)
	# (asked without our own rule, which would otherwise hand back its earlier answer)
	local latin empty; empty="$(mktemp -d)"
	latin="$(XDG_CONFIG_HOME="$empty" fc-match 'sans-serif:lang=en' family 2>/dev/null | cut -d, -f1)"
	rmdir -- "$empty"
	[ -n "$latin" ] && [ "$latin" != "$sans" ] || latin="Noto Sans"
	track "$dest"
	run mkdir -p "$(dirname "$dest")"
	if [ "$DRY_RUN" != 1 ]; then
		sed -e "s|@NAME@|$NAME|g" -e "s|@MONO@|$MONO|g" -e "s|@BANGLA_SERIF@|$serif|g" -e "s|@LATIN_SANS@|$latin|g" -e "s|@BANGLA@|$sans|g" \
			"$REPO/terminal/fontconfig/bangla.conf" > "$dest"
		fc-cache -f >/dev/null 2>&1 || true
	fi
	info "Bangla: $sans (serif: $serif) after $MONO, in $dest"
}

# Sound theme: soft tones synthesized by sounds/src/render.py (no samples) for the events GNOME 46
# plays (notifications, volume, screenshot, devices, charger, battery, bell, emptying the trash).
# Every other event falls back to Yaru / freedesktop.
install_sound() {
	step "Sound theme"
	local data="${XDG_DATA_HOME:-$HOME/.local/share}" build="$REPO/themes/sounds"
	local dest="$data/sounds/$NAME_LC"
	if [ "$DRY_RUN" = 1 ]; then info "(dry-run) render the sounds"
	else python3 -I "$REPO/sounds/src/render.py" --out "$build" | sed 's/^/    /'; fi
	track "$dest"
	run rm -rf -- "$dest"
	run mkdir -p "$data/sounds"
	[ "$DRY_RUN" = 1 ] || cp -r "$build/$NAME_LC" "$dest"
	info "wrote $dest"
	set_gsetting org.gnome.desktop.sound theme-name "$NAME_LC"
	info "Volume: Settings > Sound > Volume Levels > System Sounds (picking an Alert Sound there replaces this theme)"
}
