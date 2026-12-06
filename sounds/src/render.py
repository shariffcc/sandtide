#!/usr/bin/env python3
# Render the Sandtide sound theme: short, soft tones synthesized in code (no samples).
#
#   python3 -I sounds/src/render.py [--out themes/sounds] [--preview preview.wav]
#
# The palette is "wood and paper": marimba-like plucks in D major pentatonic for events,
# filtered noise for paper (screenshot, emptying the trash). Writes <out>/<name_lc>/index.theme
# and stereo/<event>.wav for the events GNOME 46 really plays. Anything else falls back to
# the inherited theme. --preview also writes every sound in one file, with gaps between them.

import array
import math
import os
import random
import sys
import wave

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RATE = 44100
PEAK = 0.32  # about -10 dBFS: event sounds should sit under music and voices


def arg(k, d):
	a = sys.argv
	return a[a.index('--' + k) + 1] if '--' + k in a else d


conf = open(os.path.join(ROOT, 'theme.conf')).read()
NAME = next((ln.split('=', 1)[1].strip() for ln in conf.splitlines() if ln.startswith('NAME=')), 'Sandtide')
NAME_LC = NAME.lower()
rng = random.Random(7)  # fixed seed: the same files on every build


# ---------------- tiny signal helpers (pure Python: no numpy needed) ----------------

def noise(n):
	return [rng.gauss(0, 1) for _ in range(n)]


def mul(a, b):
	return [x * y for x, y in zip(a, b)]


def add(*sigs):
	return [sum(v) for v in zip(*sigs)]


def scale(a, k):
	return [x * k for x in a]


def peak(x):
	return max((abs(v) for v in x), default=0.0)


# ---------------- notes ----------------

A4 = 440.0
NOTES = {'C': -9, 'D': -7, 'E': -5, 'F': -4, 'G': -2, 'A': 0, 'B': 2}


def hz(n):
	"""'D5', 'F#4' -> frequency."""
	name, octave = n[:-1], int(n[-1])
	semi = NOTES[name[0]] + (1 if '#' in name else 0) - (1 if name.endswith('b') else 0)
	return A4 * 2 ** ((semi + 12 * (octave - 4)) / 12)


def t_axis(sec):
	return [i / RATE for i in range(int(RATE * sec))]


# ---------------- voices ----------------

def pluck(note, dur=0.45, vel=1.0, bright=1.0):
	"""Marimba-like: the fundamental plus the bar's 4x and 10x partials, which die away fast,
	a 3 ms attack and an exponential decay. Soft and woody, no metallic ring."""
	f = hz(note) if isinstance(note, str) else note
	w, tau = 2 * math.pi * f, dur * 0.28
	return [vel * min(t / 0.003, 1) * math.exp(-t / tau) * (
		math.sin(w * t)
		+ 0.28 * bright * math.sin(w * 3.93 * t) * math.exp(-t / 0.045)
		+ 0.06 * bright * math.sin(w * 9.8 * t) * math.exp(-t / 0.012)) for t in t_axis(dur)]


def tok(note, dur=0.12, vel=1.0):
	"""A short knock on wood: a pluck with a very fast decay and a little noise on the attack."""
	t = t_axis(dur)
	s = mul(pluck(note, dur, vel, bright=0.6), [math.exp(-x / 0.035) for x in t])
	click = mul(lowpass(noise(len(t)), 3500), [0.25 * vel * math.exp(-x / 0.004) for x in t])
	return add(s, click)


def paper(dur, cuts, cutoff=5000, vel=1.0):
	"""Paper: band-limited noise shaped by short random bursts (rustle, crumple, a page flick)."""
	t = t_axis(dur)

	def env(v):
		e = 0.0
		for start, length, amp in cuts:
			x = (v - start) / length
			if 0 <= x <= 1:
				e += amp * math.sin(math.pi * x) ** 2
		return vel * e

	return mul(highpass(lowpass(noise(len(t)), cutoff), 700), [env(v) for v in t])


# ---------------- filters and mixing ----------------

def lowpass(x, fc):
	a = math.exp(-2 * math.pi * fc / RATE)
	y, acc = [], 0.0
	for v in x:
		acc = (1 - a) * v + a * acc
		y.append(acc)
	return y


def highpass(x, fc):
	return [a - b for a, b in zip(x, lowpass(x, fc))]


def seq(*parts):
	"""Lay (offset_seconds, signal) pairs onto one track."""
	end = max(int(RATE * off) + len(sig) for off, sig in parts)
	out = [0.0] * end
	for off, sig in parts:
		i = int(RATE * off)
		for j, v in enumerate(sig):
			out[i + j] += v
	return out


def room(x, mix=0.12, tail=0.3):
	"""A small, dark room: three feedback comb filters (Schroeder), lowpassed, mixed in quietly."""
	n = len(x) + int(RATE * tail)
	dry = x + [0.0] * (n - len(x))
	wet = [0.0] * n
	for ms, fb in ((23.1, 0.55), (29.7, 0.5), (37.3, 0.45)):
		d = int(RATE * ms / 1000)
		buf = dry[:]
		for k in range(d, n):
			buf[k] += fb * buf[k - d]
		for k in range(n):
			wet[k] += buf[k] - dry[k]
	wet = lowpass(wet, 2500)
	k = mix * peak(x) / (peak(wet) + 1e-9)
	return [a + k * b for a, b in zip(dry, wet)]


def finish(x, level=PEAK):
	x = room(x)
	m = sum(x) / len(x)
	x = [v - m for v in x]
	fade = min(len(x), int(RATE * 0.01))
	for i in range(fade):
		x[len(x) - fade + i] *= 1 - i / fade
	k = level / (peak(x) + 1e-9)
	return [v * k for v in x]


# ---------------- the sounds ----------------
# event name -> (what it is, signal). Names are freedesktop sound-naming-spec IDs.

def sounds():
	s = {}
	s['message'] = ('Notification: two notes going up', seq((0, pluck('A4', 0.5)), (0.09, pluck('D5', 0.6))))
	s['message-new-instant'] = ('Chat message (same as notification)', s['message'][1])
	s['bell'] = ('Terminal / window bell: one low knock', tok('D4', 0.16))
	s['audio-volume-change'] = ('Volume change: a tiny tick', tok('A5', 0.06, 0.8))
	s['screen-capture'] = ('Screenshot: a quick paper flick and a soft knock',
		seq((0, paper(0.16, [(0, 0.06, 1.0), (0.05, 0.09, 0.6)], 7000)), (0.07, tok('F#5', 0.12, 0.7))))
	s['device-added'] = ('USB / device plugged in: three notes going up',
		seq((0, pluck('D5', 0.3)), (0.07, pluck('F#5', 0.3)), (0.14, pluck('A5', 0.45))))
	s['device-removed'] = ('USB / device removed: three notes going down',
		seq((0, pluck('A5', 0.3)), (0.07, pluck('F#5', 0.3)), (0.14, pluck('D5', 0.45))))
	s['device-added-media'] = ('Drive mounted (same as plugged in)', s['device-added'][1])
	s['device-removed-media'] = ('Drive removed (same as removed)', s['device-removed'][1])
	s['power-plug'] = ('Charger in: a low fifth going up', seq((0, pluck('D4', 0.4)), (0.1, pluck('A4', 0.6))))
	s['power-unplug'] = ('Charger out: a low fifth going down', seq((0, pluck('A4', 0.4)), (0.1, pluck('D4', 0.6))))
	s['battery-low'] = ('Battery low: two soft low knocks', seq((0, pluck('B3', 0.3, bright=0.5)), (0.22, pluck('B3', 0.45, bright=0.5))))
	s['battery-caution'] = ('Battery very low: three low knocks',
		seq((0, pluck('B3', 0.25, bright=0.5)), (0.18, pluck('B3', 0.25, bright=0.5)), (0.36, pluck('G3', 0.5, bright=0.5))))
	s['trash-empty'] = ('Emptying the trash: paper crumple',
		paper(0.42, [(0.0, 0.05, 0.9), (0.04, 0.07, 0.7), (0.1, 0.05, 1.0), (0.15, 0.08, 0.6),
			(0.22, 0.05, 0.8), (0.27, 0.09, 0.5), (0.33, 0.07, 0.35)], 6000))
	return {k: (d, finish(x)) for k, (d, x) in s.items()}


# Shown in the preview in this order (aliases that sound the same are left out)
PREVIEW = ['message', 'bell', 'audio-volume-change', 'screen-capture', 'device-added', 'device-removed',
	'power-plug', 'power-unplug', 'battery-low', 'battery-caution', 'trash-empty']


def write_wav(path, x):
	pcm = array.array('h', (max(-32768, min(32767, int(v * 32767))) for v in x))
	# wave.writeframes swaps to little-endian itself on big-endian machines
	with wave.open(path, 'wb') as w:
		w.setnchannels(1)
		w.setsampwidth(2)
		w.setframerate(RATE)
		w.writeframes(pcm.tobytes())


def main():
	out = os.path.join(ROOT, arg('out', 'themes/sounds'), NAME_LC)
	d = os.path.join(out, 'stereo')
	os.makedirs(d, exist_ok=True)
	for f in os.listdir(d):
		os.remove(os.path.join(d, f))
	S = sounds()
	for name, (_, x) in S.items():
		write_wav(os.path.join(d, f'{name}.wav'), x)
	with open(os.path.join(out, 'index.theme'), 'w') as f:
		f.write(f'[Sound Theme]\nName={NAME}\nComment={NAME}: soft wood and paper sounds\n'
			'Inherits=Yaru,freedesktop\nDirectories=stereo\n\n[stereo]\nOutputProfile=stereo\n')
	print(f'wrote {out} ({len(S)} sounds)')
	prev = arg('preview', None)
	if prev:
		parts, at = [], 0.3
		for name in PREVIEW:
			parts.append((at, S[name][1]))
			at += len(S[name][1]) / RATE + 0.9
		write_wav(prev, seq(*parts))
		with open(os.path.splitext(prev)[0] + '.txt', 'w') as f:
			f.write('\n'.join(f'{i + 1:2}. {n}: {S[n][0]}' for i, n in enumerate(PREVIEW)) + '\n')
		print(f'wrote {prev}')


if __name__ == '__main__':
	main()
