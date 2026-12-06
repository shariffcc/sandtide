# Sandtide

A warm-paper GNOME theme for Ubuntu, with light and dark variants that switch automatically with GNOME's **Light/Dark** setting.

It uses the design language of [shariff.cc](https://shariff.cc):
- paper backgrounds with ink text
- thin ink outlines
- a hard offset "pop" shadow with no blur
- pastel tile colors
- JetBrains Mono

> **Status: work in progress.** Everything in the table marked done can be installed today. The login screen and boot splash are still to come.

## What it covers

| Area | Status |
|---|---|
| Design tokens, accent system, live preview page | ✅ done |
| Terminal: Ghostty, GNOME Terminal, starship prompt, LS_COLORS, vim, neofetch, bat/fzf/btop/delta/eza | ✅ done |
| htop colors (the switcher flips its scheme: its default puts black text on cyan, which fails in light mode) | ✅ done |
| GTK3 and GTK4/libadwaita apps, Text Editor and gedit color schemes | ✅ done |
| GNOME Shell (top bar, quick settings, notifications, overview) and the aztaskbar dock (needs the User Themes extension) | ✅ done |
| Automatic light/dark switching for GTK3, GTK4, Shell, icons, cursor, terminal, editors, KDE apps, wallpaper and htop | ✅ done |
| Icons: folders, places, ~500 app names, ~110 file types (rest inherit Yaru/Adwaita) | ✅ done |
| Cursor (light + dark, follows the mode) | ✅ done |
| Apps: VS Code, Firefox, Chrome, KDE/Qt (color schemes + Kvantum), Telegram, Flatpak GTK sharing | ✅ done (see [App themes](#app-themes)) |
| Wallpapers (Tide, Stack, Galaxy; light + dark pairs that switch with the mode) and JetBrains Mono fonts | ✅ done |
| Desktop clock on the wallpaper (small Shell extension: live time + date, follows light/dark) | ✅ done |
| Login screen (GDM), boot splash (Plymouth), GRUB | planned, opt-in (needs sudo) |

**Target:** Ubuntu 24.04 LTS, GNOME 46, Wayland. Other GNOME 46+ distros will probably work too, but they are untested.

## Install

```sh
git clone https://github.com/<you>/sandtide && cd sandtide
./install.sh
```

`./install.sh` opens a menu in the terminal:
1. **Accent color**: `cyan` (default) · `violet` · `orange` · `mint` · `slate` · `sun` · `rose` · `peri`. Each one is built from the site's tile colors and checked for contrast in both modes.
2. **What to change**: a checklist of every part (terminal colors, GTK, Shell, icons, cursor, each app, wallpaper, fonts, clock, light/dark switching). Untick anything you want left as it is. VS Code is off by default because it replaces your VS Code theme.
3. **Wallpaper**: `tide` (sea, sand and sun) · `stack` (dev-tool stickers) · `galaxy` (stars, moon, ringed planet). Each has a light and a dark version that switch with the mode. All of them show up in Settings → Appearance.

Your choices are saved, and `./uninstall.sh` restores everything exactly as it was.

**No sudo needed.** Everything installs for your user only. It needs `node`, `python3-gi` and `whiptail` (Ubuntu has the last two already), plus `sassc` for the GTK part: `sudo apt install nodejs sassc`. A part whose tool is missing is skipped with a note. The installer:
- backs up every file before its first change, to `~/.local/state/sandtide/backup/`
- keeps a log of every change, so `uninstall.sh` can undo it
- adds only small marked blocks to `~/.zshrc`, `~/.bashrc` and the Ghostty config, and never rewrites them

Without the menu:
```sh
./install.sh -y                          # repeat your saved choices (or the defaults on a first install)
./install.sh --accent violet             # set the accent directly
./install.sh --only gtk,icons            # only these components: terminal gtk shell icons cursor apps wallpaper fonts clock switcher
./install.sh --skip neofetch,vim         # leave parts out
./install.sh --with vscode               # add opt-in parts
./install.sh --dry-run                   # show what would change
./uninstall.sh                           # undo everything
```

## Changing settings later

Run `./install.sh` again. The menu opens with your last choices ticked, so change what you like and confirm. Or edit the saved settings and apply them without the menu:

```sh
nano ~/.config/sandtide/config    # SD_ACCENT, SD_COMPONENTS, SD_SKIP, SD_WITH, SD_WALLPAPER, font sizes
./install.sh -y
```

| To change | Do this |
|---|---|
| Accent color | `./install.sh -y --accent mint` |
| Wallpaper | Settings → Appearance → Background (pick any Sandtide pair), or set `SD_WALLPAPER` and run `./install.sh -y --only wallpaper` |
| Interface / monospace font size | set `SD_UI_FONT_SIZE` / `SD_MONO_FONT_SIZE` and run `./install.sh -y --only fonts` |
| Light or dark | Settings → Appearance → Style. Everything Sandtide installed follows it |
| Stop one part | untick it in the menu and confirm. To undo a part already installed, run `./uninstall.sh`, then `./install.sh` without it |
| Desktop clock (card, position, size, date) | `gnome-extensions prefs desktop-clock@sandtide` |
| Apply light/dark by hand | `~/.config/sandtide/apply-mode.sh` |
| Turn automatic switching off | `systemctl --user disable --now sandtide-mode.service` |

### Light/dark switching

The `switcher` component adds a small systemd user service (`sandtide-mode.service`). It watches GNOME's Light/Dark setting and switches:
- the GTK3 theme and the GNOME Shell theme
- the GTK4/libadwaita `gtk.css` (GTK 4.14 can't switch inside one file, so there is one file per mode)
- the icon and cursor themes
- the GNOME Terminal profile, the gedit color scheme and htop's color scheme
- KDE/Qt colors in `~/.config/kdeglobals`

GNOME itself swaps the wallpaper pair, and the desktop clock follows the setting live.

Ghostty, Text Editor, Firefox and the desktop clock follow the setting on their own. GTK3 apps change straight away. **Open GTK4/libadwaita apps (Files, Settings, Text Editor) keep their old colors until you restart them.** GTK 4.14 reads `gtk.css` only at startup. To apply by hand: `~/.config/sandtide/apply-mode.sh`.

The prompt chips use Nerd Font glyphs. Ghostty has them built in. In other terminals, install any Nerd Font for the glyphs.

## Preview

The preview page shows every option, in light and dark side by side. You can switch accents live. From the repo root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765/preview/
```

The page needs a local server. Opening the file directly (`file://`) won't work.

## Terminal colors

Each mode has its own 16-color ANSI palette. The colors are derived from the design tokens:
- the hue comes from the token
- the OKLCH lightness is shifted until the color reaches at least 4.5:1 against the background
- the chroma is raised to a floor so pastel colors still read as a hue

The full contrast table is on the preview page.

## For contributors

The design tokens come from the site's `app.css`. The generated files are committed: `src/tokens.json`, `src/_tokens-*.scss`, `src/accents/`, `terminal/` and `apps/gtksourceview/`. So you don't need the site source to build or install the theme.

To regenerate them after the site changes, run:

```sh
node scripts/sync-tokens.mjs path/to/app.css
node scripts/gen-terminal.mjs
node scripts/gen-editor.mjs      # Text Editor / gedit schemes
./scripts/build.sh --all         # check that every accent compiles
```

Everything else (icons, cursor, wallpapers, app themes, the clock's stylesheet) is rendered from `src/tokens.json` at install time, by `icons/src/render.mjs`, `cursor/src/build.py`, `wallpapers/src/render.py` and `scripts/gen-*.mjs`.

Never hand-edit hex values. Change the source or the derivation rules in `scripts/sync-tokens.mjs`. Two rules there are deliberate design choices:
- the site's pink `--rose` is shifted toward red, so the theme has no pink
- the site's dark `--sun` (a muddy olive) is replaced with a pale sand; icons and cursors draw dark ink on fills that light

### App themes

The `apps` component (skip any part with `--skip vscode,firefox,chrome,qt,telegram,flatpak`):

| App | What the installer does | By hand |
|---|---|---|
| VS Code (opt-in: `--with vscode`) | installs the Sandtide extension (.vsix) and sets `window.autoDetectColorScheme` plus the preferred light/dark themes, so it follows GNOME | reload open windows |
| Firefox (Flatpak or deb) | `userChrome.css` / `userContent.css` with a light and a dark block, and `user.js` turns on `toolkit.legacyUserProfileCustomizations.stylesheets` | restart Firefox; if `ui.systemUsesDarkTheme` is set in about:config, reset it |
| Chrome | builds two unpacked themes in `~/.local/share/sandtide/chrome/` | chrome://extensions → Developer mode → Load unpacked → pick Light or Dark |
| KDE/Qt (Filelight, Kdenlive) | KDE color schemes, written to `~/.config/kdeglobals` (KDE Flatpaks read it) and switched with the mode; a Kvantum theme in `~/.config/Kvantum/` | Kdenlive: Settings → Color Theme → Sandtide. Kvantum: `sudo apt install qt5-style-kvantum qt6-style-kvantum`, pick it in Kvantum Manager, set `QT_STYLE_OVERRIDE=kvantum` |
| Telegram | builds `Sandtide-Light/Dark.tdesktop-theme` in `~/.local/share/sandtide/telegram/` | Settings → Chat Settings → Chat background → Choose from file. Apply Light with night mode off, then Dark with night mode on |
| Flatpak apps | user override sharing `~/.config/gtk-3.0`, `gtk-4.0` and `~/.themes` read-only, so GTK Flatpaks (Bottles, Lutris) get the theme | restart open Flatpak apps |

## Known limits

- The GTK4/libadwaita overrides are unofficial. They are limited to color and radius tokens, and a GNOME update may break them.
- GNOME 46 has no system accent-color picker, so the accent comes from the installer.
- Snap apps don't read themes from `~/.themes`.
- Flatpak apps get the theme through a user override (the `flatpak` part). Electron apps (Discord, WhatsApp) only follow Light/Dark; theming them needs client mods, which this project doesn't support. LocalSend (Flutter) and AnyDesk ignore GTK themes.
- Chrome themes are fixed colors and don't follow Light/Dark. Chrome's own "GTK" mode doesn't show Sandtide when Chrome runs on GTK4.
- The Firefox CSS uses Firefox 161's variable names and may need an update after a Firefox upgrade.
- Telegram can't be themed from outside the app: apply each theme once. Kdenlive keeps its own color theme choice, and Kvantum doesn't switch with the mode.
- VS Code: only the default profile in `~/.config/Code` is changed. With Settings Sync on, the three keys reach your other machines.
- GTK2 apps (for example GIMP 2.10) can't use the theme.
- The desktop clock shows on the primary monitor only, isn't on the lock screen, and appears after you log out and back in.
- Open GTK4/libadwaita apps keep their colors until they are restarted (GTK 4.14 reads `gtk.css` only at startup).

## Credits and license

- The GTK3 theme is based on [adw-gtk3](https://github.com/lassekongo83/adw-gtk3) v5.3 (LGPL-2.1). It is vendored unchanged in `src/gtk3/adw-gtk3/`; `src/gtk3/adw-gtk3/NOTICE` lists what Sandtide changes at build time.
- The GNOME Shell theme is built from gnome-shell-sass of [GNOME Shell](https://gitlab.gnome.org/GNOME/gnome-shell) 46.0 (GPL-2.0-or-later), vendored unchanged in `src/shell/gnome-shell-sass/`.
- [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (OFL-1.1) and the [Nerd Fonts](https://www.nerdfonts.com/) symbols font (MIT) are downloaded by the installer, not bundled.
- App icons and the Stack wallpaper use simplified marks drawn in Sandtide's own style. They are not the projects' official logos; the names and trademarks belong to their owners.

Sandtide is licensed under the [GPL-3.0-or-later](LICENSE). © Shariff
