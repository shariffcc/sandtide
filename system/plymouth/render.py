#!/usr/bin/env python3
# Render the Sandtide Plymouth boot splash (two-step module) from src/tokens.json.
#
#   python3 -I system/plymouth/render.py --logo logo.svg --out DIR [--mode dark|light] [--accent cyan]
#
# Writes DIR/<name_lc>.plymouth, watermark.png (the logo) and throbber/animation frames
# (a ring with an accent arc). The password-prompt images (entry, bullet, lock ...) are
# copied from the system's spinner theme at install time.

import json
import math
import os
import sys

import gi

gi.require_version('GdkPixbuf', '2.0')
from gi.repository import GdkPixbuf  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FRAMES = 36


def arg(k, d):
	a = sys.argv
	return a[a.index('--' + k) + 1] if '--' + k in a else d


T = json.load(open(os.path.join(ROOT, 'src/tokens.json')))
conf = open(os.path.join(ROOT, 'theme.conf')).read()
NAME = next((ln.split('=', 1)[1].strip() for ln in conf.splitlines() if ln.startswith('NAME=')), 'Sandtide')
NAME_LC = NAME.lower()
MODE = arg('mode', 'dark')
ACCENT = arg('accent', 'cyan')
OUT = arg('out', None)
LOGO = arg('logo', None)
if not OUT or not LOGO:
	sys.exit('usage: render.py --logo logo.svg --out DIR [--mode dark|light] [--accent cyan]')
t = {**T[MODE], **T['accents'][ACCENT][MODE]['colors']}
ink = t['muted'] if MODE == 'dark' else t['edge']


def png(svg, size, path):
	ld = GdkPixbuf.PixbufLoader.new_with_type('svg')
	ld.set_size(size, size)
	ld.write(svg.encode())
	ld.close()
	ld.get_pixbuf().savev(path, 'png', [], [])


def ring(frame):
	"""64-unit ring: track in the line color, a 100 degree accent arc, ink outlines."""
	a0 = frame * 360 / FRAMES
	r = 24

	def pt(deg):
		th = math.radians(deg - 90)
		return 32 + r * math.cos(th), 32 + r * math.sin(th)

	x0, y0 = pt(a0)
	x1, y1 = pt(a0 + 100)
	arc = f'M{x0:.2f} {y0:.2f}A{r} {r} 0 0 1 {x1:.2f} {y1:.2f}'
	return (f'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">'
		f'<circle cx="32" cy="32" r="{r}" fill="none" stroke="{ink}" stroke-width="9"/>'
		f'<circle cx="32" cy="32" r="{r}" fill="none" stroke="{t["line"]}" stroke-width="6"/>'
		f'<path d="{arc}" fill="none" stroke="{ink}" stroke-width="9" stroke-linecap="round"/>'
		f'<path d="{arc}" fill="none" stroke="{t["c2"]}" stroke-width="6" stroke-linecap="round"/></svg>')


def hexnum(h):
	return '0x' + h.lstrip('#')[:6]


def main():
	os.makedirs(OUT, exist_ok=True)
	png(open(LOGO).read(), 160, os.path.join(OUT, 'watermark.png'))
	for i in range(FRAMES):
		svg = ring(i)
		png(svg, 48, os.path.join(OUT, f'throbber-{i + 1:04d}.png'))
		png(svg, 48, os.path.join(OUT, f'animation-{i + 1:04d}.png'))
	bg = hexnum(t['paper'])
	theme = f'''[Plymouth Theme]
Name={NAME}
Description={NAME} boot splash: the logo on warm paper with an accent spinner ({MODE})
ModuleName=two-step

[two-step]
Font=Ubuntu 12
TitleFont=Ubuntu Light 30
ImageDir=/usr/share/plymouth/themes/{NAME_LC}
DialogHorizontalAlignment=.5
DialogVerticalAlignment=.7
TitleHorizontalAlignment=.5
TitleVerticalAlignment=.382
HorizontalAlignment=.5
VerticalAlignment=.72
WatermarkHorizontalAlignment=.5
WatermarkVerticalAlignment=.45
Transition=none
TransitionDuration=0.0
BackgroundStartColor={bg}
BackgroundEndColor={bg}
ProgressBarBackgroundColor={hexnum(t["line"])}
ProgressBarForegroundColor={hexnum(t["c2"])}
MessageBelowAnimation=true

[boot-up]
UseEndAnimation=false
UseFirmwareBackground=false

[shutdown]
UseEndAnimation=false
UseFirmwareBackground=false

[reboot]
UseEndAnimation=false
UseFirmwareBackground=false

[updates]
SuppressMessages=true
ProgressBarShowPercentComplete=true
UseProgressBar=true
Title=Installing Updates...
SubTitle=Do not turn off your computer

[system-upgrade]
SuppressMessages=true
ProgressBarShowPercentComplete=true
UseProgressBar=true
Title=Upgrading System...
SubTitle=Do not turn off your computer
'''
	with open(os.path.join(OUT, f'{NAME_LC}.plymouth'), 'w') as f:
		f.write(theme)
	print(f'wrote {OUT} ({MODE}, {FRAMES} spinner frames)')


if __name__ == '__main__':
	main()
