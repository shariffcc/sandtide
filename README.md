# Sandtide

A warm-paper GNOME theme for Ubuntu, with light and dark variants that switch automatically with GNOME's **Light/Dark** setting.

It uses the design language of [shariff.cc](https://shariff.cc):
- paper backgrounds with ink text
- thin ink outlines
- a hard offset "pop" shadow with no blur
- pastel tile colors
- JetBrains Mono

> **Status: work in progress.** The terminal, GTK, Shell, icons, cursor, app themes and the light/dark switcher can be installed today. The table below shows what's done.

## What it covers

| Area | Status |
|---|---|
| Design tokens, accent system, live preview page | ✅ done |
| Terminal: Ghostty, GNOME Terminal, starship prompt, LS_COLORS, vim, neofetch, bat/fzf/btop/delta/eza | ✅ done |
| htop colors (the switcher flips its scheme: its default puts black text on cyan, which fails in light mode) | ✅ done |
| GTK3 and GTK4/libadwaita apps, Text Editor and gedit color schemes | ✅ done |
| GNOME Shell (top bar, quick settings, notifications, overview) and the aztaskbar dock (needs the User Themes extension) | ✅ done |
| Automatic light/dark switching for GTK3, GTK4, Shell, terminal, editors and htop | ✅ done |
| Icons: folders, places, ~500 app names, ~110 file types (rest inherit Yaru/Adwaita) | ✅ done |
| Cursor (light + dark, follows the mode) | ✅ done |
| Apps: VS Code, Firefox, Chrome, KDE/Qt (color schemes + Kvantum), Telegram, Flatpak GTK sharing | ✅ done (see [App themes](#app-themes)) |
| Wallpapers (Tide and Tiles, light + dark pairs that switch with the mode) and JetBrains Mono fonts | ✅ done |
| Login screen, boot splash | planned, opt-in |

**Target:** Ubuntu 24.04 LTS, GNOME 46, Wayland. Other GNOME 46+ distros will probably work too, but they are untested.

## Accent colors

Pick one of 8 accents when you install. Each one is built from the site's tile colors and checked for contrast in both modes:

`cyan` (default) · `violet` · `orange` · `mint` · `slate` · `sun` · `rose` · `peri`

```sh
./scripts/install.sh                       # interactive: asks for the accent
./scripts/install.sh --accent violet       # or set it directly; run again to change it
./scripts/install.sh --only gtk            # install one component (terminal, gtk, shell, icons, cursor, apps, wallpaper, fonts, switcher)
./scripts/install.sh --skip neofetch,vim   # leave parts out
./scripts/install.sh --dry-run             # show what would change
./scripts/uninstall.sh                     # restore everything exactly as it was
```

No sudo needed. The GTK part needs `sassc` (`sudo apt install sassc`); without it the installer skips that part. The installer:
- backs up every file before its first change, to `~/.local/state/sandtide/backup/`
- keeps a log of every change, so `uninstall.sh` can undo it
- adds only small marked blocks to `~/.zshrc`, `~/.bashrc` and the Ghostty config, and never rewrites them

### Light/dark switching

The `switcher` component adds a small systemd user service (`sandtide-mode.service`). It watches GNOME's Light/Dark setting and switches:
- the GTK3 theme and the GNOME Shell theme
- the GTK4/libadwaita `gtk.css` (GTK 4.14 can't switch inside one file, so there is one file per mode)
- the icon and cursor themes
- the GNOME Terminal profile, the gedit color scheme and htop's color scheme
- KDE/Qt colors in `~/.config/kdeglobals`

Ghostty and Text Editor follow the setting on their own. GTK3 apps change straight away. **Open GTK4/libadwaita apps (Files, Settings, Text Editor) keep their old colors until you restart them.** GTK 4.14 reads `gtk.css` only at startup. To apply by hand: `~/.config/sandtide/apply-mode.sh`.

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

Never hand-edit hex values. Change the source or the derivation rules in `scripts/sync-tokens.mjs`.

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
- Open GTK4/libadwaita apps keep their colors until they are restarted (GTK 4.14 reads `gtk.css` only at startup).

## Credits and license

- The GTK3 theme is based on [adw-gtk3](https://github.com/lassekongo83/adw-gtk3) v5.3 (LGPL-2.1). It is vendored unchanged in `src/gtk3/adw-gtk3/`; `src/gtk3/adw-gtk3/NOTICE` lists what Sandtide changes at build time.
- [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (OFL-1.1) is downloaded by the installer, not bundled.

Sandtide is licensed under the [GPL-3.0-or-later](LICENSE). © Shariff
# sandtide
