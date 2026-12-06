# shellcheck shell=bash
# GNOME Shell theme component. Source after lib/common.sh, then call install_shell.
#
# The theme files themselves (gnome-shell/ inside ~/.themes/<Name>-Light and -Dark) are
# copied with the GTK3 theme folders; this only points the User Themes extension at
# the variant for the current mode. apply-mode.sh keeps it in step after that.
#
# Manifest lines written:
#   gsetting org.gnome.shell.extensions.user-theme name <old>          (schema installed globally)
#   gsettingdir <schemadir> org.gnome.shell.extensions.user-theme name <old>
#                                     (schema only inside the extension; uninstall must use
#                                      gsettings --schemadir <schemadir> set ...)

USER_THEME_UUID="user-theme@gnome-shell-extensions.gcampax.github.com"
USER_THEME_SCHEMA="org.gnome.shell.extensions.user-theme"

# Directory holding the extension's compiled schema, or "" if not found.
_user_theme_schemadir() {
	local d
	for d in "${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$USER_THEME_UUID/schemas" \
		"/usr/share/gnome-shell/extensions/$USER_THEME_UUID/schemas"; do
		[ -f "$d/gschemas.compiled" ] && { printf '%s' "$d"; return 0; }
	done
	return 1
}

# set_gsetting for a schema that is only available with --schemadir.
_set_gsetting_dir() {
	local dir="$1" schema="$2" key="$3" value="$4" old
	gsettings --schemadir "$dir" writable "$schema" "$key" >/dev/null 2>&1 \
		|| { info "$schema $key not available — skipped"; return 0; }
	if ! manifest_has_prefix "gsettingdir $dir $schema $key "; then
		old="$(gsettings --schemadir "$dir" get "$schema" "$key")"
		manifest_add "gsettingdir $dir $schema $key $old"
		[ "$DRY_RUN" = 1 ] || info "saved $schema $key = $old"
	fi
	run gsettings --schemadir "$dir" set "$schema" "$key" "$value"
}

install_shell() {
	local mode Mode dir
	if ! has gnome-extensions || ! gnome-extensions info "$USER_THEME_UUID" >/dev/null 2>&1; then
		warn "The User Themes extension is missing, so the Shell theme was skipped."
		info "Ubuntu: sudo apt install gnome-shell-extensions, then log out and back in."
		return 0
	fi
	step "GNOME Shell theme"
	if ! gnome-extensions info "$USER_THEME_UUID" | grep 'Enabled: Yes' >/dev/null; then
		warn "User Themes is installed but turned off. Turn it on with:"
		info "gnome-extensions enable $USER_THEME_UUID"
	fi
	[ -d "$HOME/.themes/$NAME-Light/gnome-shell" ] || [ "$DRY_RUN" = 1 ] \
		|| { warn "$HOME/.themes/$NAME-Light/gnome-shell is missing: install the gtk component first"; return 0; }

	mode="$(color_mode)"; Mode="Light"; [ "$mode" = dark ] && Mode="Dark"
	if gsettings list-schemas 2>/dev/null | grep -x "$USER_THEME_SCHEMA" >/dev/null; then
		set_gsetting "$USER_THEME_SCHEMA" name "$NAME-$Mode"
	elif dir="$(_user_theme_schemadir)"; then
		_set_gsetting_dir "$dir" "$USER_THEME_SCHEMA" name "$NAME-$Mode"
	else
		warn "can't find the User Themes settings schema: Shell theme not selected"
		return 0
	fi
	info "Shell theme: $NAME-$Mode (the change shows up right away)"
	keep_theme_under_blur
}

# Blur my Shell (v70+) restyles the controls in blurred popups with its own !important CSS,
# and on GNOME 46 that falls back to GNOME blue (toggles, focus rings). Its "preserve shell
# theme" switch keeps the blur but leaves the controls to our theme.
BMS_UUID="blur-my-shell@aunetx"
keep_theme_under_blur() {
	local d dir="" schema="org.gnome.shell.extensions.blur-my-shell.popup"
	for d in "${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$BMS_UUID/schemas" \
		"/usr/share/gnome-shell/extensions/$BMS_UUID/schemas"; do
		[ -f "$d/gschemas.compiled" ] && { dir="$d"; break; }
	done
	[ -n "$dir" ] || return 0
	gsettings --schemadir "$dir" writable "$schema" preserve-shell-theme >/dev/null 2>&1 || return 0
	_set_gsetting_dir "$dir" "$schema" preserve-shell-theme true
	info "Blur my Shell: popups keep the blur, controls use the $NAME colors"
}
