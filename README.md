# Sandtide

A warm-paper GNOME theme for Ubuntu, with light and dark variants that switch automatically with GNOME's **Light/Dark** setting.

It uses the design language of [shariff.cc](https://shariff.cc):
- paper backgrounds with ink text
- thin ink outlines
- a hard offset "pop" shadow with no blur
- pastel tile colors
- JetBrains Mono

> **Status: work in progress.** Only the terminal part can be installed today. The table below shows what's done.

## What it covers

| Area | Status |
|---|---|
| Design tokens, accent system, live preview page | ✅ done |
| Terminal: Ghostty, GNOME Terminal, starship prompt, LS_COLORS, vim, neofetch, bat/fzf/btop/delta/eza | ✅ done |
| htop colors (its default scheme puts black text on cyan, which fails in light mode, so the light/dark switcher will flip its scheme) | planned |
| GTK3 and GTK4/libadwaita apps | planned |
| GNOME Shell (top bar, quick settings, notifications, overview) and dock | planned |
| Automatic light/dark switching for GTK3, Shell, icons, cursor and terminal | planned |
| Icons (folders, places, mimetypes), cursor | planned |
| VS Code, Chrome/Brave, Firefox, Qt/Kvantum, Telegram | planned |
| Wallpapers, login screen, boot splash | planned, opt-in |

**Target:** Ubuntu 24.04 LTS, GNOME 46, Wayland. Other GNOME 46+ distros will probably work too, but they are untested.

## Accent colors

Pick one of 8 accents when you install. Each one is built from the site's tile colors and checked for contrast in both modes:

`cyan` (default) · `violet` · `orange` · `mint` · `slate` · `sun` · `rose` · `peri`

```sh
./scripts/install.sh                       # interactive: asks for the accent
./scripts/install.sh --accent violet       # or set it directly; run again to change it
./scripts/install.sh --skip neofetch,vim   # leave parts out
./scripts/install.sh --dry-run             # show what would change
./scripts/uninstall.sh                     # restore everything exactly as it was
```

No sudo needed. The installer:
- backs up every file before its first change, to `~/.local/state/sandtide/backup/`
- keeps a log of every change, so `uninstall.sh` can undo it
- adds only small marked blocks to `~/.zshrc`, `~/.bashrc` and the Ghostty config, and never rewrites them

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

The design tokens come from the site's `app.css`. The generated files are committed: `src/tokens.json`, `src/_tokens-*.scss` and `src/accents/`. So you don't need the site source to build or install the theme.

To regenerate them after the site changes, run:

```sh
node scripts/sync-tokens.mjs path/to/app.css
```

Never hand-edit hex values. Change the source or the derivation rules in `scripts/sync-tokens.mjs`.

## Known limits

- The GTK4/libadwaita overrides are unofficial. They are limited to color and radius tokens, and a GNOME update may break them.
- GNOME 46 has no system accent-color picker, so the accent comes from the installer.
- Snap apps don't read themes from `~/.themes`.
- Flatpak apps need an override. The installer will offer it.

## Credits and license

- The GTK3 theme will be based on [adw-gtk3](https://github.com/lassekongo83/adw-gtk3) (LGPL-2.1).
- [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (OFL-1.1) is downloaded by the installer, not bundled.

Sandtide is licensed under the [GPL-3.0-or-later](LICENSE). © Shariff
# sandtide
