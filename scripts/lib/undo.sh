# shellcheck shell=bash
# Undo changes from the change log (manifest). Used by uninstall.sh (everything) and by
# install.sh --remove / the menu (one part at a time). Sourced after common.sh.
#
# Each manifest line is "<kind> <path> [extra]", optionally tagged "@<part> " in front with
# the menu id of the part that made it (install.sh sets PART). Untagged lines in a tagged
# manifest belong to the installer itself (the saved settings) and go only on a full uninstall.

# Parts that need another part: removing the second also removes the first.
#   gshell: the Shell theme lives in ~/.themes, which the gtk part installs
#   switcher: runs apply-mode.sh, which the gtk part installs
#   fonts: uses JetBrains Mono, which the terminal font part downloads
PART_NEEDS="gshell:gtk switcher:gtk fonts:font"

# Undo one manifest line (without its @part tag).
undo_line() {
	local kind path extra key old cur new schema rest src tmp
	read -r kind path extra <<<"$1"
	case "$kind" in
		backup)
			src="$BACKUP_DIR/${path#"$HOME"/}"
			if [ -e "$src" ] || [ -L "$src" ]; then
				run rm -rf -- "$path"
				run cp -a "$src" "$path"
				info "restored $path"
			else
				warn "backup missing for $path — left as is"
			fi ;;
		created)
			if [ -e "$path" ] || [ -L "$path" ]; then run rm -rf -- "$path"; info "removed $path"; fi
			[ "$DRY_RUN" = 1 ] || rmdir --ignore-fail-on-non-empty "$(dirname "$path")" 2>/dev/null || true ;;
		block)
			if [ "$DRY_RUN" = 1 ]; then info "(dry-run) remove block from $path"; else remove_block "$path"; info "removed block from $path"; fi ;;
		jsblock)
			# our "// >>> name >>>" block in a JS file (Firefox user.js). At the end of the file the
			# newline added before it goes too (byte-exact); mid-file one newline stays.
			if [ "$DRY_RUN" = 1 ]; then info "(dry-run) remove block from $path"
			elif [ -f "$path" ]; then
				tmp="$(mktemp)"
				MARK="$NAME_LC" perl -0777 -pe 's/\n\/\/ >>> \Q$ENV{MARK}\E >>>\n.*?\/\/ <<< \Q$ENV{MARK}\E <<<\n(\z)?/defined $1 ? "" : "\n"/se' "$path" > "$tmp" && cat "$tmp" > "$path"
				rm -f "$tmp"
				info "removed block from $path"
			fi ;;
		dconf)
			if [ "$DRY_RUN" = 1 ]; then info "(dry-run) restore dconf $path"; else
				dconf reset -f "$path"
				dconf load "$path" < "$extra"
				if [ -f "$extra.keys" ]; then
					gsettings set org.gnome.Terminal.ProfilesList list "$(sed -n 's/^list=//p' "$extra.keys")"
					gsettings set org.gnome.Terminal.ProfilesList default "$(sed -n 's/^default=//p' "$extra.keys")"
				fi
				info "restored dconf $path"
			fi ;;
		gitinclude)
			run git config --global --fixed-value --unset-all include.path "$path" || true
			info "removed git include $path" ;;
		systemd)
			run systemctl --user disable --now "$path" >/dev/null 2>&1 || true
			info "stopped and disabled $path" ;;
		gsettingdir)
			# line: gsettingdir <schemadir> <schema> <key> <old value>
			schema="${extra%% *}"; rest="${extra#* }"; key="${rest%% *}"; old="${rest#* }"
			if gsettings --schemadir "$path" writable "$schema" "$key" >/dev/null 2>&1; then
				run gsettings --schemadir "$path" set "$schema" "$key" "$old"
				info "restored $schema $key = $old"
			fi ;;
		vscode-ext)
			# line: vscode-ext <publisher.name>
			if has code; then
				run code --uninstall-extension "$path" </dev/null >/dev/null 2>&1 || true
				info "removed VS Code extension $path"
			else
				warn "code not found: remove the VS Code extension $path by hand"
			fi ;;
		jsonkey)
			# line: jsonkey <file> <top-level key> <old JSON value | __absent__ | __empty__ | __nofile__>
			key="${extra%% *}"; old="${extra#* }"
			if ! has node; then
				warn "node not found: set $key in $path back to $old by hand"
			elif [ -f "$path" ]; then
				if run node "$REPO/scripts/jsonkey.mjs" restore "$path" "$key" "$old" </dev/null; then
					info "restored $key in $path"
				else
					warn "could not restore $key in $path (was: $old)"
				fi
			fi ;;
		extension)
			# line: extension <uuid>   (uuid added to org.gnome.shell enabled-extensions)
			# Removes only that uuid, so extensions enabled later stay; the running shell
			# disables it live when the list changes.
			cur="$(gsettings get org.gnome.shell enabled-extensions 2>/dev/null)" || cur=""
			case "$cur" in *"'$path'"*)
				new="${cur//"'$path', "/}"; new="${new//", '$path'"/}"; new="${new//"'$path'"/}"
				[ "$new" = "[]" ] && new="@as []"
				run gsettings set org.gnome.shell enabled-extensions "$new"
				info "disabled extension $path" ;;
			esac ;;
		gsetting)
			# line: gsetting <schema> <key> <old value, may contain spaces>
			key="${extra%% *}"; old="${extra#* }"
			if gsettings writable "$path" "$key" >/dev/null 2>&1; then
				run gsettings set "$path" "$key" "$old"
				info "restored $path $key = $old"
			fi ;;
	esac
}

# Undo the whole manifest, newest change first.
undo_all() {
	local line
	while IFS= read -r line; do
		case "$line" in '#'*|'') continue ;; esac
		undo_line "$(sed -E 's/^@[a-z0-9-]+ //' <<<"$line")"
	done < <(tac "$MANIFEST")
}

# Is this manifest new enough to know which part made each change?
manifest_tagged() { [ -f "$MANIFEST" ] && head -n 1 "$MANIFEST" | grep -qxF -- "$MANIFEST_V2"; }

# Installed parts (menu ids), one per line.
parts_installed() {
	manifest_tagged || return 0
	awk '/^@/ { print substr($1, 2) }' "$MANIFEST" | sort -u
}
part_installed() { parts_installed | grep -xF -- "$1" >/dev/null; }

# Undo one part, newest change first, and drop its lines from the manifest.
undo_part() {
	local part="$1" line tmp
	while IFS= read -r line; do
		undo_line "$line"
	done < <(tac "$MANIFEST" | awk -v p="@$part " 'index($0, p) == 1 { print substr($0, length(p) + 1) }')
	[ "$DRY_RUN" = 1 ] && return 0
	# write the new log next to the old one, and replace it only when that worked
	tmp="$MANIFEST.new"
	if awk -v p="@$part " 'index($0, p) != 1' "$MANIFEST" > "$tmp"; then
		mv -f "$tmp" "$MANIFEST"
	else
		rm -f "$tmp"
		warn "could not update the change log: $part is undone but still listed"
	fi
}

# The parts in a comma list plus the installed parts that need them (see PART_NEEDS).
parts_with_dependents() {
	local list="$1" pair dep need
	for pair in $PART_NEEDS; do
		dep="${pair%%:*}" need="${pair#*:}"
		if [[ ",$list," == *",$need,"* && ",$list," != *",$dep,"* ]] && part_installed "$dep"; then
			list+=",$dep"
		fi
	done
	printf '%s' "$list"
}

# remove_parts <comma list>: undo those parts (and the ones that need them).
remove_parts() {
	local list p
	manifest_tagged || {
		warn "This install was made by an older $NAME, which doesn't record which part changed what."
		info "To remove single parts, run ./uninstall.sh once and then ./install.sh again."
		return 1
	}
	list="$(parts_with_dependents "$1")"
	for p in ${list//,/ }; do
		[[ ",$1," == *",$p,"* ]] || info "$p goes too: it needs a part you removed"
		if part_installed "$p"; then
			step "Removing: $p"
			undo_part "$p"
		else
			info "$p — not installed, nothing to remove"
		fi
	done
}
