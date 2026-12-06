# shellcheck shell=bash
# Telegram Desktop: light and dark .tdesktop-theme files. Sourced by install.sh.
# Telegram (Flatpak) can't see our data folder, and themes can only be applied from inside the app,
# so this builds the files and tells you how to apply them.

install_telegram() {
	local found=""
	{ has flatpak && flatpak info org.telegram.desktop >/dev/null 2>&1; } && found=flatpak
	{ has telegram-desktop || has Telegram; } && found="${found:-native}"
	[ -n "$found" ] || { info "Telegram Desktop not found — skipped"; return 0; }
	if ! has node; then
		warn "node is missing, so the Telegram themes were skipped (they are rendered from src/tokens.json)"
		return 0
	fi
	step "Telegram Desktop themes"
	if [ "$DRY_RUN" = 1 ]; then info "(dry-run) node scripts/gen-telegram.mjs --accent $ACCENT"
	else node "$REPO/scripts/gen-telegram.mjs" --accent "$ACCENT" | sed -n '1,2s/^/    /p'; fi

	local dir="${XDG_DATA_HOME:-$HOME/.local/share}/$NAME_LC/telegram" m
	track "$dir" # our own folder: removed (with its parent, if empty) on uninstall
	for m in Light Dark; do
		copy "$REPO/themes/telegram/$NAME-$m.tdesktop-theme" "$dir/$NAME-$m.tdesktop-theme"
	done
	info "Apply in Telegram: Settings > Chat Settings > Chat background > Choose from file, then open"
	info "  $dir/$NAME-Light.tdesktop-theme (Ctrl+L in the file dialog lets you type the path)."
	info "  Or send the file to your Saved Messages and click it there."
	info "Light/dark: Telegram keeps one theme for day and one for night mode. Apply Light with night"
	info "  mode off, turn night mode on (main menu), then apply Dark."
}
