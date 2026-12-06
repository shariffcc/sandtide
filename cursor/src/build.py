#!/usr/bin/env python3
# Build the Sandtide cursor themes (light + dark) from src/tokens.json.
#
#   python3 cursor/src/build.py [--accent cyan] [--out themes/cursors] [--sheet file.png]
#
# Every cursor is drawn as SVG on a 24-unit canvas (paper fill, ink outline, hard offset
# "pop" shadow, like the icons), rasterized with GdkPixbuf (librsvg) at 24/32/48/64/96 px and
# written as Xcursor files directly, so xcursorgen/inkscape are not needed.
# Colors come only from the generated tokens. Needs python3-gi with GdkPixbuf.

import json
import math
import os
import struct
import sys

import gi

gi.require_version('GdkPixbuf', '2.0')
from gi.repository import GdkPixbuf  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SIZES = [24, 32, 48, 64, 96]
FRAMES = 12  # animated cursors (wait, progress)
DELAY = 60  # ms per frame


def arg(k, d):
	a = sys.argv
	return a[a.index('--' + k) + 1] if '--' + k in a else d


T = json.load(open(os.path.join(ROOT, 'src/tokens.json')))
conf = open(os.path.join(ROOT, 'theme.conf')).read()
NAME = next((ln.split('=', 1)[1].strip() for ln in conf.splitlines() if ln.startswith('NAME=')), 'Sandtide')
ACCENT = arg('accent', 'cyan')
OUT = os.path.join(ROOT, arg('out', 'themes/cursors'))
if ACCENT not in T['accents']:
	sys.exit(f"unknown accent '{ACCENT}' (choose: {' '.join(T['accents'])})")

OW = 1.25  # outline width (24-unit canvas = 1px at 24 px)
SX, SY = 0.9, 1.3  # pop shadow offset


class Pen:
	"""SVG snippets in the current mode's colors."""

	def __init__(self, t, dark):
		self.t = t
		self.fill = t['sheet']
		self.ink = t['ink'] if dark else t['edge']
		self.pop = t['pop']

	def on(self, fill):
		"""Ink for lines drawn on <fill>: dark on light fills (dark mode's pale sand), else the ink."""
		n = int(fill[1:7], 16)
		lum = sum(w * ((v / 255) / 12.92 if v / 255 <= 0.03928 else (((v / 255) + 0.055) / 1.055) ** 2.4)
			for w, v in zip((0.2126, 0.7152, 0.0722), ((n >> 16) & 255, (n >> 8) & 255, n & 255)))
		return self.t['edge'] if lum > 0.35 else self.ink

	def solid(self, d, fill=None, tr=''):
		"""Silhouette: shadow + fill + ink outline."""
		g = f' transform="{tr}"' if tr else ''
		return (
			f'<g{g}><path d="{d}" fill="{self.pop}" stroke="{self.pop}" stroke-width="{OW}" stroke-linejoin="round" transform="translate({SX} {SY})"/>'
			f'<path d="{d}" fill="{fill or self.fill}" stroke="{self.ink}" stroke-width="{OW}" stroke-linejoin="round"/></g>'
		)

	def stroke(self, d, w, fill=None, tr='', shadow=True):
		"""Thick line with an ink outline: shadow, ink at w + 2*OW, fill color at w."""
		g = f' transform="{tr}"' if tr else ''
		c = 'stroke-linecap="round" stroke-linejoin="round" fill="none"'
		s = f'<path d="{d}" {c} stroke="{self.pop}" stroke-width="{w + 2 * OW}" transform="translate({SX} {SY})"/>' if shadow else ''
		return (
			f'<g{g}>{s}<path d="{d}" {c} stroke="{self.ink}" stroke-width="{w + 2 * OW}"/>'
			f'<path d="{d}" {c} stroke="{fill or self.fill}" stroke-width="{w}"/></g>'
		)

	def line(self, d, w=1.2, color=None):
		return f'<path d="{d}" fill="none" stroke="{color or self.ink}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'

	def dot(self, cx, cy, r, color=None):
		return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{color or self.ink}"/>'

	def disc(self, cx, cy, r, fill=None):
		return self.solid(f'M{cx - r} {cy}a{r} {r} 0 1 0 {2 * r} 0a{r} {r} 0 1 0 {-2 * r} 0Z', fill)


# ---- shapes (24-unit canvas) ----
ARROW = 'M4.5 2.6V18.4L8.4 14.7L10.9 20.4L13.5 19.2L11 13.6H16.4Z'
HAND_POINT = ('M8 13.2V4.6a1.3 1.3 0 0 1 2.6 0V11.4V10a1.3 1.3 0 0 1 2.6 0V11.4V10.6a1.3 1.3 0 0 1 2.6 0V11.8'
	'V11.6a1.3 1.3 0 0 1 2.6 0V15.6q0 5.4-5.4 5.4h-1.6q-2.4 0-3.9-2L5.2 14.6a1.4 1.4 0 0 1 2.2-1.8Z')
HAND_OPEN = ('M7.6 13V7.2a1.3 1.3 0 0 1 2.6 0V11V5.2a1.3 1.3 0 0 1 2.6 0V11V5.6a1.3 1.3 0 0 1 2.6 0V11.4'
	'V7.6a1.3 1.3 0 0 1 2.6 0V15.4q0 5.6-5.6 5.6h-1.4q-2.4 0-3.9-2L4.8 14.5a1.4 1.4 0 0 1 2.2-1.8Z')
HAND_FIST = ('M7.6 13.4V10.6a1.3 1.3 0 0 1 2.6 0V12V9.6a1.3 1.3 0 0 1 2.6 0V12V9.8a1.3 1.3 0 0 1 2.6 0V12.2'
	'V10.6a1.3 1.3 0 0 1 2.6 0V15.6q0 5.4-5.6 5.4h-1.4q-2.4 0-3.9-2L5.2 15.2a1.4 1.4 0 0 1 2.2-1.8Z')
DOUBLE = 'M12 2.8L16.6 8H13.6V16H16.6L12 21.2L7.4 16H10.4V8H7.4Z'
SINGLE = 'M12 6.4L16.6 11.6H13.6V20.4H10.4V11.6H7.4Z'
IBEAM = 'M9.4 4.6Q12 4.6 12 6.8Q12 4.6 14.6 4.6M12 6.8V17.2M9.4 19.4Q12 19.4 12 17.2Q12 19.4 14.6 19.4'


def four_way(head=True, shaft=True):
	"""Four arrowheads around the center, optionally joined by a cross shaft."""
	pts = []
	for k in range(4):
		a = k * math.pi / 2

		def p(x, y):
			c, s = math.cos(a), math.sin(a)
			return (12 + x * c - y * s, 12 + x * s + y * c)

		# arm pointing up (-y), drawn clockwise
		arm = [(-1.3, -6.2), (-3.4, -6.2), (0, -10), (3.4, -6.2), (1.3, -6.2)] if shaft else []
		pts += [p(*q) for q in arm]
	if shaft:
		# insert the inner corners between arms
		out = []
		for k in range(4):
			out += pts[k * 5:(k + 1) * 5]
			a = (k + 0.5) * math.pi / 2
			out.append((12 + 1.3 * math.sqrt(2) * math.sin(a), 12 - 1.3 * math.sqrt(2) * math.cos(a)))
		return 'M' + 'L'.join(f'{x:.2f} {y:.2f}' for x, y in out) + 'Z'
	heads = ''
	for k in range(4):
		a = k * math.pi / 2
		c, s = math.cos(a), math.sin(a)
		q = [(-3.6, -5.8), (0, -10), (3.6, -5.8)]
		heads += 'M' + 'L'.join(f'{12 + x * c - y * s:.2f} {12 + x * s + y * c:.2f}' for x, y in q) + 'Z'
	return heads


def spinner(p, cx, cy, r, frame, w):
	"""Disc with an accent arc; frame rotates the arc."""
	a0 = frame * 360 / FRAMES
	rr = r - w / 2 - 0.5

	def pt(deg):
		t = math.radians(deg - 90)
		return cx + rr * math.cos(t), cy + rr * math.sin(t)

	x0, y0 = pt(a0)
	x1, y1 = pt(a0 + 120)
	arc = f'M{x0:.2f} {y0:.2f}A{rr} {rr} 0 0 1 {x1:.2f} {y1:.2f}'
	ring = f'<circle cx="{cx}" cy="{cy}" r="{rr}" fill="none" stroke="{p.t["line"]}" stroke-width="{w}"/>'
	return p.disc(cx, cy, r) + ring + p.line(arc, w, p.t['c2'])


def badge(p, fill, glyph):
	"""Arrow with a small round badge at its lower right."""
	return p.solid(ARROW) + p.disc(18, 17.6, 4.4, fill) + glyph


def resize_single(p, rot):
	return f'<g transform="rotate({rot} 12 12)">' + p.solid(SINGLE) + p.solid('M5 2.6H19V5H5Z') + '</g>'


def resize_corner(p, rot):
	# arrow pointing to the top-left corner + an L bracket; rot turns it to the other corners
	return (f'<g transform="rotate({rot} 12 12)">'
		+ p.solid(SINGLE, tr='rotate(-45 12 12) translate(0 1.2)')
		+ p.stroke('M4.2 11.6V4.2H11.6', 1.4) + '</g>')


def magnifier(p, sign):
	g = p.stroke('M14.6 14.6L19.6 19.6', 2.2) + p.disc(10, 10, 6.4)
	g += p.line('M7.2 10H12.8', 1.5)
	if sign == '+':
		g += p.line('M10 7.2V12.8', 1.5)
	return g


QUESTION = 'M16.6 16.3q0-1.7 1.5-1.7q1.5 0 1.5 1.4q0 1-1.4 1.6v0.5'
PLUS_SMALL = 'M18 15.4V19.8M15.8 17.6H20.2'
LINK = 'M16.1 18.8q0.2-2.6 2.9-2.6M18 14.9L19.6 16.2L18.4 17.8'


def cursors(p):
	"""name -> (frames: list of svg body, hotspot in 24 units)."""
	t = p.t
	c = {
		'default': (p.solid(ARROW), (4.5, 2.7)),
		'pointer': (p.solid(HAND_POINT), (9.3, 3.3)),
		'grab': (p.solid(HAND_OPEN), (12, 10)),
		'grabbing': (p.solid(HAND_FIST), (12, 12)),
		'text': (p.stroke(IBEAM, 1.3), (12, 12)),
		'vertical-text': (p.stroke(IBEAM, 1.3, tr='rotate(90 12 12)'), (12, 12)),
		'crosshair': (p.stroke('M12 3V9.4M12 14.6V21M3 12H9.4M14.6 12H21', 1.2) + p.dot(12, 12, 1.1), (12, 12)),
		'cell': (p.solid('M10 4H14V10H20V14H14V20H10V14H4V10H10Z'), (12, 12)),
		'move': (p.solid(four_way()), (12, 12)),
		'all-scroll': (p.solid(four_way(shaft=False)) + p.disc(12, 12, 1.9), (12, 12)),
		'ns-resize': (p.solid(DOUBLE), (12, 12)),
		'ew-resize': (p.solid(DOUBLE, tr='rotate(90 12 12)'), (12, 12)),
		'nwse-resize': (p.solid(DOUBLE, tr='rotate(-45 12 12)'), (12, 12)),
		'nesw-resize': (p.solid(DOUBLE, tr='rotate(45 12 12)'), (12, 12)),
		'row-resize': (p.solid('M3.6 10.6H20.4V13.4H3.6Z') + p.solid('M12 2.4L16 7.4H13.4V9H10.6V7.4H8Z')
			+ p.solid('M12 21.6L16 16.6H13.4V15H10.6V16.6H8Z'), (12, 12)),
		'not-allowed': (
			f'<g transform="translate({SX} {SY})">' + p.line('M3.8 12a8.2 8.2 0 1 0 16.4 0a8.2 8.2 0 1 0-16.4 0ZM6.3 6.3L17.7 17.7', 2.6 + 2 * OW, p.pop) + '</g>'
			+ p.line('M3.8 12a8.2 8.2 0 1 0 16.4 0a8.2 8.2 0 1 0-16.4 0ZM6.3 6.3L17.7 17.7', 2.6 + 2 * OW)
			+ p.line('M3.8 12a8.2 8.2 0 1 0 16.4 0a8.2 8.2 0 1 0-16.4 0ZM6.3 6.3L17.7 17.7', 2.6, t['rose']), (12, 12)),
		'help': (badge(p, t['sun'], p.line(QUESTION, 1.3, p.on(t['sun'])) + p.dot(18.1, 19.9, 0.75, p.on(t['sun']))), (4.5, 2.7)),
		'copy': (badge(p, t['m2'], p.line(PLUS_SMALL, 1.4)), (4.5, 2.7)),
		'alias': (badge(p, t['peri'], p.line(LINK, 1.3)), (4.5, 2.7)),
		'no-drop': (badge(p, t['rose'], p.line('M15.6 15.2L20.4 20M20.4 15.2L15.6 20', 1.4)), (4.5, 2.7)),
		'context-menu': (p.solid(ARROW) + p.solid('M14.4 13.4H21.6V21.4H14.4Z')
			+ p.line('M16 15.9H20M16 17.9H20M16 19.9H18.4', 1.1), (4.5, 2.7)),
		'zoom-in': (magnifier(p, '+'), (10, 10)),
		'zoom-out': (magnifier(p, '-'), (10, 10)),
		'pencil': (p.solid('M5 19L6 14.6L15.6 5Q16.4 4.2 17.2 5L19 6.8Q19.8 7.6 19 8.4L9.4 18Z', t['sun'])
			+ p.line('M6 14.6L9.4 18M14 6.6L17.4 10', 1.1, p.on(t['sun'])), (5, 19)),
	}
	c['col-resize'] = (f'<g transform="rotate(90 12 12)">{c["row-resize"][0]}</g>', (12, 12))
	for n, rot in (('n', 0), ('e', 90), ('s', 180), ('w', 270)):
		c[f'{n}-resize'] = (resize_single(p, rot), (12, 12))
	for n, rot in (('nw', 0), ('ne', 90), ('se', 180), ('sw', 270)):
		c[f'{n}-resize'] = (resize_corner(p, rot), (12, 12))
	out = {k: ([v[0]], v[1]) for k, v in c.items()}
	out['wait'] = ([spinner(p, 12, 12, 8.4, f, 2.4) for f in range(FRAMES)], (12, 12))
	out['progress'] = ([p.solid(ARROW) + spinner(p, 17.6, 17.4, 5, f, 1.7) for f in range(FRAMES)], (4.5, 2.7))
	return out


# X11 / Qt / CSS names that should load each cursor. Hash names are what Qt and older
# toolkits ask for; unknown names are harmless.
ALIASES = {
	'default': 'arrow left_ptr top_left_arrow left_arrow dnd-move',
	'pointer': 'hand2 hand pointing_hand e29285e634086352946a0e7090d73106 9d800788f1b08800ae810202380a0822',
	'grab': 'openhand hand1 5aca4d189052212118709018842178c0 9141b49c8149039304290b508d208c40',
	'grabbing': 'closedhand dnd-none 208530c400c041818281048008011002 fcf21c00b30f7e3f83fe0dfd12e71cff',
	'text': 'xterm ibeam',
	'vertical-text': '048008013003cff3c00c801001200000',
	'wait': 'watch',
	'progress': 'left_ptr_watch half-busy 00000000000000020006000e7e9ffc3f 08e8e1c95fe2fc01f976f1e063a24ccd 3ecb610c1bf2410f44200f48c40d3599',
	'help': 'question_arrow whats_this left_ptr_help 5c6cd98b3f3ebcb1f9c7f1c204630408 d9ce0ab605698f320427677b458ad60b',
	'crosshair': 'cross tcross cross_reverse diamond_cross',
	'cell': 'plus',
	'move': 'fleur size_all 4498f0e0c1937ffe01fd06f973665830 9081237383d90e509aa00f00170e968f',
	'not-allowed': 'crossed_circle forbidden circle X_cursor pirate 03b6e0fcb3499374a867c041f52298f0',
	'no-drop': 'dnd-no-drop',
	'copy': 'dnd-copy 1081e37283d90000800003c07f3ef6bf 6407b0e94181790501fd1e167b474872 b66166c04f8c3109214a4fbd64a50fc8',
	'alias': 'dnd-link link 0876e1c15ff2fc01f906f1c363074c0f 3085a0e285430894940527032f8b26df 640fb0e74195791501fd1ed57b41487f a2a266d0498c3104214a47bd64ab0fc8',
	'ns-resize': 'sb_v_double_arrow v_double_arrow size_ver double_arrow 00008160000006810000408080010102',
	'ew-resize': 'sb_h_double_arrow h_double_arrow size_hor 028006030e0e7ebffc7f7070c0600140',
	'nwse-resize': 'bd_double_arrow size_fdiag c7088f0f3e6c8088236ef8e1e3e70000',
	'nesw-resize': 'fd_double_arrow size_bdiag fcf1c3c7cd4491d801f1e1c78f100000',
	'col-resize': 'split_h 14fef782d02440884392942c11205230',
	'row-resize': 'split_v 2870a09082c103050810ffdffffe0204',
	'n-resize': 'top_side', 's-resize': 'bottom_side', 'e-resize': 'right_side', 'w-resize': 'left_side',
	'nw-resize': 'top_left_corner', 'ne-resize': 'top_right_corner',
	'se-resize': 'bottom_right_corner', 'sw-resize': 'bottom_left_corner',
	'zoom-in': 'zoom_in', 'zoom-out': 'zoom_out',
	'pencil': 'draft',
}


def raster(body, px):
	svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">{body}</svg>'
	ld = GdkPixbuf.PixbufLoader.new_with_type('svg')
	ld.set_size(px, px)
	ld.write(svg.encode())
	ld.close()
	pb = ld.get_pixbuf()
	if not pb.get_has_alpha():
		pb = pb.add_alpha(False, 0, 0, 0)
	return pb


def argb(pb):
	"""Pixbuf (straight RGBA) -> Xcursor pixels (premultiplied ARGB32, little endian)."""
	w, h, rs, n = pb.get_width(), pb.get_height(), pb.get_rowstride(), pb.get_n_channels()
	src = pb.get_pixels()
	out = bytearray(w * h * 4)
	o = 0
	for y in range(h):
		row = y * rs
		for x in range(w):
			i = row + x * n
			r, g, b, a = src[i], src[i + 1], src[i + 2], src[i + 3]
			out[o] = b * a // 255
			out[o + 1] = g * a // 255
			out[o + 2] = r * a // 255
			out[o + 3] = a
			o += 4
	return bytes(out)


def xcursor(frames, hot):
	"""frames: svg bodies; hot: hotspot in 24 units. Returns the Xcursor file bytes."""
	imgs = []
	for px in SIZES:
		k = px / 24
		xh, yh = min(px - 1, int(hot[0] * k)), min(px - 1, int(hot[1] * k))
		delay = DELAY if len(frames) > 1 else 0
		for body in frames:
			pb = raster(body, px)
			imgs.append((px, struct.pack('<9I', 36, 0xFFFD0002, px, 1, px, px, xh, yh, delay) + argb(pb)))
	head = struct.pack('<4sIII', b'Xcur', 16, 0x10000, len(imgs))
	pos = 16 + 12 * len(imgs)
	toc, data = b'', b''
	for px, chunk in imgs:
		toc += struct.pack('<III', 0xFFFD0002, px, pos + len(data))
		data += chunk
	return head + toc + data


def build():
	sheet = []
	for mode in ('light', 'dark'):
		Mode = mode.capitalize()
		t = {**T[mode], **T['accents'][ACCENT][mode]['colors']}
		p = Pen(t, mode == 'dark')
		name = f'{NAME}-Cursor-{Mode}'
		d = os.path.join(OUT, name)
		cdir = os.path.join(d, 'cursors')
		if os.path.isdir(cdir):
			for f in os.listdir(cdir):
				os.remove(os.path.join(cdir, f))
		os.makedirs(cdir, exist_ok=True)
		cs = cursors(p)
		for cname, (frames, hot) in cs.items():
			with open(os.path.join(cdir, cname), 'wb') as f:
				f.write(xcursor(frames, hot))
			for a in ALIASES.get(cname, '').split():
				os.symlink(cname, os.path.join(cdir, a))
		with open(os.path.join(d, 'index.theme'), 'w') as f:
			f.write(f'[Icon Theme]\nName={name}\nComment={NAME} {mode} cursors (ink outline, pop shadow)\nInherits=Adwaita\n')
		print(f'wrote {d} ({len(cs)} cursors, {sum(len(ALIASES.get(c, "").split()) for c in cs)} aliases)')
		sheet.append((mode, t, cs))
	out = arg('sheet', None)
	if out:
		contact(sheet, out)


def contact(sheet, path):
	"""Contact sheet: every cursor at 48 and 24 px, light band on light paper, dark on dark."""
	names = list(sheet[0][2])
	cell, row = 52, 52 + 30
	W, H = cell * len(names) + 8, row * len(sheet) + 8
	canvas = GdkPixbuf.Pixbuf.new(GdkPixbuf.Colorspace.RGB, True, 8, W, H)
	for mi, (mode, t, cs) in enumerate(sheet):
		canvas.new_subpixbuf(0, mi * row, W, row + (8 if mi else 0)).fill(int(t['paper'][1:], 16) << 8 | 0xFF)
		for i, n in enumerate(names):
			body = cs[n][0][0]
			x, y = 4 + i * cell, mi * row + 4
			for px, dy in ((48, 0), (24, 52)):
				im = raster(body, px)
				im.composite(canvas, x, y + dy, px, px, x, y + dy, 1, 1, GdkPixbuf.InterpType.NEAREST, 255)
	canvas.savev(path, 'png', [], [])
	print('sheet', path)


if __name__ == '__main__':
	build()
