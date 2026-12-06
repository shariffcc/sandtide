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


def wallpapers(A):
	"""Three designs, light and dark side by side, as a 2x3 grid with labels."""
	t = tok('light')
	tw, th, gap, pad, lab = 600, 338, 28, 36, 40
	W = pad * 2 + tw * 2 + gap
	H = pad + 3 * (lab + th + gap) - gap + pad
	b = f'<rect width="{W}" height="{H}" fill="{t["paper"]}"/><rect width="{W}" height="{H}" fill="url(#grid)"/>'
	defs = grain(t)
	for r, design in enumerate(('tide', 'stack', 'galaxy')):
		y = pad + r * (lab + th + gap)
		for c, mode in enumerate(('light', 'dark')):
			x = pad + c * (tw + gap)
			b += text(x + 2, y + 26, f'{design} · {mode}', 20, t['ink'], 700 if c == 0 else 400)
			defs += f'<clipPath id="w{r}{c}"><rect x="{x}" y="{y + lab}" width="{tw}" height="{th}" rx="12"/></clipPath>'
			b += f'<rect x="{x + 6}" y="{y + lab + 6}" width="{tw}" height="{th}" rx="12" fill="{t["pop"]}"/>'
			b += image(wallpaper(design, mode), x, y + lab, tw, th, f'w{r}{c}')
			b += f'<rect x="{x}" y="{y + lab}" width="{tw}" height="{th}" rx="12" fill="none" stroke="{t["edge"]}" stroke-width="3"/>'
	save(doc(W, H, b, defs), W, H, 'wallpapers.jpg')


def panel(mode, x, y, w, h, title):
	t = tok(mode)
	return card(x, y, w, h, t, fill=t['paper'], shadow=6) + text(x + w - 20, y + 30, title, 16, t['muted'], anchor='end')


def accents(A):
	"""Every accent: its folder and logo, in light (top) and dark (bottom)."""
	W, pad, cell = 1280, 36, 146
	H = pad * 2 + 2 * 220 + 24
	t = tok('light')
	b = f'<rect width="{W}" height="{H}" fill="{t["paper"]}"/><rect width="{W}" height="{H}" fill="url(#grid)"/>'
	for r, mode in enumerate(('light', 'dark')):
		tm = tok(mode)
		y = pad + r * 244
		b += panel(mode, pad, y, W - 2 * pad - 6, 220, mode)
		for i, ac in enumerate(A[mode]['accents']):
			x = pad + 32 + i * cell
			b += place(ac['folder'], x + 10, y + 34, 96)
			b += place(ac['logo'], x + 70, y + 102, 44)
			b += text(x + 58, y + 186, ac['name'], 19, tm['ink'], 700 if ac['name'] == ACCENT else 400, 'middle')
	save(doc(W, H, b, grain(t)), W, H, 'accents.png')


def icons(A):
	"""Folders, apps and file types; light panel on top, dark below."""
	W, pad, sz, step, per = 1280, 36, 60, 72, 16
	n = sum(len(A['light'][k]) for k in ('places', 'apps', 'mimes'))
	ph = 48 + -(-n // per) * step + 20
	H = pad * 2 + 2 * ph + 24
	t = tok('light')
	b = f'<rect width="{W}" height="{H}" fill="{t["paper"]}"/><rect width="{W}" height="{H}" fill="url(#grid)"/>'
	for r, mode in enumerate(('light', 'dark')):
		y0 = pad + r * (ph + 24)
		b += panel(mode, pad, y0, W - 2 * pad - 6, ph, mode)
		items = A[mode]['places'] + A[mode]['apps'] + A[mode]['mimes']
		x0 = pad + (W - 2 * pad - 6 - per * step) // 2 + (step - sz) // 2
		for i, svg in enumerate(items):
			b += place(svg, x0 + (i % per) * step, y0 + 48 + (i // per) * step, sz)
	save(doc(W, H, b, grain(t)), W, H, 'icons.png')


def bootsplash(A):
	"""Plymouth splash mock-up: logo + spinner on paper, light and dark."""
	W, H, pad, gap = 1280, 400, 36, 28
	pw = (W - 2 * pad - gap) // 2 - 6
	t = tok('light')
	b = f'<rect width="{W}" height="{H}" fill="{t["paper"]}"/><rect width="{W}" height="{H}" fill="url(#grid)"/>'
	for c, mode in enumerate(('light', 'dark')):
		tm = tok(mode)
		ink = tm['muted'] if mode == 'dark' else tm['edge']
		x, y, ph = pad + c * (pw + gap), pad, H - 2 * pad - 6
		b += card(x, y, pw, ph, tm, fill=tm['paper'], shadow=6) + text(x + pw - 20, y + 30, mode, 16, tm['muted'], anchor='end')
		lx = x + pw // 2
		b += place(A[mode]['logo'], lx - 56, y + ph * 0.45 - 56, 112)
		cy, r = y + ph * 0.78, 18
		b += f'<circle cx="{lx}" cy="{cy}" r="{r}" fill="none" stroke="{ink}" stroke-width="7"/>'
		b += f'<circle cx="{lx}" cy="{cy}" r="{r}" fill="none" stroke="{tm["line"]}" stroke-width="4.5"/>'
		arc = f'M{lx} {cy - r}A{r} {r} 0 0 1 {lx + r * 0.985:.1f} {cy - r * 0.17:.1f}'
		b += f'<path d="{arc}" fill="none" stroke="{ink}" stroke-width="7" stroke-linecap="round"/>'
		b += f'<path d="{arc}" fill="none" stroke="{tm["c2"]}" stroke-width="4.5" stroke-linecap="round"/>'
	save(doc(W, H, b, grain(t)), W, H, 'bootsplash.png')


def cursors():
	tmp = tempfile.mkdtemp()
	try:
		subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'cursor/src/build.py'), '--accent', ACCENT,
			'--out', tmp, '--sheet', os.path.join(OUT, 'cursors.png')], check=True, stdout=subprocess.DEVNULL)
		print('wrote docs/images/cursors.png')
	finally:
		shutil.rmtree(tmp, ignore_errors=True)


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
	}
	try:
		for k, f in jobs.items():
			if not ONLY or k in ONLY:
				f()
	finally:
		shutil.rmtree(WP, ignore_errors=True)


if __name__ == '__main__':
	main()
