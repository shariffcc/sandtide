# shellcheck shell=bash
# Icon theme component. Sourced by install.sh after lib/common.sh; defines install_icons.
# Needs: $REPO $NAME $ACCENT $DRY_RUN and the common.sh helpers.

install_icons() {
	if ! has node; then
		warn "node is missing, so the icon theme was skipped (it is rendered from src/tokens.json)"
		return 0
	fi
	step "Icons (folders and places)"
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
}
