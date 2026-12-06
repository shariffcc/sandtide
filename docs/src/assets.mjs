#!/usr/bin/env node
// SVG pieces for the README images, drawn with the same generators as the themes.
// Prints JSON: { light: { logo, places, apps, mimes, accents }, dark: {...} } on stdout.
// Called by docs/src/render.py; not useful on its own.

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { folderSVG, logoSVG, siteLogoSVG } from '../../icons/src/folders.mjs';
import { iconSVG } from '../../icons/src/apps/core.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const T = JSON.parse(readFileSync(join(ROOT, 'src/tokens.json'), 'utf8'));
const ACCENT = process.argv[2] || 'cyan';

const PLACES = ['home', 'documents', 'downloads', 'music', 'pictures', 'videos', 'folder', 'trash'];
const APPS = [
	'org.gnome.Nautilus', 'org.gnome.Settings', 'org.gnome.Terminal', 'org.gnome.TextEditor', 'org.gnome.Calculator',
	'org.gnome.SystemMonitor', 'org.gnome.Software', 'org.gnome.clocks', 'firefox', 'thunderbird', 'vlc', 'gimp',
	'inkscape', 'blender', 'libreoffice-writer', 'obsidian'
];
const MIMES = ['text-x-python', 'application-javascript', 'text-html', 'application-json', 'text-markdown', 'application-pdf', 'image-x-generic', 'package-x-generic'];

const defs = new Map();
for (const ctx of ['apps', 'mimetypes'])
	for (const f of ['dev', 'games', 'internet', 'media', 'office', 'system', 'code', 'documents'].map((x) => join(ROOT, 'icons/src', ctx, `${x}.mjs`))) {
		let m;
		try {
			m = await import(pathToFileURL(f).href);
		} catch (e) {
			if (e.code === 'ERR_MODULE_NOT_FOUND') continue;
			throw e;
		}
		for (const d of m.ICONS || []) for (const n of d.names) defs.set(n, d);
	}
const pick = (names) => names.filter((n) => defs.has(n) || console.error(`docs: no icon '${n}'`));

const out = {};
for (const mode of ['light', 'dark']) {
	const dark = mode === 'dark';
	const t = { ...T[mode], ...T.accents[ACCENT][mode].colors };
	const base = { style: 'tab', outline: 'muted', pop: 'line', dark };
	out[mode] = {
		logo: logoSVG(t, 120),
		site: siteLogoSVG(t, 120), // the shariff.cc mark, for the website link
		places: PLACES.map((p) => folderSVG(p, t, base)),
		apps: pick(APPS).map((n) => iconSVG(defs.get(n), t, { dark })),
		mimes: pick(MIMES).map((n) => iconSVG(defs.get(n), t, { dark })),
		accents: Object.keys(T.accents).map((a) => {
			const ta = { ...T[mode], ...T.accents[a][mode].colors };
			return { name: a, folder: folderSVG('folder', ta, base), logo: logoSVG(ta, 120), colors: T.accents[a][mode].colors };
		})
	};
}
process.stdout.write(JSON.stringify(out));
