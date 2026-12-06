#!/bin/sh
# Apply the @NAME@ light or dark variant for GNOME's current Light/Dark setting:
#   GTK3 theme, GTK4/libadwaita gtk.css, gedit color scheme.
# Text Editor pairs light/dark schemes on its own. Open libadwaita apps need a restart.
# Installed by install.sh; the auto-switcher runs it when the setting changes.
# Each part is touched only while it is still set to @NAME@, so your own choices win.

scheme="$(gsettings get org.gnome.desktop.interface color-scheme)"
case "$scheme" in
	*dark*) mode=dark Mode=Dark ;;
	*) mode=light Mode=Light ;;
esac
cfg="${XDG_CONFIG_HOME:-$HOME/.config}"
data="${XDG_DATA_HOME:-$HOME/.local/share}"

# GTK3
case "$(gsettings get org.gnome.desktop.interface gtk-theme)" in
	"'@NAME@-"*) [ -d "$HOME/.themes/@NAME@-$Mode" ] &&
		gsettings set org.gnome.desktop.interface gtk-theme "@NAME@-$Mode" ;;
esac

# GTK4 / libadwaita: 4.14 can't switch inside one gtk.css, so swap the file
css="$cfg/gtk-4.0/gtk.css"
src="$cfg/gtk-4.0/@NAME_LC@-$mode.css"
if [ -f "$src" ] && head -n 1 "$css" 2>/dev/null | grep -q '^/\* @NAME@ gtk4 '; then
	cp "$src" "$css.tmp" && mv "$css.tmp" "$css"
fi

# gedit has no light/dark pairing
if gsettings list-schemas 2>/dev/null | grep -qx org.gnome.gedit.preferences.editor; then
	case "$(gsettings get org.gnome.gedit.preferences.editor scheme)" in
		"'@NAME_LC@-"*) [ -f "$data/libgedit-gtksourceview-300/styles/@NAME_LC@-$mode.xml" ] &&
			gsettings set org.gnome.gedit.preferences.editor scheme "@NAME_LC@-$mode" ;;
	esac
fi
exit 0
