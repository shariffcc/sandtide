# shellcheck shell=bash
# Desktop clock: a small GNOME Shell extension (extensions/desktop-clock) that draws the time
# and date on the wallpaper. Sourced by install.sh after lib/common.sh.
#
# Manifest lines written:
#   created|backup <ext dir>      the extension folder (copy helper)
#   extension <uuid>              uuid appended to org.gnome.shell enabled-extensions;
#                                 uninstall removes just that uuid from the list

CLOCK_UUID="desktop-clock@sandtide"

# Print a gsettings string list with $2 added (or removed with $3 = remove). Input: $1.
_ext_list_edit() {
	local cur="$1" uuid="$2" op="${3:-add}" q
	q="'$uuid'"
	if [ "$op" = remove ]; then
		cur="${cur//"$q, "/}"; cur="${cur//", $q"/}"; cur="${cur//"$q"/}"
		[ "$cur" = "[]" ] && cur="@as []"
		printf '%s' "$cur"; return 0
	fi
	case "$cur" in
		*"$q"*) printf '%s' "$cur" ;;
		"@as []"|"[]"|"") printf '[%s]' "$q" ;;
		*) printf '%s, %s]' "${cur%]}" "$q" ;;
	esac
}

install_clock() {
	step "Desktop clock (GNOME Shell extension $CLOCK_UUID)"
	has node || { warn "node is missing, so the desktop clock was skipped"; return 0; }
	has glib-compile-schemas || { warn "glib-compile-schemas is missing (libglib2.0-bin), so the desktop clock was skipped"; return 0; }
	has gsettings || { warn "gsettings is missing, so the desktop clock was skipped"; return 0; }
	local ver
	ver="$(gnome-shell --version 2>/dev/null | sed -nE 's/.* ([0-9]+)\..*/\1/p')"
	case "$ver" in 46|47) ;; *) warn "GNOME Shell ${ver:-not found}: the clock is built for 46/47 and may not load" ;; esac

	local src="$REPO/extensions/desktop-clock"
	local dest="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$CLOCK_UUID"
	if [ "$DRY_RUN" = 1 ]; then info "(dry-run) generate $src/stylesheet.css"
	else node "$REPO/scripts/gen-clock.mjs" | head -n 1 | sed 's/^/    /'; fi
	copy "$src" "$dest"
	run glib-compile-schemas "$dest/schemas"

	# A newly copied extension isn't loaded until the next login on Wayland, so enable it by
	# adding it to the list the shell reads at startup (gnome-extensions enable needs it loaded).
	manifest_add "extension $CLOCK_UUID"
	local cur new
	cur="$(gsettings get org.gnome.shell enabled-extensions)"
	new="$(_ext_list_edit "$cur" "$CLOCK_UUID")"
	if [ "$new" != "$cur" ]; then run gsettings set org.gnome.shell enabled-extensions "$new"; info "enabled $CLOCK_UUID"
	else info "$CLOCK_UUID already enabled"; fi
	cur="$(gsettings get org.gnome.shell disabled-extensions)"
	case "$cur" in *"'$CLOCK_UUID'"*)
		run gsettings set org.gnome.shell disabled-extensions "$(_ext_list_edit "$cur" "$CLOCK_UUID" remove)"
		info "removed $CLOCK_UUID from disabled-extensions" ;;
	esac
	info "Settings: gnome-extensions prefs $CLOCK_UUID (card, position, size, date, year, seconds)"
	say "    ${c_b}Log out and back in to see the clock.${c_0}"
}
