# Contributing to Sandtide

Thanks for helping. This page explains how the theme is built, so you can change it safely.

## The one rule: colors come from tokens

Every color comes from `src/tokens.json`. **Never hand-edit a hex value** in a generated file. Change the tokens or the rules that make them, then regenerate.

The tokens come from the [shariff.cc](https://shariff.cc) stylesheet. The generated files are committed, so you don't need the site's source to build or install the theme.

## Regenerate after a token change

```sh
node scripts/sync-tokens.mjs path/to/app.css   # maintainers only: rebuild src/tokens.json and the SCSS tokens
node scripts/gen-terminal.mjs                  # terminal palettes, starship, vim, CLI tools
node scripts/gen-editor.mjs                    # Text Editor / gedit color schemes
./scripts/build.sh --all                       # check that every accent compiles
python3 -I docs/src/render.py                  # README images and the social preview
```

`sync-tokens.mjs` also prints a contrast table for both modes.

Everything else is drawn from `src/tokens.json` when someone installs:

| Part | Made by |
|---|---|
| Icons | `icons/src/render.mjs` (folders in `icons/src/folders.mjs`, apps and file types in `icons/src/apps/` and `icons/src/mimetypes/`) |
| Cursors | `cursor/src/build.py` |
| Wallpapers | `wallpapers/src/render.py` |
| Sounds | `sounds/src/render.py` (plain Python, synthesized, no samples) |
| App themes | `scripts/gen-*.mjs` |
| Desktop clock | `extensions/desktop-clock/` (stylesheet from `scripts/gen-clock.mjs`) |
| Boot splash | `system/plymouth/render.py` |

## Design rules

These are deliberate choices in `scripts/sync-tokens.mjs`:
- **No pink.** The site's pink rose is shifted toward red.
- **Pale sand, not olive.** The site's dark-mode sun color is replaced with a pale sand. Icons and cursors draw dark ink on light fills.
- **Readable terminal colors.** Each ANSI color keeps its token's hue, but its lightness is adjusted until it reaches at least 4.5:1 contrast with the background. Pastel colors get a minimum saturation so they still read as a color.

## How light/dark switching works

The `switcher` part installs a small user service, `sandtide-mode.service`. When GNOME's Light/Dark setting changes, it runs `~/.config/sandtide/apply-mode.sh`, which switches:
- the GTK3 and GNOME Shell themes
- the GTK4 `gtk.css` (GTK 4.14 can't hold both modes in one file, so there is one per mode)
- the icon and cursor themes
- the GNOME Terminal profile, the gedit scheme, htop's colors and the KDE colors

GNOME swaps the wallpaper pair by itself. Ghostty, Text Editor, Firefox and the clock follow the setting on their own.

## How install and uninstall stay safe

- Before changing a file, the installer copies it to `~/.local/state/sandtide/backup/`.
- Every change is logged in a manifest in `~/.local/state/sandtide/`, and `uninstall.sh` undoes the manifest in reverse order.
- Each manifest line is tagged with the part that made it (`@cursor created …`), so `./install.sh --remove cursor` can undo just that part. The undo code lives in `scripts/lib/undo.sh`. If one part needs another (the Shell theme needs the gtk part), list the pair in `PART_NEEDS` there.
- Shell and config files get only a small marked block (`# >>> sandtide >>>`), never a rewrite.

If you add a new part:
- add it to `MENU_ITEMS` in `scripts/lib/menu.sh`
- call it through `part <id> install_<id>` in `scripts/install.sh`, so its changes get the tag
- record every file and setting it touches through the helpers in `scripts/lib/common.sh` (`track`, `set_gsetting`, `add_block`), so uninstall can undo it

## Images and screenshots

`docs/src/render.py` draws every README image from the tokens, and the website (`docs/index.html`, served by GitHub Pages from the `docs/` folder). The social preview (`docs/images/social-preview.png`, 1280×640) is uploaded by hand in the repository's Settings → General → Social preview.

The two desktop screenshots (`docs/images/desktop-*.png`) are real ones, taken in a throwaway headless GNOME session so no personal data shows.

## Before you open a pull request

- Run `./install.sh --dry-run` and a real install plus `./uninstall.sh` on a test user or VM.
- Check both light and dark mode.
- Keep personal paths and names out of committed files.
