#!/bin/sh
# Apply the @NAME@ light or dark variant for GNOME's current Light/Dark setting:
#   GTK3 theme, GTK4/libadwaita gtk.css, icons, cursor, Shell theme, dock colors, GNOME Terminal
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

# Cursor
case "$(gsettings get org.gnome.desktop.interface cursor-theme)" in
	"'@NAME@-Cursor-"*) [ -d "$data/icons/@NAME@-Cursor-$Mode" ] &&
		gsettings set org.gnome.desktop.interface cursor-theme "@NAME@-Cursor-$Mode" ;;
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

# GNOME Terminal: copy the mode's colors into the "@NAME@" profile (open tabs update live)
gt_light="@GT_LIGHT@" gt_dark="@GT_DARK@" gt_auto="@GT_AUTO@"
gtp="/org/gnome/terminal/legacy/profiles:"
if command -v dconf >/dev/null && [ -n "$(dconf read "$gtp/:$gt_auto/visible-name")" ]; then
	[ "$mode" = dark ] && from="$gt_dark" || from="$gt_light"
	for k in use-theme-colors background-color foreground-color palette bold-color-same-as-fg \
		cursor-colors-set cursor-background-color cursor-foreground-color \
		highlight-colors-set highlight-background-color highlight-foreground-color; do
		v="$(dconf read "$gtp/:$from/$k")"
		[ -n "$v" ] && dconf write "$gtp/:$gt_auto/$k" "$v"
	done
fi
# Older installs used the Light/Dark profiles as default: keep switching those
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
# Only when the mode actually changed (not at login with the same mode):
state="${XDG_STATE_HOME:-$HOME/.local/state}/@NAME_LC@/mode"
last="$(cat "$state" 2>/dev/null)"
if [ "$last" != "$mode" ]; then
	mkdir -p "$(dirname "$state")" && echo "$mode" > "$state"
	# Files keeps running in the background and GTK4 reads colors only at startup. With no
	# Files window open, quit the background service so the next window uses the new colors.
	if pgrep -x nautilus >/dev/null &&
		! gdbus introspect --session --dest org.gnome.Nautilus --object-path /org/gnome/Nautilus/window 2>/dev/null | grep -q 'node [0-9]'; then
		nautilus -q >/dev/null 2>&1
	fi
	if [ -n "$last" ] && command -v notify-send >/dev/null; then
		notify-send -a "@NAME@" -i preferences-desktop-theme "@NAME@: $Mode mode" \
			"Restart open apps such as Files, Settings or Text Editor to update their colors."
	fi
fi
exit 0
