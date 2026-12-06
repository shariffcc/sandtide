# shellcheck shell=bash
# Google Chrome (and other Chromium browsers): two unpacked themes, Light and Dark, copied to
# ~/.local/share/<name>/chrome/. Chrome's own files are never touched: loading a theme is a
# manual step in chrome://extensions. Sourced by install.sh after common.sh.
# Build output: themes/chrome/ (scripts/gen-browsers.mjs).

install_chrome() {
	local b found="" dest="${XDG_DATA_HOME:-$HOME/.local/share}/$NAME_LC/chrome"
	for b in google-chrome google-chrome-stable chromium chromium-browser brave-browser; do
		has "$b" && { found=1; break; }
	done
	[ -n "$found" ] || [ -d "$CONFIG/google-chrome" ] || return 0
	step "Chrome themes"
	if [ "$DRY_RUN" = 1 ]; then
		info "(dry-run) node scripts/gen-browsers.mjs --accent $ACCENT"
	elif ! has node; then
		warn "node is missing, so the Chrome themes were skipped. Install it with: sudo apt install nodejs"
		return 0
	elif ! node "$REPO/scripts/gen-browsers.mjs" --accent "$ACCENT" >/dev/null; then
		warn "scripts/gen-browsers.mjs failed, so the Chrome themes were skipped"
		return 0
	fi
	# One tracked folder: uninstall deletes it (and a theme loaded from it goes away too).
	copy "$REPO/themes/chrome" "$dest"
	info "To use one (Chrome themes don't follow Light/Dark, so pick one):"
	info "  1. open chrome://extensions and turn on Developer mode (top right)"
	info "  2. Load unpacked > choose $dest/$NAME-Light (or $NAME-Dark)"
	info "  To go back: chrome://settings/appearance > Theme > Reset to default, or pick GTK."
	info "  (When Chrome runs on GTK4, its GTK mode doesn't load the $NAME GTK theme, so the"
	info "  colors there are GTK's defaults.)"
}
