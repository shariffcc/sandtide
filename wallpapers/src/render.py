#!/usr/bin/env python3
# Render the Sandtide wallpapers (light + dark pairs) from src/tokens.json.
#
#   python3 -I wallpapers/src/render.py [--accent cyan] [--out themes/wallpapers] [--size 3840x2160]
#
# Flat shapes, ink outline and a hard offset pop shadow, like the rest of the theme.
# Writes <out>/<name>-<design>-<mode>.png and <out>/<name>.xml.in (GNOME background list;
# @DIR@ is replaced with the install folder). Colors come only from the tokens.

import json
import math
import os
import sys

import gi

gi.require_version('GdkPixbuf', '2.0')
from gi.repository import GdkPixbuf  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def arg(k, d):
	a = sys.argv
	return a[a.index('--' + k) + 1] if '--' + k in a else d


T = json.load(open(os.path.join(ROOT, 'src/tokens.json')))
conf = open(os.path.join(ROOT, 'theme.conf')).read()
NAME = next((ln.split('=', 1)[1].strip() for ln in conf.splitlines() if ln.startswith('NAME=')), 'Sandtide')
NAME_LC = NAME.lower()
ACCENT = arg('accent', 'cyan')
OUT = os.path.join(ROOT, arg('out', 'themes/wallpapers'))
W, H = (int(v) for v in arg('size', '3840x2160').split('x'))
if ACCENT not in T['accents']:
	sys.exit(f"unknown accent '{ACCENT}' (choose: {' '.join(T['accents'])})")

K = H / 2160  # all geometry below is in 3840x2160 units
OW = 5 * K  # outline
SX, SY = 9 * K, 15 * K  # pop shadow offset (the site's 1.5px 2.5px, scaled)


class Pen:
	def __init__(self, t, dark):
		self.t = t
		self.dark = dark
		self.ink = t['muted'] if dark else t['edge']
		self.pop = t['line'] if dark else t['pop']

	def solid(self, d, fill):
		return (f'<path d="{d}" fill="{self.pop}" transform="translate({SX:.1f} {SY:.1f})"/>'
			f'<path d="{d}" fill="{fill}" stroke="{self.ink}" stroke-width="{OW:.1f}" stroke-linejoin="round"/>')

	def rect(self, x, y, w, h, r, fill):
		x, y, w, h, r = (v * K for v in (x, y, w, h, r))
		d = (f'M{x + r:.1f} {y:.1f}H{x + w - r:.1f}A{r:.1f} {r:.1f} 0 0 1 {x + w:.1f} {y + r:.1f}V{y + h - r:.1f}'
			f'A{r:.1f} {r:.1f} 0 0 1 {x + w - r:.1f} {y + h:.1f}H{x + r:.1f}A{r:.1f} {r:.1f} 0 0 1 {x:.1f} {y + h - r:.1f}'
			f'V{y + r:.1f}A{r:.1f} {r:.1f} 0 0 1 {x + r:.1f} {y:.1f}Z')
		return self.solid(d, fill)

	def line_seg(self, x0, y0, x1, y1, color):
		return (f'<path d="M{x0 * K:.1f} {y0 * K:.1f}H{x1 * K:.1f}" stroke="{color}" stroke-width="{14 * K:.1f}" '
			f'stroke-linecap="round"/>')

	def disc(self, cx, cy, r, fill):
		cx, cy, r = cx * K, cy * K, r * K
		return self.solid(f'M{cx - r:.1f} {cy:.1f}a{r:.1f} {r:.1f} 0 1 0 {2 * r:.1f} 0a{r:.1f} {r:.1f} 0 1 0 {-2 * r:.1f} 0Z', fill)


def grid(t, step=80):
	s = step * K
	lines = ''.join(f'M{x * s:.1f} 0V{H}' for x in range(1, int(W / s) + 1))
	lines += ''.join(f'M0 {y * s:.1f}H{W}' for y in range(1, int(H / s) + 1))
	return f'<path d="{lines}" stroke="{t["grid"]}" stroke-width="{max(1, 2 * K):.1f}" fill="none"/>'


def wave(base, amp, length, phase=0):
	"""A smooth wave band from the left edge to the right, filled down to the bottom."""
	x = -400 - phase
	d = f'M{x * K:.1f} {base * K:.1f}'
	first = True
	while x < 3840 + 400:
		if first:
			d += f'Q{(x + length / 4) * K:.1f} {(base - amp) * K:.1f} {(x + length / 2) * K:.1f} {base * K:.1f}'
			first = False
		else:
			d += f'T{(x + length / 2) * K:.1f} {base * K:.1f}'
		x += length / 2
	return d + f'V{(2160 + 200) * K:.1f}H{-400 * K:.1f}Z'


def tide(p, t):
	"""Sea bands in the accent ramp, a sand dune and the sun."""
	g = p.disc(2920, 600, 250, t['sun'])
	g += p.rect(560, 380, 520, 120, 60, t['sheet']) + p.rect(820, 560, 360, 100, 50, t['sheet'])
	g += p.solid(wave(1240, 70, 1500, 200), t['ctile'])
	g += p.solid(wave(1420, 80, 1200, 650), t['c1'])
	g += p.solid(wave(1610, 90, 1000, 120), t['c2'])
	# sand: one long dune rising to the right
	dune = (f'M{-200 * K:.1f} {1980 * K:.1f}C{900 * K:.1f} {1700 * K:.1f} {2300 * K:.1f} {2020 * K:.1f} '
		f'{4100 * K:.1f} {1720 * K:.1f}V{2400 * K:.1f}H{-200 * K:.1f}Z')
	g += p.solid(dune, t['sun'])
	return g


# ---- Stack: dev-tool "laptop stickers" -------------------------------------------------
# Each mark is drawn in a 100x100 box. They are simplified geometric marks in the theme's
# colors, not the projects' official logo artwork.

def _mk(p, t):
	ink = p.ink
	dk = t['edge']  # dark ink for marks on light fills (dark mode's pale-sand sun)
	sw = 5

	def path(d, fill='none', stroke=ink, w=sw):
		s = f' stroke="{stroke}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"' if stroke else ''
		return f'<path d="{d}" fill="{fill}"{s}/>'

	def band(d, color, w=9):
		"""Thick colored line with an ink outline."""
		return path(d, stroke=ink, w=w + 2 * sw * 0.8) + path(d, stroke=color, w=w)

	c = lambda r, cx, cy, fill, stroke=ink: f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}"' + (f' stroke="{stroke}" stroke-width="{sw}"' if stroke else '') + '/>'
	S = 'M76 42Q72 34 62 34Q50 34 50 44Q50 52 62 54Q76 56 76 66Q76 76 62 76Q52 76 48 68'
	return {
		'react': ''.join(f'<ellipse cx="50" cy="50" rx="38" ry="14" fill="none" stroke="{t["c3"]}" stroke-width="7" transform="rotate({a} 50 50)"/>' for a in (0, 60, 120))
			+ ''.join(f'<ellipse cx="50" cy="50" rx="38" ry="14" fill="none" stroke="{ink}" stroke-width="2" transform="rotate({a} 50 50)"/>' for a in (0, 60, 120))
			+ c(8, 50, 50, t['c3']),
		'svelte': band('M66 22Q50 12 34 24Q22 34 34 44L64 58Q78 68 66 78Q52 88 34 78', t['rose'], 12),
		'node': path('M50 12L83 31V69L50 88L17 69V31Z', t['m3']) + path('M50 32L66 41V59L50 68L34 59V41Z', t['sheet']),
		'nest': path('M24 78V36L36 18L46 34Q54 30 62 34L72 20L78 40Q84 62 66 78Z', t['rose']) + c(4, 42, 50, ink, None) + c(4, 62, 50, ink, None),
		'express': path('M18 56H44Q44 40 31 40Q18 40 18 56Q18 72 32 72Q40 72 45 66', w=7) + path('M56 42L80 72M80 42L56 72', w=7),
		'typescript': path('M14 14H86V86H14Z', t['peri']) + path('M20 44H44M32 44V76', w=7) + f'<g transform="translate(4 0)">{path(S, w=7)}</g>',
		'javascript': path('M14 14H86V86H14Z', t['sun']) + path('M40 44V66Q40 76 30 76Q24 76 21 70', stroke=dk, w=7) + f'<g transform="translate(4 0)">{path(S, stroke=dk, w=7)}</g>',
		'vue': path('M12 22L50 86L88 22H70L50 56L30 22Z', t['m3']) + path('M30 22L50 56L70 22H58L50 36L42 22Z', t['s2']),
		'angular': path('M50 10L86 23L80 70L50 90L20 70L14 23Z', t['rose']) + path('M36 70L50 30L64 70M41 58H59', stroke=t['sheet'], w=7),
		'tailwind': band('M14 46Q26 30 40 40Q52 50 64 38Q74 28 86 34', t['c2'], 9) + band('M14 70Q26 54 40 64Q52 74 64 62Q74 52 86 58', t['c2'], 9),
		'docker': path('M10 56H86Q84 80 52 82Q20 82 10 56Z', t['peri']) + ''.join(path(f'M{x} {y}h12v12h-{12}Z', t['sheet'], w=3.5) for x, y in ((24, 42), (38, 42), (52, 42), (38, 28), (66, 42))),
		'git': band('M34 22V78M34 64Q34 46 68 46', t['rose'], 6) + c(9, 34, 22, t['sheet']) + c(9, 34, 78, t['sheet']) + c(9, 68, 46, t['sheet']),
		'python': path('M26 50V30Q26 16 44 16H56Q66 16 66 26V44H40Q30 44 30 54V60H26Z', t['peri']) + path('M74 50V70Q74 84 56 84H44Q34 84 34 74V56H60Q70 56 70 46V40H74Z', t['sun']) + c(4, 40, 26, ink, None) + c(4, 60, 74, dk, None),
		'graphql': path('M50 14L81 32V68L50 86L19 68V32Z', 'none', t['v3'], 5) + path('M50 14L81 68H19Z', 'none', t['v3'], 5) + ''.join(c(7, x, y, t['v2']) for x, y in ((50, 14), (81, 32), (81, 68), (50, 86), (19, 68), (19, 32))),
		'vite': path('M14 20L50 88L86 20L50 30Z', t['violet']) + path('M56 14L36 50H52L44 82L66 42H50L58 14Z', t['sun'], w=4),
		'bun': path('M14 62Q14 30 50 30Q86 30 86 62Q86 76 50 76Q14 76 14 62Z', t['sun']) + c(4, 40, 54, dk, None) + c(4, 60, 54, dk, None) + path('M45 62Q50 66 55 62', stroke=dk, w=3.5) + c(5, 32, 62, t['rose'], None) + c(5, 68, 62, t['rose'], None),
		'mongodb': path('M50 10Q78 42 52 90Q22 46 50 10Z', t['m3']) + path('M50 24V86', w=4),
		'redis': ''.join(path(f'M14 {y}L50 {y - 12}L86 {y}L50 {y + 12}Z', t['rose']) for y in (66, 50, 34)),
		'next': c(36, 50, 50, ink) + path('M38 66V34L64 66V34', stroke=t['sheet'], w=6),
		'linux': path('M30 80Q20 56 34 36Q38 16 50 16Q62 16 66 36Q80 56 70 80Z', ink) + path('M38 78Q32 58 42 46H58Q68 58 62 78Z', t['sheet'], None) + c(3.5, 44, 32, t['sheet'], None) + c(3.5, 56, 32, t['sheet'], None) + path('M44 40L50 46L56 40Z', t['sun'], None),
	}


def stack(p, t):
	"""Dev-tool marks as scattered stickers (paper cards, ink outline, pop shadow), clear middle."""
	marks = _mk(p, t)
	# (mark, center x, center y, size, rotation, round sticker?)
	spots = [('react', 420, 380, 340, -10, True), ('svelte', 900, 230, 250, 8, False), ('node', 1420, 420, 260, -6, False),
		('typescript', 2380, 260, 230, 9, False), ('nest', 2860, 430, 270, -8, True), ('docker', 3380, 300, 300, 6, False),
		('javascript', 230, 1000, 230, 7, False), ('vue', 640, 820, 250, -12, True), ('express', 3600, 820, 260, -7, False),
		('tailwind', 3160, 900, 230, 10, True), ('git', 300, 1640, 280, -6, True), ('python', 820, 1880, 300, 9, False),
		('graphql', 1350, 1660, 240, -9, True), ('mongodb', 1880, 1920, 220, 6, False), ('vite', 2460, 1680, 250, -5, False),
		('redis', 2980, 1920, 230, 11, False), ('bun', 3520, 1600, 300, -9, True), ('angular', 1980, 330, 220, -4, False),
		('linux', 3700, 2030, 200, 8, True), ('next', 120, 2030, 180, -10, True)]
	g = ''
	for name, cx, cy, size, rot, rnd in spots:
		s = size * K
		x, y = cx * K - s / 2, cy * K - s / 2
		r = s / 2 if rnd else s * 0.22
		card = (f'M{x + r:.1f} {y:.1f}H{x + s - r:.1f}A{r:.1f} {r:.1f} 0 0 1 {x + s:.1f} {y + r:.1f}V{y + s - r:.1f}'
			f'A{r:.1f} {r:.1f} 0 0 1 {x + s - r:.1f} {y + s:.1f}H{x + r:.1f}A{r:.1f} {r:.1f} 0 0 1 {x:.1f} {y + s - r:.1f}'
			f'V{y + r:.1f}A{r:.1f} {r:.1f} 0 0 1 {x + r:.1f} {y:.1f}Z')
		k = s * 0.68 / 100
		mark = f'<g transform="translate({cx * K - 50 * k:.1f} {cy * K - 50 * k:.1f}) scale({k:.4f})">{marks[name]}</g>'
		g += f'<g transform="rotate({rot} {cx * K:.1f} {cy * K:.1f})">{p.solid(card, t["sheet"])}{mark}</g>'
	return g


# ---- Terminal: a terminal window and an editor card -----------------------------------

def terminal(p, t):
	"""A terminal window in the theme (pills, prompt chip, colored output bars) and an editor behind."""
	ansi = [c['hex'] for c in T['ansi']['dark' if p.dark else 'light']['colors']]
	g = ''

	def window(x, y, w, h, title_fill):
		out = p.rect(x, y, w, h, 34, t['sheet'])
		out += f'<path d="M{(x + 2) * K:.1f} {(y + 84) * K:.1f}H{(x + w - 2) * K:.1f}" stroke="{p.ink}" stroke-width="{OW:.1f}"/>'
		for i, col in enumerate((t['sun'], t['m2'], t['pill-close'])):
			out += p.rect(x + 34 + i * 70, y + 32, 50, 24, 12, col)
		return out

	def bar(x, y, w, col, h=26):
		return f'<rect x="{x * K:.1f}" y="{y * K:.1f}" width="{w * K:.1f}" height="{h * K:.1f}" rx="{h / 2 * K:.1f}" fill="{col}"/>'

	# editor behind, offset up-right
	g += window(1700, 330, 1600, 1000, t['card'])
	for i, (ind, w, col) in enumerate([(0, 380, ansi[5]), (60, 620, ansi[4]), (120, 300, ansi[2]), (120, 520, ansi[6]),
		(60, 200, ansi[5]), (0, 120, ansi[8])]):
		g += bar(1780 + ind, 470 + i * 70, w, col)
	# terminal in front
	tx, ty = 640, 820
	g += window(tx, ty, 1900, 1040, t['card'])
	lines = [[(260, t['c1']), (300, ansi[2])], [(520, ansi[8])], [(420, ansi[4]), (260, ansi[3])], [(640, ansi[8])],
		[(260, t['c1']), (180, ansi[6]), (340, ansi[1])], [(480, ansi[2])], [(260, t['c1']), (40, t['brand'])]]
	for i, segs in enumerate(lines):
		x = tx + 70
		for w, col in segs:
			g += bar(x, ty + 150 + i * 110, w, col, 36 if col == t['c1'] else 28)
			x += w + 30
	return g


# ---- Galaxy: stars, a ringed planet, a crescent moon ----------------------------------

def galaxy(p, t):
	"""Night sky in the theme: dot stars, sparkles, a ringed planet, a moon, a comet, a constellation."""
	import random
	rnd = random.Random(7)  # same sky every time
	star = t['ink'] if p.dark else t['muted']
	g = ''
	for _ in range(260):
		x, y = rnd.uniform(0, 3840), rnd.uniform(0, 2160)
		g += f'<circle cx="{x * K:.1f}" cy="{y * K:.1f}" r="{rnd.choice((2.5, 3.5, 5)) * K:.1f}" fill="{star}" opacity="{rnd.choice((0.35, 0.6, 0.9))}"/>'

	def sparkle(cx, cy, r, fill):
		q = r * 0.28
		d = (f'M{cx * K:.1f} {(cy - r) * K:.1f}Q{(cx + q) * K:.1f} {(cy - q) * K:.1f} {(cx + r) * K:.1f} {cy * K:.1f}'
			f'Q{(cx + q) * K:.1f} {(cy + q) * K:.1f} {cx * K:.1f} {(cy + r) * K:.1f}Q{(cx - q) * K:.1f} {(cy + q) * K:.1f} '
			f'{(cx - r) * K:.1f} {cy * K:.1f}Q{(cx - q) * K:.1f} {(cy - q) * K:.1f} {cx * K:.1f} {(cy - r) * K:.1f}Z')
		return p.solid(d, fill)

	for cx, cy, r, f in ((1500, 300, 60, t['sun']), (3500, 1300, 70, t['c1']), (420, 1150, 50, t['peri']),
		(2350, 1850, 55, t['sun']), (3150, 220, 40, t['violet']), (1100, 1950, 40, t['c1'])):
		g += sparkle(cx, cy, r, f)
	# constellation (top middle-left)
	pts = [(1750, 520), (1900, 420), (2080, 470), (2200, 360), (2350, 430)]
	g += f'<path d="M' + 'L'.join(f'{x * K:.1f} {y * K:.1f}' for x, y in pts) + f'" fill="none" stroke="{star}" stroke-width="{3 * K:.1f}" stroke-dasharray="{12 * K:.1f} {10 * K:.1f}" opacity="0.7"/>'
	for x, y in pts:
		g += p.disc(x, y, 14, t['sheet'])
	# crescent moon (top left): a disc with a bite taken out
	mx, my, mr = 640, 520, 210
	moon = (f'M{(mx) * K:.1f} {(my - mr) * K:.1f}A{mr * K:.1f} {mr * K:.1f} 0 1 0 {(mx + mr * 0.98) * K:.1f} {(my + mr * 0.2) * K:.1f}'
		f'A{mr * 0.8 * K:.1f} {mr * 0.8 * K:.1f} 0 1 1 {mx * K:.1f} {(my - mr) * K:.1f}Z')
	g += p.solid(moon, t['sun'])
	# ringed planet (right): ring behind, planet, front half of the ring
	px, py, pr = 2950, 820, 270

	def ring(front):
		rx, ry = 470, 120
		sweep = f'A{rx * K:.1f} {ry * K:.1f} 0 0 {0 if front else 1} {(px + rx) * K:.1f} {py * K:.1f}'
		d = f'M{(px - rx) * K:.1f} {py * K:.1f}{sweep}'
		w = 34 * K
		return (f'<g transform="rotate(-16 {px * K:.1f} {py * K:.1f})">'
			f'<path d="{d}" fill="none" stroke="{p.ink}" stroke-width="{w + 2 * OW:.1f}" stroke-linecap="round"/>'
			f'<path d="{d}" fill="none" stroke="{t["c1"]}" stroke-width="{w:.1f}" stroke-linecap="round"/></g>')

	g += ring(False) + p.disc(px, py, pr, t['peri'])
	g += f'<path d="M{(px - 200) * K:.1f} {(py - 80) * K:.1f}Q{px * K:.1f} {(py - 130) * K:.1f} {(px + 220) * K:.1f} {(py - 60) * K:.1f}" fill="none" stroke="{p.ink}" stroke-width="{OW:.1f}" opacity="0.5"/>'
	g += ring(True)
	# small planet and its moon (bottom left)
	g += p.disc(780, 1680, 120, t['mint']) + p.disc(980, 1560, 34, t['rose'])
	# comet (bottom right)
	cx, cy = 3300, 1880
	for i, (dx, dy, w) in enumerate(((-300, -150, 10), (-260, -190, 6), (-330, -110, 6))):
		g += f'<path d="M{cx * K:.1f} {cy * K:.1f}l{dx * K:.1f} {dy * K:.1f}" stroke="{t["c2"]}" stroke-width="{w * K:.1f}" stroke-linecap="round" opacity="0.8"/>'
	g += p.disc(cx, cy, 34, t['c1'])
	return g


def minimal(p, t):
	"""Just paper and grid, with a small chip in the corner: room for the desktop clock."""
	return p.rect(3440, 1900, 240, 96, 48, t['c1']) + p.disc(3492, 1948, 22, t['c2'])


DESIGNS = {'tide': ('Tide', tide), 'stack': ('Stack', stack), 'galaxy': ('Galaxy', galaxy), 'terminal': ('Terminal', terminal),
	'minimal': ('Minimal', minimal)}


def render(svg, path):
	ld = GdkPixbuf.PixbufLoader.new_with_type('svg')
	ld.set_size(W, H)
	ld.write(svg.encode())
	ld.close()
	ld.get_pixbuf().savev(path, 'png', ['compression'], ['9'])


def main():
	os.makedirs(OUT, exist_ok=True)
	if not arg('design', None):  # full build: drop images of designs that no longer exist
		for f in os.listdir(OUT):
			if f.startswith(f'{NAME_LC}-') and f.endswith('.png'):
				os.remove(os.path.join(OUT, f))
	xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<!DOCTYPE wallpapers SYSTEM "gnome-wp-list.dtd">',
		f'<!-- {NAME} wallpapers, generated by wallpapers/src/render.py -->', '<wallpapers>']
	only = arg('design', None)
	for key, (label, draw) in DESIGNS.items():
		if only and key not in only.split(','):
			continue
		files = {}
		for mode in ('light', 'dark'):
			t = {**T[mode], **T['accents'][ACCENT][mode]['colors']}
			p = Pen(t, mode == 'dark')
			svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
				f'<rect width="{W}" height="{H}" fill="{t["paper"]}"/>{grid(t)}{draw(p, t)}</svg>')
			f = f'{NAME_LC}-{key}-{mode}.png'
			render(svg, os.path.join(OUT, f))
			files[mode] = (f, t['paper'])
		xml += ['\t<wallpaper deleted="false">', f'\t\t<name>{NAME} {label}</name>',
			f'\t\t<filename>@DIR@/{files["light"][0]}</filename>',
			f'\t\t<filename-dark>@DIR@/{files["dark"][0]}</filename-dark>',
			'\t\t<options>zoom</options>', '\t\t<shade_type>solid</shade_type>',
			f'\t\t<pcolor>{files["light"][1]}</pcolor>', f'\t\t<scolor>{files["dark"][1]}</scolor>',
			'\t</wallpaper>']
		print(f'wrote {OUT}/{NAME_LC}-{key}-{{light,dark}}.png ({W}x{H})')
	xml.append('</wallpapers>')
	with open(os.path.join(OUT, f'{NAME_LC}.xml.in'), 'w') as fh:
		fh.write('\n'.join(xml) + '\n')


if __name__ == '__main__':
	main()
