<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-dark.png">
    <img src="docs/images/banner-light.png" alt="Sandtide: a warm paper-and-ink theme for GNOME" width="100%">
  </picture>
</p>

<p align="center">
  <img alt="Ubuntu 24.04" src="https://img.shields.io/badge/Ubuntu-24.04_LTS-e9965f?style=flat-square">
  <img alt="GNOME 46" src="https://img.shields.io/badge/GNOME-46-5cc8d9?style=flat-square">
  <img alt="Wayland" src="https://img.shields.io/badge/Wayland-ready-8cc488?style=flat-square">
  <img alt="License: GPL-3.0-or-later" src="https://img.shields.io/badge/license-GPL--3.0--or--later-a98fd6?style=flat-square">
</p>

<p align="center">
  <a href="https://shariffcc.github.io/sandtide/">Website</a> ·
  <a href="#install">Install</a> ·
  <a href="#the-look">The look</a> ·
  <a href="#change-settings-later">Settings</a> ·
  <a href="#login-screen-and-boot-splash">Login &amp; boot</a> ·
  <a href="docs/apps.md">Apps</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

**Sandtide** gives your whole Ubuntu desktop one look: warm paper colors, ink-black text, thin outlines and a solid offset shadow. It has a light and a dark version, and everything switches together when you change GNOME's Light/Dark setting.

One command installs it. You choose what to change, and `./uninstall.sh` puts everything back.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/desktop-dark.png">
    <img src="docs/images/desktop-light.png" alt="A Sandtide desktop: Files, Terminal and Text Editor over the Tide wallpaper, with the desktop clock" width="100%">
  </picture>
</p>
<p align="center"><sub>Real screenshot. See it in <a href="docs/images/desktop-light.png">light</a> or <a href="docs/images/desktop-dark.png">dark</a>.</sub></p>

## The look

**8 accent colors** for buttons, switches, selections and folders.

<p align="center"><img src="docs/images/accents.png" alt="The eight accents: cyan, violet, orange, mint, slate, sun, rose and peri, in light and dark" width="100%"></p>

**Icons** for folders, about 500 apps and 110 file types.

<p align="center"><img src="docs/images/icons.png" alt="Sandtide icons: folders, apps and file types in light and dark" width="100%"></p>

**Cursors** in light and dark.

<p align="center"><img src="docs/images/cursors.png" alt="Every Sandtide cursor in light and dark" width="100%"></p>

**3 wallpapers**, each in light and dark, plus a desktop clock on every monitor.

<p align="center"><img src="docs/images/wallpapers.jpg" alt="The Tide, Stack and Galaxy wallpapers in light and dark" width="100%"></p>

**Boot splash and login screen** (optional).

<p align="center"><img src="docs/images/bootsplash.png" alt="The Sandtide boot splash in light and dark" width="100%"></p>

## What it changes

| Part | What you get |
|---|---|
| Apps and windows | GTK3 and GTK4 (libadwaita) apps, Text Editor and gedit colors |
| Top bar | GNOME Shell: top bar, menus, notifications, overview, aztaskbar dock |
| Icons and cursor | full icon and cursor themes |
| Terminal | Ghostty and GNOME Terminal colors, starship prompt, vim, bat, fzf, btop, eza, htop and more |
| Other apps | Firefox, Chrome, Telegram, KDE/Qt apps, Flatpak apps, VS Code (optional). [Details](docs/apps.md) |
| Desktop | wallpapers, desktop clock, JetBrains Mono font, Hind Siliguri for Bangla text, soft system sounds |
| Login and boot | login screen and boot splash (optional, needs sudo) |

Made for **Ubuntu 24.04, GNOME 46, Wayland**. Other GNOME 46+ systems may work but aren't tested.

## Install

```sh
sudo apt install nodejs sassc
git clone https://github.com/shariffcc/sandtide.git && cd sandtide
./install.sh
```

A menu opens in the terminal:
- **Accent color** and **wallpaper** (`tide`, `stack` or `galaxy`): change them with ← →. The menu takes the accent color as you go.
- **What to change**: move with ↑ ↓ and press Space to tick or untick. Anything unticked stays as it is.
- Press **Enter** to see a summary, then Enter again to install.

That's it. Log out and back in once so the desktop clock appears.

- Everything installs for your user only. The installer doesn't need sudo.
- Every file is backed up before it changes, and `./uninstall.sh` restores them all.
- Anything it can't install (a missing app or tool) is skipped with a note.

<details>
<summary>Install without the menu</summary>

```sh
./install.sh -y                    # use your saved choices (or the defaults)
./install.sh --accent violet       # pick the accent
./install.sh --only gtk,icons      # only some parts: terminal gtk shell icons cursor apps wallpaper fonts sound clock switcher
./install.sh --skip vim,neofetch   # leave some parts out
./install.sh --with vscode         # add VS Code (off by default: it replaces your VS Code theme)
./install.sh --dry-run             # show what would change, change nothing
./install.sh --status              # list every part and whether it's installed
./install.sh --add vscode          # add parts, keep everything else as it is
./install.sh --remove cursor       # remove parts and put back what they changed
```
</details>

## Change settings later

Run `./install.sh` again. The menu remembers your last choices and marks each part as *installed*, *new* or *will be removed*. Untick something that's installed and it's removed, with your own setting put back.

| To change | Do this |
|---|---|
| Light or dark | Settings → Appearance. Everything follows it |
| Accent color | `./install.sh -y --accent mint` |
| Wallpaper | Settings → Appearance → Background |
| Desktop clock (position, size, seconds, date) | `gnome-extensions prefs desktop-clock@sandtide` |
| 12 or 24 hour clock | Settings → System → Date & Time |
| Sound volume | Settings → Sound → Volume Levels → System Sounds |
| Bangla font or font sizes | edit `~/.config/sandtide/config`, then `./install.sh -y --only fonts` |
| See what's installed | `./install.sh --status` |
| Add a part (for example VS Code) | `./install.sh --add vscode`, or tick it in the menu |
| Remove a part (for example the cursor) | `./install.sh --remove cursor`, or untick it in the menu |
| Remove everything | `./uninstall.sh` (it asks first; `--yes` skips the question) |

All saved choices live in `~/.config/sandtide/config`. After editing it, run `./install.sh -y`.

## Login screen and boot splash

These change system files, so they need your password and are kept separate:

```sh
./scripts/system.sh install gdm plymouth     # then reboot
./scripts/system.sh status                   # see what's active
./scripts/system.sh uninstall gdm plymouth   # go back to Ubuntu's
```

They use your current mode. Add `--light` or `--dark` to choose.

> **If the login screen ever breaks:** press Ctrl+Alt+F3, log in, and run
> `sudo update-alternatives --auto gdm-theme.gresource && sudo systemctl restart gdm`

## Good to know

- **Open GTK4 apps** (Files, Settings, Text Editor) keep the old colors after a light/dark switch until you reopen them.
- **Some apps need one manual step:** Chrome and Telegram themes are loaded by hand. See [docs/apps.md](docs/apps.md).
- **Can't be themed:** Snap apps, Electron apps like Discord (they only follow light/dark), and old GTK2 apps.
- **GNOME updates** may break parts of the GTK4 styling, since GNOME doesn't officially support it.
- The prompt uses Nerd Font symbols. Ghostty has them built in; other terminals need a Nerd Font.

More details: [app themes](docs/apps.md) · [how it works and contributing](CONTRIBUTING.md)

## Credits and license

- GTK3 theme based on [adw-gtk3](https://github.com/lassekongo83/adw-gtk3) (LGPL-2.1). Shell theme built from [GNOME Shell](https://gitlab.gnome.org/GNOME/gnome-shell) 46 (GPL-2.0-or-later). Both are included unchanged in `src/`.
- Fonts downloaded by the installer: [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (OFL), [Hind Siliguri](https://fonts.google.com/specimen/Hind+Siliguri) (OFL), [Nerd Fonts](https://www.nerdfonts.com/) symbols (MIT).
- App icons and the Stack wallpaper are simple drawings in Sandtide's style, not official logos. Names and trademarks belong to their owners.

Copyright © 2026 [Shariff](https://shariff.cc). Sandtide is free software, licensed under the [GPL-3.0-or-later](LICENSE).
