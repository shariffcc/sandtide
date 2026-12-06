# shellcheck shell=bash
# VS Code: the color theme extension (light + dark), plus three settings so VS Code follows
# GNOME's Light/Dark switch by itself. Sourced by install.sh after common.sh.
#
# settings.json is edited key by key as text (comments and formatting kept), never backed up
# whole, because you edit it all the time. Manifest kinds (undone by uninstall.sh):
#   vscode-ext <publisher.name>        code --uninstall-extension
#   jsonkey <file> <key> <old value>   old JSON value put back; __absent__ removes the key,
#                                      __empty__ also restores "{}", __nofile__ also deletes
#                                      the file if only {} is left

VSCODE_EXT_ID="$NAME_LC.$NAME_LC-theme"

# Set a top-level key in a JSONC file, logging its old value the first time only.
set_jsonkey() {
	local file="$1" key="$2" value="$3" old
	if ! { [ -f "$MANIFEST" ] && awk -v p="jsonkey $file $key " 'index($0, p) == 1 { f = 1 } END { exit !f }' "$MANIFEST"; }; then
		old="$(node "$REPO/scripts/jsonkey.mjs" get "$file" "$key")" || { warn "$file is not valid JSON: $key not set"; return 0; }
		manifest_add "jsonkey $file $key $old"
		[ "$DRY_RUN" = 1 ] || info "saved $key = $old"
	fi
	if [ "$DRY_RUN" = 1 ]; then info "(dry-run) set $key = $value in $file"; return 0; fi
	node "$REPO/scripts/jsonkey.mjs" set "$file" "$key" "$value" || warn "could not set $key in $file"
}

install_vscode() {
	has code || { warn "VS Code (code) not found — VS Code theme skipped"; return 0; }
	{ has node && has python3; } || { warn "node or python3 missing — VS Code theme skipped"; return 0; }
	step "VS Code color theme"
	local ver vsix log settings="$CONFIG/Code/User/settings.json"
	ver="$(sed -n "s/^const VERSION = '\(.*\)';$/\1/p" "$REPO/scripts/gen-vscode.mjs")"
	[ -n "$ver" ] || { warn "no VERSION in scripts/gen-vscode.mjs — VS Code theme skipped"; return 0; }
	vsix="$REPO/themes/vscode/$NAME_LC-theme-$ver.vsix"

	if [ "$DRY_RUN" = 1 ]; then
		info "(dry-run) build $vsix for accent $ACCENT"
		info "(dry-run) code --install-extension $vsix --force"
	else
		log="$(node "$REPO/scripts/gen-vscode.mjs" --accent "$ACCENT" 2>&1)" || {
			printf '%s\n' "$log" | sed 's/^/    /'
			warn "VS Code theme build failed — skipped"
			return 0
		}
		info "built ${vsix#"$REPO"/}"
		log="$(code --install-extension "$vsix" --force 2>&1)" || {
			printf '%s\n' "$log" | sed 's/^/    /'
			warn "code --install-extension failed — VS Code theme skipped"
			return 0
		}
		manifest_add "vscode-ext $VSCODE_EXT_ID"
		info "installed extension $VSCODE_EXT_ID"
	fi

	# Follow the system Light/Dark setting. workbench.colorTheme is left alone: VS Code
	# ignores it while autoDetectColorScheme is on and uses the preferred themes instead.
	if [ -f "$settings" ] && ! node "$REPO/scripts/jsonkey.mjs" get "$settings" window.autoDetectColorScheme >/dev/null 2>&1; then
		warn "$settings has a JSON error: fix it and rerun to make VS Code follow Light/Dark"
		return 0
	fi
	run mkdir -p "$(dirname "$settings")"
	set_jsonkey "$settings" window.autoDetectColorScheme true
	set_jsonkey "$settings" workbench.preferredLightColorTheme "\"$NAME Light\""
	set_jsonkey "$settings" workbench.preferredDarkColorTheme "\"$NAME Dark\""
	[ "$DRY_RUN" = 1 ] || info "VS Code follows GNOME Light/Dark: $NAME Light / $NAME Dark (reload open windows)"
}
