#!/usr/bin/env bash
# Undo everything install.sh did, using its change log (newest change first).
#
#   ./scripts/uninstall.sh            restore originals, remove files we created
#   ./scripts/uninstall.sh --dry-run  show what would happen

# shellcheck source=lib/common.sh
. "$(dirname "$0")/lib/common.sh"

case "${1:-}" in
	--dry-run|-n) DRY_RUN=1 ;;
	"") ;;
	*) die "unknown option: $1" ;;
esac

[ -f "$MANIFEST" ] || die "nothing to undo: no change log at $MANIFEST"
step "Uninstalling $NAME$([ "$DRY_RUN" = 1 ] && echo ' — dry run')"

tac "$MANIFEST" | while read -r kind path extra; do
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
done

if [ "$DRY_RUN" != 1 ]; then
	has systemctl && systemctl --user daemon-reload 2>/dev/null || true
	rmdir --ignore-fail-on-non-empty "$CONFIG/$NAME_LC" 2>/dev/null || true
	mv "$MANIFEST" "$MANIFEST.undone-$(date +%Y%m%d-%H%M%S)"
	info "change log archived; backups kept in $BACKUP_DIR"
fi
step "Done. Open a new terminal and restart open apps."
