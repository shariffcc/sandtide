#!/bin/sh
# Apply the @NAME@ light or dark variant for GNOME's current Light/Dark setting:
#   GTK3 theme, GTK4/libadwaita gtk.css, icons, Shell theme, dock colors, GNOME Terminal
#   profile, htop, gedit color scheme.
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

# Icon theme
case "$(gsettings get org.gnome.desktop.interface icon-theme)" in
	"'@NAME@-"*) [ -d "$data/icons/@NAME@-$Mode" ] &&
		gsettings set org.gnome.desktop.interface icon-theme "@NAME@-$Mode" ;;
esac

# GNOME Shell theme (User Themes extension)
if gsettings list-schemas 2>/dev/null | grep -qx org.gnome.shell.extensions.user-theme; then
	case "$(gsettings get org.gnome.shell.extensions.user-theme name)" in
		"'@NAME@-"*) [ -d "$HOME/.themes/@NAME@-$Mode/gnome-shell" ] &&
			gsettings set org.gnome.shell.extensions.user-theme name "@NAME@-$Mode" ;;
	esac
fi

# aztaskbar indicators (drawn in code, so not covered by the Shell CSS)
az="$data/gnome-shell/extensions/aztaskbar@aztaskbar.gitlab.com/schemas"
if [ -f "$az/gschemas.compiled" ]; then
	azs="org.gnome.shell.extensions.aztaskbar"
	case "$(gsettings --schemadir "$az" get "$azs" indicator-color-focused 2>/dev/null)" in
		"'@DOCK_FOCUS_LIGHT@'"|"'@DOCK_FOCUS_DARK@'")
			if [ "$mode" = dark ]; then f="@DOCK_FOCUS_DARK@" r="@DOCK_RUN_DARK@"
			else f="@DOCK_FOCUS_LIGHT@" r="@DOCK_RUN_LIGHT@"; fi
			gsettings --schemadir "$az" set "$azs" indicator-color-focused "$f"
			gsettings --schemadir "$az" set "$azs" indicator-color-running "$r" ;;
	esac
fi

# GNOME Terminal default profile (only while it is one of ours)
gt_light="@GT_LIGHT@" gt_dark="@GT_DARK@"
if gsettings list-schemas 2>/dev/null | grep -qx org.gnome.Terminal.ProfilesList; then
	case "$(gsettings get org.gnome.Terminal.ProfilesList default)" in
		"'$gt_light'"|"'$gt_dark'")
			[ "$mode" = dark ] && id="$gt_dark" || id="$gt_light"
			gsettings set org.gnome.Terminal.ProfilesList default "$id" ;;
	esac
fi

# htop: its default scheme puts black on cyan, unreadable on light paper.
# 3 = "Light Terminal", 0 = default. Other schemes you picked are left alone.
htoprc="$cfg/htop/htoprc"
if [ -f "$htoprc" ] && grep -Eq '^color_scheme=(0|3)$' "$htoprc"; then
	[ "$mode" = dark ] && n=0 || n=3
	sed -i "s/^color_scheme=.*/color_scheme=$n/" "$htoprc"
fi

# gedit has no light/dark pairing
if gsettings list-schemas 2>/dev/null | grep -qx org.gnome.gedit.preferences.editor; then
	case "$(gsettings get org.gnome.gedit.preferences.editor scheme)" in
		"'@NAME_LC@-"*) [ -f "$data/libgedit-gtksourceview-300/styles/@NAME_LC@-$mode.xml" ] &&
			gsettings set org.gnome.gedit.preferences.editor scheme "@NAME_LC@-$mode" ;;
	esac
fi
exit 0
