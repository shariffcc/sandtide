# shellcheck shell=bash
# Flatpak apps: one user-wide override so sandboxed GTK3 and GTK4/libadwaita apps can read the theme.
# Sourced by install.sh.
#
# The override mounts ~/.config/gtk-3.0, ~/.config/gtk-4.0 and ~/.themes read-only into every app;
# Flatpak also mounts each config folder over the app's own ~/.var/app/<id>/config/gtk-*, which is
# where GTK looks. The folders (not single files) are shared, so the light/dark swap of gtk.css
# reaches the apps too. Icons and cursors need nothing: Flatpak already shows ~/.local/share/icons
# to every app as /run/host/user-share/icons.

install_flatpak() {
	has flatpak || return 0
	step "Flatpak apps: share the GTK theme with sandboxed apps"
	local f="${XDG_DATA_HOME:-$HOME/.local/share}/flatpak/overrides/global"
	# The whole override file is backed up (or logged as new): flatpak can't remove single entries.
	track "$f"
	run flatpak override --user \
		--filesystem=xdg-config/gtk-3.0:ro --filesystem=xdg-config/gtk-4.0:ro --filesystem=~/.themes:ro
	[ "$DRY_RUN" = 1 ] || info "user override: gtk-3.0, gtk-4.0 and ~/.themes shared read-only (see: flatpak override --user --show)"
	info "Restart open Flatpak apps to pick it up. Electron apps (Discord, WhatsApp) only follow Light/Dark."
}
