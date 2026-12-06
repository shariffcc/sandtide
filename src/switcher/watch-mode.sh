#!/bin/sh
# @NAME@ light/dark switcher: applies the theme at login and again every time GNOME's
# Light/Dark setting changes. Run by @NAME_LC@-mode.service (systemd user unit).
apply="${XDG_CONFIG_HOME:-$HOME/.config}/@NAME_LC@/apply-mode.sh"
"$apply"
gsettings monitor org.gnome.desktop.interface color-scheme | while read -r _; do
	"$apply"
done
