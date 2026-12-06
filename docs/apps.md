# App themes

The installer's `apps` part themes these apps. Untick any of them in the menu, or remove one later with `./install.sh --remove chrome`.

| App | Automatic? | What you do |
|---|---|---|
| Firefox | yes, follows light/dark | restart Firefox |
| Flatpak apps (Bottles, Lutris…) | yes | restart open Flatpak apps |
| KDE/Qt apps (Filelight, Kdenlive) | colors yes, follows light/dark | Kdenlive: pick Sandtide once (see below) |
| Chrome | no | load the theme once (see below) |
| Telegram | no | load the themes once (see below) |
| VS Code | optional, you choose | tick it in the menu, or `./install.sh --add vscode` |

## Chrome

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked**.
4. In the file window press **Ctrl+L**, type `~/.local/share/sandtide/chrome/Sandtide-Light` (or `Sandtide-Dark`) and click **Select**.

Chrome keeps one theme at a time and doesn't switch it with light/dark, so pick the one you like.

## Telegram

1. Open **Settings → Chat Settings → Choose from file**.
2. Press **Ctrl+L** and type `~/.local/share/sandtide/telegram/Sandtide-Light.tdesktop-theme`, then **Keep changes**.
3. Turn on **Night mode** in the menu and do the same with `Sandtide-Dark.tdesktop-theme`.

Telegram now switches between the two when you turn night mode on or off. If the file window hides `.local`, press **Ctrl+H**.

## Firefox

The installer adds `userChrome.css` and `userContent.css` to your profile and turns on the setting Firefox needs to read them. Restart Firefox.

If Firefox stays dark in light mode, open `about:config`, search `ui.systemUsesDarkTheme` and reset it.

The styling uses Firefox 161's internal names, so a big Firefox update may need a Sandtide update.

## KDE/Qt apps

Colors are written to `~/.config/kdeglobals` and switch with light/dark. KDE Flatpak apps read them too.

- **Kdenlive:** Settings → Color Theme → Sandtide (once).
- **Kvantum** (optional, for widget shapes): `sudo apt install qt5-style-kvantum qt6-style-kvantum`, pick Sandtide in Kvantum Manager, and set `QT_STYLE_OVERRIDE=kvantum`. Kvantum doesn't switch with light/dark.

## VS Code

Off by default, because it replaces your current VS Code theme. You can turn it on or off at any time:

- **While installing:** tick **VS Code theme** in the menu.
- **Later:** `./install.sh --add vscode` to add it, `./install.sh --remove vscode` to remove it. Unticking it in the menu removes it too.

It installs the Sandtide extension in your current accent and sets VS Code to follow GNOME's light/dark setting. Turning it off removes the extension and puts your own theme settings back. Only the default profile is changed. With Settings Sync on, the change reaches your other machines too. Reload open VS Code windows after either step.

## Apps that can't be themed

- **Snap apps** don't read themes from your home folder.
- **Electron apps** (Discord, WhatsApp, Slack) only follow light/dark.
- **Flutter apps** (LocalSend) and AnyDesk ignore GTK themes.
- **GTK2 apps** (for example GIMP 2.10) can't use the theme.
