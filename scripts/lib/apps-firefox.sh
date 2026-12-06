# shellcheck shell=bash
# Firefox: chrome/userChrome.css + chrome/userContent.css in the default profile, and the
# pref that lets Firefox load them (user.js; prefs.js is never touched).
# Sourced by install.sh after common.sh. Build output: themes/firefox/ (scripts/gen-browsers.mjs).
#
# Change log kinds used:
#   created/backup <path>   (common.sh) our CSS files, a user.js we created
#   jsblock <path>          our "// >>> name >>>" block appended to YOUR user.js
#                           (uninstall.sh needs the matching case branch)

FF_JS_BEGIN="// >>> ${NAME_LC} >>>"
FF_JS_END="// <<< ${NAME_LC} <<<"

# Profile roots, one per Firefox install type. For each type, the first folder that has a
# profiles.ini wins (newer layout first).
firefox_roots() {
	local group dir
	for group in \
		"$HOME/.var/app/org.mozilla.firefox/config/mozilla/firefox:$HOME/.var/app/org.mozilla.firefox/.mozilla/firefox" \
		"$CONFIG/mozilla/firefox:$HOME/.mozilla/firefox" \
		"$HOME/snap/firefox/common/.mozilla/firefox"; do
		local IFS=:
		for dir in $group; do
			if [ -f "$dir/profiles.ini" ]; then printf '%s\n' "$dir"; break; fi
		done
	done
}

# The profile Firefox opens by default: [Install*] Default= (what current Firefox uses),
# else the [Profile*] with Default=1, else the first profile. Prints its absolute path.
firefox_default_profile() {
	local root="$1" line rel path
	line="$(tr -d '\r' < "$root/profiles.ini" | awk '
		/^\[/ { sec = $0; if (sec ~ /^\[Profile/) name[++n] = sec; next }
		{ i = index($0, "="); if (!i) next; key = substr($0, 1, i - 1); val = substr($0, i + 1) }
		sec ~ /^\[Install/ && key == "Default" && inst == "" { inst = val }
		sec ~ /^\[Profile/ {
			if (key == "Path") path[sec] = val
			else if (key == "IsRelative") rel[sec] = val
			else if (key == "Default" && val == "1") def = sec
		}
		END {
			t = ""
			if (inst != "") {
				for (i = 1; i <= n; i++) if (path[name[i]] == inst) { t = name[i]; break }
				if (t == "") { print (inst ~ /^\// ? 0 : 1) "\t" inst; exit }
			}
			if (t == "" && def != "") t = def
			if (t == "" && n > 0) t = name[1]
			if (t != "" && path[t] != "") {
				r = (rel[t] == "0" || (rel[t] == "" && path[t] ~ /^\//)) ? 0 : 1
				print r "\t" path[t]
			}
		}')" || true
	[ -n "$line" ] || return 0
	rel="${line%%$'\t'*}"; path="${line#*$'\t'}"
	[ "$rel" = 1 ] && path="$root/$path"
	if [ -d "$path" ]; then printf '%s\n' "$path"; fi
}

# Remove our block (and the newline added before it) from a JS file, byte-exact when the
# block is still the last thing in it.
firefox_jsblock_remove() {
	local file="$1" tmp
	[ -f "$file" ] || return 0
	grep -qxF "$FF_JS_BEGIN" "$file" || return 0
	tmp="$(mktemp)"
	# at the end of the file the newline we added before the block goes too; mid-file
	# (you added lines after it) one newline stays so the previous line isn't joined
	MARK="$NAME_LC" perl -0777 -pe 's/\n\/\/ >>> \Q$ENV{MARK}\E >>>\n.*?\/\/ <<< \Q$ENV{MARK}\E <<<\n(\z)?/defined $1 ? "" : "\n"/se' "$file" > "$tmp"
	cat "$tmp" > "$file"   # keep owner/permissions
	rm -f "$tmp"
}

# user.js: create it if missing (removed on uninstall), else append our marked block.
firefox_userjs() {
	local js="$1" body
	body="// $NAME: let Firefox load chrome/userChrome.css and chrome/userContent.css.
user_pref(\"toolkit.legacyUserProfileCustomizations.stylesheets\", true);"
	if [ ! -e "$js" ] || manifest_has "created $js"; then
		track "$js"
		if [ "$DRY_RUN" = 1 ]; then info "(dry-run) write $js"; return 0; fi
		printf '%s\n%s\n%s\n' "$FF_JS_BEGIN" "$body" "$FF_JS_END" > "$js"
		info "wrote $js"
		return 0
	fi
	if ! manifest_has "jsblock $js"; then
		# one-time safety copy, even though uninstall only removes the block
		local bak="$BACKUP_DIR/${js#"$HOME"/}"
		[ -e "$bak" ] || { run mkdir -p "$(dirname "$bak")"; run cp -a "$js" "$bak"; }
	fi
	if [ "$DRY_RUN" = 1 ]; then info "(dry-run) add block to $js"; return 0; fi
	firefox_jsblock_remove "$js"
	# always "\n" + block: uninstall strips exactly that, so a file without a final newline
	# comes back byte-for-byte
	printf '\n%s\n%s\n%s\n' "$FF_JS_BEGIN" "$body" "$FF_JS_END" >> "$js"
	manifest_add "jsblock $js"
	info "added block to $js"
}

firefox_profile() {
	local prof="$1" f dest first
	info "profile $prof"
	for f in userChrome.css userContent.css; do
		dest="$prof/chrome/$f"
		first=""
		[ -f "$dest" ] && first="$(head -n 1 "$dest")"
		if [ -e "$dest" ] && ! manifest_has "created $dest" && [ "${first#"/* $NAME user"}" = "$first" ]; then
			# your own file: never overwritten. Ours goes next to it, ready to @import.
			copy "$REPO/themes/firefox/$f" "$prof/chrome/$NAME_LC-$f"
			warn "$dest is your own, so it was left alone. To add $NAME, put this as its FIRST line:"
			warn "  @import url(\"$NAME_LC-$f\");"
		else
			copy "$REPO/themes/firefox/$f" "$dest"
		fi
	done
	firefox_userjs "$prof/user.js"
	if grep -q '^user_pref("ui.systemUsesDarkTheme"' "$prof/prefs.js" 2>/dev/null; then
		warn "ui.systemUsesDarkTheme is set in this profile, so Firefox ignores GNOME Light/Dark."
		warn "  To follow GNOME: about:config > ui.systemUsesDarkTheme > Reset (the arrow/trash button)."
	fi
}

install_firefox() {
	local root prof profs=()
	while IFS= read -r root; do
		prof="$(firefox_default_profile "$root")"
		[ -n "$prof" ] && profs+=("$prof")
	done < <(firefox_roots)
	[ ${#profs[@]} -gt 0 ] || return 0
	step "Firefox"
	if [ "$DRY_RUN" = 1 ]; then
		info "(dry-run) node scripts/gen-browsers.mjs --accent $ACCENT"
	elif ! has node; then
		warn "node is missing, so Firefox was skipped. Install it with: sudo apt install nodejs"
		return 0
	elif ! node "$REPO/scripts/gen-browsers.mjs" --accent "$ACCENT" >/dev/null; then
		warn "scripts/gen-browsers.mjs failed, so Firefox was skipped"
		return 0
	fi
	for prof in "${profs[@]}"; do firefox_profile "$prof"; done
	info "Restart Firefox: it reads userChrome.css only at startup."
}
