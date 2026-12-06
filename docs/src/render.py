#!/usr/bin/env python3
# Render the README images and the GitHub social preview from src/tokens.json.
#
#   python3 -I docs/src/render.py [--accent cyan] [--only name,name]
#
# Needs node, python3-gi (GdkPixbuf with the SVG loader) and the wallpapers built
# (python3 -I wallpapers/src/render.py; it is run for you if they are missing).
# Writes docs/images/:
#   banner-{light,dark}.png   README header (the README picks one with prefers-color-scheme)
#   social-preview.png        1280x640, upload it by hand: Settings > General > Social preview
#   wallpapers.jpg            the three designs, light and dark
#   accents.png               the eight accents
#   icons.png                 folders, apps and file types, light and dark
#   cursors.png               every cursor, light and dark (cursor/src/build.py --sheet)
#   bootsplash.png            the Plymouth splash, light and dark
#   logo-*.svg, site-*.svg    the Sandtide logo and the shariff.cc mark
# and docs/index.html, the GitHub Pages site.

import base64
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

import gi

gi.require_version('GdkPixbuf', '2.0')
from gi.repository import GdkPixbuf  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'docs', 'images')
WP = os.path.join(ROOT, 'themes', 'wallpapers')
FONT = 'JetBrains Mono'


def arg(k, d):
	a = sys.argv
	return a[a.index('--' + k) + 1] if '--' + k in a else d


ACCENT = arg('accent', 'cyan')
ONLY = set(filter(None, arg('only', '').split(',')))
T = json.load(open(os.path.join(ROOT, 'src/tokens.json')))
conf = open(os.path.join(ROOT, 'theme.conf')).read()
NAME = next((ln.split('=', 1)[1].strip() for ln in conf.splitlines() if ln.startswith('NAME=')), 'Sandtide')
NAME_LC = NAME.lower()
TAGLINE = 'A warm paper-and-ink theme for GNOME'
PARTS = "GTK · Shell · Icons · Cursors · Terminal · Apps · Wallpapers · Sounds"
REPO_URL = 'github.com/shariffcc/sandtide'
SITE_URL = 'www.shariff.cc'
# GitHub mark (octicons mark-github, 16x16), used only to label the repository link
GITHUB_MARK = ('M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94'
	'-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2'
	'-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27'
	' 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07'
	'-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z')


def tok(mode):
	return {**T[mode], **T['accents'][ACCENT][mode]['colors']}


# ---------------- SVG helpers ----------------

def place(svg, x, y, w, h=None):
	"""Nest a standalone SVG at x,y scaled to w x h (keeps its viewBox)."""
	h = h or w
	head = re.match(r'<svg[^>]*>', svg).group(0)
	vb = re.search(r'viewBox="([^"]+)"', head)
	vb = vb.group(1) if vb else '0 0 64 64'
	body = svg[len(head):]
	return f'<svg x="{x}" y="{y}" width="{w}" height="{h}" viewBox="{vb}">{body}'


def image(path, x, y, w, h, clip=None):
	kind = 'jpeg' if path.endswith('.jpg') else 'png'
	data = base64.b64encode(open(path, 'rb').read()).decode()
	c = f' clip-path="url(#{clip})"' if clip else ''
	return (f'<image x="{x}" y="{y}" width="{w}" height="{h}" preserveAspectRatio="xMidYMid slice"{c} '
		f'href="data:image/{kind};base64,{data}"/>')


def card(x, y, w, h, t, r=None, fill=None, sw=3, shadow=8):
	"""Outlined card with the hard pop shadow used across the theme."""
	r = r if r is not None else int(t['radius'].rstrip('px')) + 4
	dark = t['paper'] == T['dark']['paper']  # dark mode outlines in muted, pops in line (as in the theme)
	edge, pop = (t['muted'], t['line']) if dark else (t['edge'], t['pop'])
	return (f'<rect x="{x + shadow}" y="{y + shadow}" width="{w}" height="{h}" rx="{r}" fill="{pop if shadow else "none"}"/>'
		f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill or t["sheet"]}" stroke="{edge}" stroke-width="{sw}"/>')


def links(A, mode, x, y, size, end=None):
	"""GitHub mark + repo URL, then the website mark + URL, on one baseline. With end set,
	the pair is right-aligned to that x instead of starting at x."""
	t = tok(mode)
	adv = size * 0.6  # JetBrains Mono advance width
	icon, gap, sep = size * 1.15, size * 0.45, size * 1.6
	w = 2 * (icon + gap) + (len(REPO_URL) + len(SITE_URL)) * adv + sep
	x = end - w if end is not None else x
	ty = y - icon * 0.82
	out = (f'<svg x="{x}" y="{ty}" width="{icon}" height="{icon}" viewBox="0 0 16 16">'
		f'<path fill="{t["ink"]}" d="{GITHUB_MARK}"/></svg>')
	x += icon + gap
	out += text(x, y, REPO_URL, size, t['ink'], 700)
	x += len(REPO_URL) * adv + sep
	out += place(A[mode]['site'], x, ty, icon)
	x += icon + gap
	return out + text(x, y, SITE_URL, size, t['ink'], 700)


def text(x, y, s, size, fill, weight=400, anchor='start', opacity=1):
	s = s.replace('&', '&amp;').replace('<', '&lt;')
	return (f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" font-weight="{weight}" '
		f'fill="{fill}" text-anchor="{anchor}" opacity="{opacity}">{s}</text>')


def doc(w, h, body, defs=''):
	return (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
		f'width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{defs}</defs>{body}</svg>')


def raster(svg, w, h):
	ld = GdkPixbuf.PixbufLoader.new_with_type('svg')
	ld.set_size(w, h)
	ld.write(svg.encode())
	ld.close()
	return ld.get_pixbuf()


def save(svg, w, h, name, scale=1):
	pb = raster(svg, w * scale, h * scale)
	path = os.path.join(OUT, name)
	if name.endswith('.jpg'):
		pb.savev(path, 'jpeg', ['quality'], ['88'])
	else:
		pb.savev(path, 'png', ['compression'], ['9'])
	print(f'wrote docs/images/{name} ({w * scale}x{h * scale}, {os.path.getsize(path) // 1024} KB)')


def wallpaper(design, mode):
	return os.path.join(WP, f'{NAME_LC}-{design}-{mode}.png')


def grain(t):
	"""The faint paper grid behind every image, as an SVG pattern."""
	return (f'<pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">'
		f'<path d="M32 0H0V32" fill="none" stroke="{t["grid"]}" stroke-width="1"/></pattern>')


# ---------------- images ----------------

def banner(A, mode):
	"""README header: the tide wallpaper with a card holding the logo, name and tagline."""
	t, a = tok(mode), A[mode]
	W, H = 1280, 360
	b = image(wallpaper('tide', mode), 0, 0, W, H)
	cx, cy, cw, ch = 64, 70, 700, 210
	b += card(cx, cy, cw, ch, t)
	b += place(a['logo'], cx + 36, cy + 45, 120)
	b += text(cx + 188, cy + 104, NAME, 64, t['ink'], 700)
	b += text(cx + 190, cy + 142, TAGLINE, 21, t['muted'])
	b += f'<g opacity="0.8">{links(A, mode, 0, H - 22, 15, end=W - 36)}</g>'
	for i, ac in enumerate(a['accents']):
		b += f'<circle cx="{cx + 202 + i * 30}" cy="{cy + 174}" r="10" fill="{ac["colors"]["brand"]}" stroke="{t["edge"]}" stroke-width="2.5"/>'
	save(doc(W, H, b), W, H, f'banner-{mode}.png')


def social(A):
	"""1280x640 GitHub card: light tide on the left, dark on the right, one card in the middle.
	GitHub crops the edges in some places, so everything important sits well inside."""
	tl, td = tok('light'), tok('dark')
	W, H = 1280, 640
	defs = (f'<clipPath id="L"><polygon points="0,0 760,0 520,{H} 0,{H}"/></clipPath>'
		f'<clipPath id="R"><polygon points="760,0 {W},0 {W},{H} 520,{H}"/></clipPath>')
	b = image(wallpaper('tide', 'light'), 0, 0, W, H, 'L') + image(wallpaper('tide', 'dark'), 0, 0, W, H, 'R')
	b += f'<line x1="760" y1="0" x2="520" y2="{H}" stroke="{tl["edge"]}" stroke-width="4"/>'
	cw, ch = 820, 380
	cx, cy = (W - cw) // 2 - 4, (H - ch) // 2 - 10
	b += card(cx, cy, cw, ch, tl, shadow=10, sw=4)
	b += place(A['light']['logo'], cx + 48, cy + 62, 150)
	b += text(cx + 236, cy + 132, NAME, 84, tl['ink'], 700)
	b += text(cx + 240, cy + 176, TAGLINE, 22, tl['muted'])
	for i, ac in enumerate(A['light']['accents']):
		b += f'<circle cx="{cx + 254 + i * 34}" cy="{cy + 222}" r="12" fill="{ac["colors"]["brand"]}" stroke="{tl["edge"]}" stroke-width="3"/>'
	b += text(cx + cw // 2, cy + 280, PARTS, 17, tl['ink'], 500, 'middle')
	b += f'<line x1="{cx + 40}" y1="{cy + 304}" x2="{cx + cw - 40}" y2="{cy + 304}" stroke="{tl["line"]}" stroke-width="2"/>'
	b += links(A, 'light', cx + 48, cy + 344, 20)
	save(doc(W, H, b, defs), W, H, 'social-preview.png')


MODES = ('light', 'dark')


def backdrop(t, W, H):
	return f'<rect width="{W}" height="{H}" fill="{t["paper"]}"/><rect width="{W}" height="{H}" fill="url(#grid)"/>'


def wallpapers(A, modes=MODES, name='wallpapers.jpg'):
	"""The three designs. Both modes: a 2x3 grid (light | dark). One mode: the three in a row."""
	t = tok(modes[0])
	one = len(modes) == 1
	tw, th, gap, pad, lab = (400, 225, 24, 36, 40) if one else (600, 338, 28, 36, 40)
	cols, rows = (3, 1) if one else (2, 3)
	W = pad * 2 + tw * cols + gap * (cols - 1)
	H = pad + rows * (lab + th + gap) - gap + pad
	b = backdrop(t, W, H)
	defs = grain(t)
	cells = ([(d, modes[0]) for d in ('tide', 'stack', 'galaxy')] if one
		else [(d, m) for d in ('tide', 'stack', 'galaxy') for m in MODES])
	for k, (design, mode) in enumerate(cells):
		r, c = divmod(k, cols)
		x, y = pad + c * (tw + gap), pad + r * (lab + th + gap)
		label = design if one else f'{design} · {mode}'
		b += text(x + 2, y + 26, label, 20, t['ink'], 700 if one or c == 0 else 400)
		defs += f'<clipPath id="w{k}"><rect x="{x}" y="{y + lab}" width="{tw}" height="{th}" rx="12"/></clipPath>'
		edge, pop = (t['muted'], t['line']) if t['paper'] == T['dark']['paper'] else (t['edge'], t['pop'])
		b += f'<rect x="{x + 6}" y="{y + lab + 6}" width="{tw}" height="{th}" rx="12" fill="{pop}"/>'
		b += image(wallpaper(design, mode), x, y + lab, tw, th, f'w{k}')
		b += f'<rect x="{x}" y="{y + lab}" width="{tw}" height="{th}" rx="12" fill="none" stroke="{edge}" stroke-width="3"/>'
	save(doc(W, H, b, defs), W, H, name)


def panel(mode, x, y, w, h, title):
	t = tok(mode)
	return card(x, y, w, h, t, fill=t['paper'], shadow=6) + text(x + w - 20, y + 30, title, 16, t['muted'], anchor='end')


def accents(A, modes=MODES, name='accents.png'):
	"""Every accent: its folder and logo. Both modes: light panel on top, dark below."""
	W, pad, cell = 1280, 36, 146
	one = len(modes) == 1
	ph = 220
	H = pad * 2 + (ph - 30 if one else 2 * ph + 24)
	b = backdrop(tok(modes[0]), W, H)
	for r, mode in enumerate(modes):
		tm = tok(mode)
		y = pad + r * 244 - (30 if one else 0)
		if not one:
			b += panel(mode, pad, y, W - 2 * pad - 6, ph, mode)
		for i, ac in enumerate(A[mode]['accents']):
			x = pad + 32 + i * cell
			b += place(ac['folder'], x + 10, y + 34, 96)
			b += place(ac['logo'], x + 70, y + 102, 44)
			b += text(x + 58, y + 186, ac['name'], 19, tm['ink'], 700 if ac['name'] == ACCENT else 400, 'middle')
	save(doc(W, H, b, grain(tok(modes[0]))), W, H, name)


def icons(A, modes=MODES, name='icons.png'):
	"""Folders, apps and file types. Both modes: light panel on top, dark below."""
	W, pad, sz, step, per = 1280, 36, 60, 72, 16
	one = len(modes) == 1
	n = sum(len(A['light'][k]) for k in ('places', 'apps', 'mimes'))
	ph = 48 + -(-n // per) * step + 20
	H = pad * 2 + (ph - 40 if one else 2 * ph + 24)
	b = backdrop(tok(modes[0]), W, H)
	for r, mode in enumerate(modes):
		y0 = pad + r * (ph + 24) - (40 if one else 0)
		if not one:
			b += panel(mode, pad, y0, W - 2 * pad - 6, ph, mode)
		items = A[mode]['places'] + A[mode]['apps'] + A[mode]['mimes']
		x0 = pad + (W - 2 * pad - 6 - per * step) // 2 + (step - sz) // 2
		for i, svg in enumerate(items):
			b += place(svg, x0 + (i % per) * step, y0 + 48 + (i // per) * step, sz)
	save(doc(W, H, b, grain(tok(modes[0]))), W, H, name)


def bootsplash(A, modes=MODES, name='bootsplash.png'):
	"""Plymouth splash mock-up: logo + spinner on paper. Both modes side by side, or one wide."""
	W, H, pad, gap = 1280, 400, 36, 28
	pw = (W - 2 * pad - gap) // 2 - 6 if len(modes) > 1 else W - 2 * pad - 6
	b = backdrop(tok(modes[0]), W, H)
	for c, mode in enumerate(modes):
		tm = tok(mode)
		ink = tm['muted'] if mode == 'dark' else tm['edge']
		x, y, ph = pad + c * (pw + gap), pad, H - 2 * pad - 6
		b += card(x, y, pw, ph, tm, fill=tm['paper'], shadow=6)
		if len(modes) > 1:
			b += text(x + pw - 20, y + 30, mode, 16, tm['muted'], anchor='end')
		lx = x + pw // 2
		b += place(A[mode]['logo'], lx - 56, y + ph * 0.45 - 56, 112)
		cy, r = y + ph * 0.78, 18
		b += f'<circle cx="{lx}" cy="{cy}" r="{r}" fill="none" stroke="{ink}" stroke-width="7"/>'
		b += f'<circle cx="{lx}" cy="{cy}" r="{r}" fill="none" stroke="{tm["line"]}" stroke-width="4.5"/>'
		arc = f'M{lx} {cy - r}A{r} {r} 0 0 1 {lx + r * 0.985:.1f} {cy - r * 0.17:.1f}'
		b += f'<path d="{arc}" fill="none" stroke="{ink}" stroke-width="7" stroke-linecap="round"/>'
		b += f'<path d="{arc}" fill="none" stroke="{tm["c2"]}" stroke-width="4.5" stroke-linecap="round"/>'
	save(doc(W, H, b, grain(tok(modes[0]))), W, H, name)


def site_images(A):
	"""One-mode versions of the gallery images for the website's light/dark switch."""
	os.makedirs(os.path.join(OUT, 'site'), exist_ok=True)
	for mode in MODES:
		accents(A, (mode,), f'site/accents-{mode}.png')
		icons(A, (mode,), f'site/icons-{mode}.png')
		wallpapers(A, (mode,), f'site/wallpapers-{mode}.jpg')
		bootsplash(A, (mode,), f'site/bootsplash-{mode}.png')
	# cursors: the contact sheet has the light band on top and the dark band below
	sheet = GdkPixbuf.Pixbuf.new_from_file(os.path.join(OUT, 'cursors.png'))
	row = 82  # cell height in cursor/src/build.py contact(): 52 + 30
	for k, mode in enumerate(MODES):
		h = row if k == 0 else sheet.get_height() - row
		sheet.new_subpixbuf(0, k * row, sheet.get_width(), h).savev(
			os.path.join(OUT, f'site/cursors-{mode}.png'), 'png', ['compression'], ['9'])
	print('wrote docs/images/site/cursors-{light,dark}.png')


def cursors():
	tmp = tempfile.mkdtemp()
	try:
		subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'cursor/src/build.py'), '--accent', ACCENT,
			'--out', tmp, '--sheet', os.path.join(OUT, 'cursors.png')], check=True, stdout=subprocess.DEVNULL)
		print('wrote docs/images/cursors.png')
	finally:
		shutil.rmtree(tmp, ignore_errors=True)


def site(A):
	"""The GitHub Pages site (docs/index.html): one page, colors from the tokens. A Light/Dark switch
	(starting from the visitor's system setting) swaps the colors and every image to that mode.
	Uses the images in docs/images/ and docs/images/site/, so render those first."""
	def css_vars(mode):
		t = tok(mode)
		dark = mode == 'dark'
		v = {
			'paper': t['paper'], 'sheet': t['sheet'], 'line': t['line'], 'grid': t['grid'],
			'ink': t['ink'], 'muted': t['muted'], 'accent': t['brand'], 'accent-deep': t['cdeep'],
			'focus': t['focus'], 'onaccent': t['onaccent'] if not dark else t['edge'],
			'edge': t['muted'] if dark else t['edge'], 'pop': t['line'] if dark else t['pop'],
		}
		return ' '.join(f'--{k}: {c};' for k, c in v.items())

	for mode in ('light', 'dark'):
		with open(os.path.join(OUT, f'logo-{mode}.svg'), 'w') as f:
			f.write(A[mode]['logo'])
		with open(os.path.join(OUT, f'site-{mode}.svg'), 'w') as f:
			f.write(A[mode]['site'])
	radius = T['light']['radius']
	font = T['light']['font']
	features = [
		('Apps and windows', 'GTK3 and GTK4 (libadwaita) apps, Text Editor and gedit colors.'),
		('Top bar', 'GNOME Shell: top bar, menus, notifications, overview and the dock.'),
		('Icons and cursors', 'Folders, about 500 apps and 110 file types, plus a full cursor set.'),
		('Terminal', 'Ghostty and GNOME Terminal colors, a starship prompt, vim, bat, fzf, btop and more.'),
		('Other apps', 'Firefox, Chrome, Telegram, KDE/Qt apps, Flatpak apps and VS Code (optional).'),
		('Desktop', 'Three wallpapers, a desktop clock on every monitor, and soft system sounds.'),
		('Login and boot', 'A matching login screen and boot splash (optional).'),
		('Light and dark', 'Flip GNOME\'s Light/Dark setting and everything switches together.'),
	]
	cards = '\n'.join(f'      <div class="card"><h3>{h}</h3><p>{d}</p></div>' for h, d in features)
	gallery = [
		('accents', 'png', '8 accent colors', 'The eight accent colors'),
		('icons', 'png', 'Icons', 'Sandtide icons: folders, apps and file types'),
		('cursors', 'png', 'Cursors', 'Every Sandtide cursor'),
		('wallpapers', 'jpg', 'Wallpapers', 'The Tide, Stack and Galaxy wallpapers'),
		('bootsplash', 'png', 'Boot splash', 'The Sandtide boot splash'),
	]

	def swap(light, dark, alt, extra=''):
		"""An image that follows the page's Light/Dark switch."""
		return f'<img src="{light}" data-light="{light}" data-dark="{dark}" alt="{alt}"{extra}>'

	figs = '\n'.join(f'      <figure><figcaption>{c}</figcaption>'
		f'{swap(f"images/site/{n}-light.{x}", f"images/site/{n}-dark.{x}", a, " loading=\"lazy\"")}</figure>'
		for n, x, c, a in gallery)
	repo = 'https://' + REPO_URL
	html = f"""<!DOCTYPE html>
<!-- GENERATED by docs/src/render.py from src/tokens.json. Do not edit by hand. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{NAME}: {TAGLINE}</title>
<meta name="description" content="{NAME} gives your whole Ubuntu GNOME desktop one look, in light and dark: apps, top bar, icons, cursors, terminal, wallpapers, sounds, login screen and boot splash.">
<meta property="og:title" content="{NAME}">
<meta property="og:description" content="{TAGLINE}">
<meta property="og:image" content="images/social-preview.png">
<link rel="icon" href="images/logo-light.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<script>
document.documentElement.dataset.theme = localStorage.getItem('sandtide-theme')
  || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
</script>
<style>
:root {{ {css_vars('light')} --radius: {radius}; color-scheme: light; }}
:root[data-theme="dark"] {{ {css_vars('dark')} color-scheme: dark; }}
* {{ box-sizing: border-box; }}
body {{
  margin: 0; font-family: {font}; color: var(--ink); line-height: 1.6;
  background: var(--paper);
  background-image: linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px);
  background-size: 32px 32px;
}}
main, header, footer {{ max-width: 1080px; margin: 0 auto; padding: 0 24px; }}
a {{ color: inherit; }}
.card, .shot, figure, pre {{
  background: var(--sheet); border: 2px solid var(--edge); border-radius: var(--radius);
  box-shadow: 4px 6px 0 var(--pop);
}}
header {{ display: flex; align-items: center; gap: 24px; padding-top: 64px; flex-wrap: wrap; }}
header img {{ width: 96px; height: 96px; }}
.mode {{ margin-left: auto; display: inline-flex; border: 2px solid var(--edge); border-radius: 999px;
  box-shadow: 3px 4px 0 var(--pop); overflow: hidden; align-self: center; }}
.mode button {{ font: inherit; font-weight: 700; padding: 8px 18px; border: 0; cursor: pointer;
  background: var(--sheet); color: var(--ink); }}
.mode button + button {{ border-left: 2px solid var(--edge); }}
.mode button[aria-pressed="true"] {{ background: var(--accent); color: var(--onaccent); }}
.mode button:focus-visible {{ outline: 3px solid var(--focus); outline-offset: -5px; }}
h1 {{ font-size: clamp(2.6rem, 7vw, 4rem); line-height: 1; margin: 0; }}
.tagline {{ color: var(--muted); margin: 8px 0 0; font-size: 1.1rem; }}
.lead {{ font-size: 1.15rem; max-width: 760px; margin: 32px 0 24px; }}
.buttons {{ display: flex; gap: 14px; flex-wrap: wrap; margin-bottom: 40px; }}
.btn {{
  display: inline-flex; align-items: center; gap: 10px; padding: 10px 20px; font-weight: 700;
  text-decoration: none; border: 2px solid var(--edge); border-radius: 999px; background: var(--sheet);
  box-shadow: 3px 4px 0 var(--pop); transition: transform .12s, box-shadow .12s;
}}
.btn:hover {{ transform: translate(-1px, -1px); box-shadow: 4px 6px 0 var(--pop); }}
.btn:focus-visible {{ outline: 3px solid var(--focus); outline-offset: 3px; }}
.btn.primary {{ background: var(--accent); color: var(--onaccent); }}
.btn svg {{ width: 20px; height: 20px; }}
.shot {{ padding: 0; overflow: hidden; }}
.shot img, figure img {{ display: block; width: 100%; height: auto; }}
h2 {{ font-size: 1.6rem; margin: 72px 0 20px; }}
.grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 20px; }}
.card {{ padding: 18px 20px; }}
.card h3 {{ margin: 0 0 6px; font-size: 1.05rem; }}
.card p {{ margin: 0; color: var(--muted); font-size: .95rem; }}
figure {{ margin: 0 0 28px; padding: 0; overflow: hidden; }}
figcaption {{ padding: 12px 18px; font-weight: 700; border-bottom: 2px solid var(--line); }}
pre {{ padding: 18px 20px; overflow-x: auto; font-size: .95rem; position: relative; }}
code {{ font-family: inherit; }}
.copy {{ position: absolute; top: 12px; right: 12px; font: inherit; font-size: .8rem; cursor: pointer;
  padding: 4px 12px; border: 2px solid var(--edge); border-radius: 999px; background: var(--paper); color: var(--ink); }}
ol {{ padding-left: 1.4em; }}
footer {{ margin-top: 80px; padding-bottom: 48px; display: flex; gap: 24px; flex-wrap: wrap; align-items: center;
  justify-content: space-between; border-top: 2px solid var(--line); padding-top: 24px; color: var(--muted); font-size: .9rem; }}
footer .links {{ display: flex; gap: 20px; flex-wrap: wrap; }}
footer a {{ display: inline-flex; align-items: center; gap: 8px; font-weight: 700; color: var(--ink); text-decoration: none; }}
footer a:hover {{ text-decoration: underline; }}
footer img, footer svg {{ width: 20px; height: 20px; }}
.credits {{ flex-basis: 100%; margin: 0; font-size: .8rem; line-height: 1.7; opacity: .85; }}
.credits a {{ display: inline; font-weight: 500; color: inherit; text-decoration: underline; }}
@media (prefers-reduced-motion: reduce) {{ .btn {{ transition: none; }} }}
</style>
</head>
<body>
<header>
  {swap('images/logo-light.svg', 'images/logo-dark.svg', '')}
  <div>
    <h1>{NAME}</h1>
    <p class="tagline">{TAGLINE}</p>
  </div>
  <div class="mode" role="group" aria-label="Color mode">
    <button type="button" data-mode="light">Light</button><button type="button" data-mode="dark">Dark</button>
  </div>
</header>
<main>
  <p class="lead">{NAME} gives your whole Ubuntu desktop one look: warm paper colors, ink-black text, thin outlines and a solid offset shadow. It has a light and a dark version, and everything switches together.</p>
  <div class="buttons">
    <a class="btn primary" href="#install">Install</a>
    <a class="btn" href="{repo}"><svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="{GITHUB_MARK}"/></svg>View on GitHub</a>
  </div>
  <div class="shot">
    {swap('images/desktop-light.png', 'images/desktop-dark.png', f'A {NAME} desktop: Files, Terminal and Text Editor over the Tide wallpaper, with the desktop clock')}
  </div>

  <h2>What it changes</h2>
  <div class="grid">
{cards}
  </div>

  <h2>The look</h2>
{figs}

  <h2 id="install">Install</h2>
  <p>For Ubuntu 24.04 with GNOME 46. Run these in a terminal:</p>
  <pre><button class="copy" type="button">Copy</button><code>sudo apt install nodejs sassc
git clone {repo}.git && cd {NAME_LC}
./install.sh</code></pre>
  <ol>
    <li>Pick an <strong>accent color</strong>.</li>
    <li>Untick anything you want to <strong>keep as it is</strong>.</li>
    <li>Pick a <strong>wallpaper</strong>.</li>
  </ol>
  <p>Log out and back in once. Everything installs for your user only, and <code>./uninstall.sh</code> puts it all back.
  More in the <a href="{repo}#readme">README</a>.</p>
</main>
<footer>
  <span>Copyright &copy; 2026 <a href="https://shariff.cc">Shariff</a> &middot; GPL-3.0-or-later</span>
  <span class="links">
    <a href="{repo}"><svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="{GITHUB_MARK}"/></svg>{REPO_URL}</a>
    <a href="https://shariff.cc">{swap('images/site-light.svg', 'images/site-dark.svg', '')}{SITE_URL}</a>
  </span>
  <p class="credits">Built on <a href="https://github.com/lassekongo83/adw-gtk3">adw-gtk3</a> (LGPL-2.1) and
  <a href="https://gitlab.gnome.org/GNOME/gnome-shell">GNOME Shell</a> (GPL-2.0-or-later).
  Fonts: JetBrains Mono and Hind Siliguri (OFL), Nerd Fonts symbols (MIT), downloaded by the installer.
  App icons are simple drawings in {NAME}'s style; names and logos belong to their owners.
  {NAME} is free software under the <a href="{repo}/blob/main/LICENSE">GPL-3.0-or-later</a>.</p>
</footer>
<script>
const buttons = document.querySelectorAll('.mode button');
function setMode(mode, save) {{
  document.documentElement.dataset.theme = mode;
  for (const img of document.querySelectorAll('img[data-light]')) img.src = img.dataset[mode];
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  if (save) localStorage.setItem('sandtide-theme', mode);
}}
for (const b of buttons) b.addEventListener('click', () => setMode(b.dataset.mode, true));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {{
  if (!localStorage.getItem('sandtide-theme')) setMode(e.matches ? 'dark' : 'light', false);
}});
setMode(document.documentElement.dataset.theme, false);
document.querySelector('.copy').addEventListener('click', async (e) => {{
  await navigator.clipboard.writeText(document.querySelector('pre code').textContent);
  e.target.textContent = 'Copied';
  setTimeout(() => (e.target.textContent = 'Copy'), 1500);
}});
</script>
</body>
</html>
"""
	with open(os.path.join(ROOT, 'docs', 'index.html'), 'w') as f:
		f.write(html)
	open(os.path.join(ROOT, 'docs', '.nojekyll'), 'w').close()
	print('wrote docs/index.html (GitHub Pages)')


def main():
	if ACCENT not in T['accents']:
		sys.exit(f"unknown accent '{ACCENT}' (choose: {' '.join(T['accents'])})")
	# wallpapers in this accent, at README size, into a temp dir (themes/wallpapers may hold another accent)
	global WP
	WP = tempfile.mkdtemp()
	subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'wallpapers/src/render.py'), '--accent', ACCENT,
		'--out', WP, '--size', '1920x1080'], check=True, stdout=subprocess.DEVNULL)
	A = json.loads(subprocess.run(['node', os.path.join(ROOT, 'docs/src/assets.mjs'), ACCENT],
		check=True, capture_output=True, text=True).stdout)
	os.makedirs(OUT, exist_ok=True)
	jobs = {
		'banner': lambda: (banner(A, 'light'), banner(A, 'dark')),
		'social': lambda: social(A),
		'wallpapers': lambda: wallpapers(A),
		'accents': lambda: accents(A),
		'icons': lambda: icons(A),
		'bootsplash': lambda: bootsplash(A),
		'cursors': cursors,
		'site': lambda: (site_images(A), site(A)),
	}
	try:
		for k, f in jobs.items():
			if not ONLY or k in ONLY:
				f()
	finally:
		shutil.rmtree(WP, ignore_errors=True)


if __name__ == '__main__':
	main()
