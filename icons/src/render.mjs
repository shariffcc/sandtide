#!/usr/bin/env node
// Render the icon theme (light + dark) from src/tokens.json with icons/src/folders.mjs.
//
//   node icons/src/render.mjs [--accent cyan] [--out icons]
//
// Writes <out>/<Name>-Light and <out>/<Name>-Dark: index.theme + SVGs in three size
// buckets. Small buckets get a heavier stroke so outlines survive at 16 and 24 px.
// The plain folder uses the accent's ramp (ctile/c1/c2), so it follows --accent;
// every other icon keeps its tile family. If rsvg-convert is installed, 32/48 px PNGs
// are rendered too (optional; GTK loads the SVGs directly).

import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { folderSVG } from './folders.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const T = JSON.parse(readFileSync(join(ROOT, 'src/tokens.json'), 'utf8'));
const conf = readFileSync(join(ROOT, 'theme.conf'), 'utf8');
const NAME = (conf.match(/^NAME=(\w+)/m) || [, 'Sandtide'])[1];

const arg = (k, d) => {
	const i = process.argv.indexOf(`--${k}`);
	return i > 0 ? process.argv[i + 1] : d;
};
const ACCENT = arg('accent', 'cyan');
const OUT = resolve(ROOT, arg('out', 'icons'));
if (!T.accents[ACCENT]) {
	console.error(`unknown accent '${ACCENT}' (choose: ${Object.keys(T.accents).join(' ')})`);
	process.exit(1);
}

// freedesktop / GNOME icon name -> [generator place, context dir]
const ICONS = {
	folder: ['folder', 'places'],
	'folder-open': ['folder-open', 'places'],
	'user-home': ['home', 'places'],
	'user-desktop': ['desktop', 'places'],
	'folder-documents': ['documents', 'places'],
	'folder-download': ['downloads', 'places'],
	'folder-music': ['music', 'places'],
	'folder-pictures': ['pictures', 'places'],
	'folder-videos': ['videos', 'places'],
	'folder-templates': ['templates', 'places'],
	'folder-publicshare': ['public', 'places'],
	'folder-remote': ['remote', 'places'],
	'user-trash': ['trash', 'places'],
	'user-trash-full': ['trash-full', 'places'],
	'network-workgroup': ['network', 'places'],
	'network-server': ['server', 'places'],
	'drive-harddisk': ['harddisk', 'devices'],
	'drive-removable-media': ['removable', 'devices'],
	'inode-directory': ['folder', 'mimetypes']
};

// size bucket -> stroke (64-unit space), shadow scale, index.theme fields
const BUCKETS = [
	// 16 px: folder glyphs dropped (they blur into a dot); the tile color tells places apart
	{ dir: '16', sw: 4, gw: 3.2, shadowK: 2, glyph: false, size: 16, min: 16, max: 20 },
	{ dir: '24', sw: 3, gw: 2.4, shadowK: 1.6, glyphK: 1.3, size: 24, min: 21, max: 32 },
	{ dir: 'scalable', sw: 1.5, gw: 1.5, shadowK: 1, size: 64, min: 33, max: 512 }
];
const CONTEXT = { places: 'Places', devices: 'Devices', mimetypes: 'MimeTypes' };
const ctxs = [...new Set(Object.values(ICONS).map(([, c]) => c))];
const hasRsvg = (() => {
	try {
		execFileSync('rsvg-convert', ['--version'], { stdio: 'ignore' });
		return true;
	} catch {
		return false;
	}
})();

for (const mode of ['light', 'dark']) {
	const Mode = mode[0].toUpperCase() + mode.slice(1);
	const dir = join(OUT, `${NAME}-${Mode}`);
	// clear old output but keep nothing else: the folder is build output (index.theme regenerated)
	if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
	const t = { ...T[mode], ...T.accents[ACCENT][mode].colors };
	const base = { style: 'tab', outline: 'muted', pop: 'line', dark: mode === 'dark' };
	const dirs = [];
	for (const b of BUCKETS)
		for (const c of ctxs) {
			const rel = `${b.dir}/${c}`;
			mkdirSync(join(dir, rel), { recursive: true });
			dirs.push({ rel, b, c, type: 'Scalable' });
			for (const [icon, [place, ctx]] of Object.entries(ICONS)) {
				if (ctx !== c) continue;
				const svg = folderSVG(place, t, { ...base, sw: b.sw, gw: b.gw, shadowK: b.shadowK, glyph: b.glyph, glyphK: b.glyphK });
				writeFileSync(join(dir, rel, `${icon}.svg`), svg);
			}
		}
	if (hasRsvg)
		for (const px of [32, 48])
			for (const c of ctxs) {
				const rel = `${px}x${px}/${c}`;
				mkdirSync(join(dir, rel), { recursive: true });
				dirs.push({ rel, b: { size: px }, c, type: 'Fixed' });
				for (const [icon, [, ctx]] of Object.entries(ICONS)) {
					if (ctx !== c) continue;
					execFileSync('rsvg-convert', ['-w', `${px}`, '-h', `${px}`, '-o', join(dir, rel, `${icon}.png`), join(dir, `scalable/${c}/${icon}.svg`)]);
				}
			}
	const theme = [
		'[Icon Theme]',
		`Name=${NAME}-${Mode}`,
		`Comment=${NAME} ${mode} icons. Folders and places; the rest comes from Yaru and Adwaita.`,
		'Inherits=Yaru,Adwaita,hicolor',
		`Directories=${dirs.map((d) => d.rel).join(',')}`,
		'',
		...dirs.flatMap((d) => [
			`[${d.rel}]`,
			`Size=${d.b.size}`,
			...(d.type === 'Scalable' ? [`MinSize=${d.b.min}`, `MaxSize=${d.b.max}`] : []),
			`Context=${CONTEXT[d.c]}`,
			`Type=${d.type}`,
			''
		])
	].join('\n');
	writeFileSync(join(dir, 'index.theme'), theme);
	console.log(`wrote ${dir} (${Object.keys(ICONS).length} icons x ${BUCKETS.length} sizes${hasRsvg ? ' + PNG 32/48' : ''})`);
}
