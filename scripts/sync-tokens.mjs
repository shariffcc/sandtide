#!/usr/bin/env node
// Parse the portfolio's app.css and generate every token file the theme uses.
// Light = all top-level `:root` blocks, Dark = Light overridden by `[data-theme='dark']`.
// Never hand-copy hex values; rerun this when the site changes.
//
// Maintainer-only: the generated files are committed, so installing the theme
// never needs the site source.
//
//   node scripts/sync-tokens.mjs [path/to/app.css]
//   SANDTIDE_SITE_CSS=... node scripts/sync-tokens.mjs
//   (default: ../Portfolio/Shariff.BD/src/app.css next to this repo)
//
// Outputs:
//   src/_tokens-light.scss, src/_tokens-dark.scss   SCSS variables for GTK3/Shell
//   src/accents/_<accent>-<mode>.scss                accent overrides (8 accents)
//   src/tokens.json                                  everything, incl. ANSI, accents, contrast
//   preview/tokens.css                               .theme-light / .theme-dark custom props

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrast, fitContrast, hexToOklch, oklchToHex } from './lib/color.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = resolve(
	process.argv[2] || process.env.SANDTIDE_SITE_CSS || join(ROOT, '..', 'Portfolio', 'Shariff.BD', 'src', 'app.css')
);
if (!existsSync(SRC)) {
	console.error(`app.css not found: ${SRC}\nPass the path: node scripts/sync-tokens.mjs path/to/app.css`);
	process.exit(1);
}
const SRC_LABEL = 'shariff.cc src/app.css'; // never write local paths into committed files

// ---------- parse ----------

function topLevelRules(css) {
	css = css.replace(/\/\*[\s\S]*?\*\//g, '');
	const rules = [];
	let depth = 0;
	let start = 0;
	let selStart = 0;
	let quote = null;
	for (let i = 0; i < css.length; i++) {
		const ch = css[i];
		if (quote) {
			if (ch === quote && css[i - 1] !== '\\') quote = null;
			continue;
		}
		if (ch === '"' || ch === "'") quote = ch;
		else if (ch === '{') {
			if (depth === 0) start = i + 1;
			depth++;
		} else if (ch === '}') {
			depth--;
			if (depth === 0) {
				rules.push({ selector: css.slice(selStart, start - 1).trim(), body: css.slice(start, i) });
				selStart = i + 1;
			}
		} else if (ch === ';' && depth === 0) selStart = i + 1; // @import etc.
	}
	return rules;
}

function declarations(body) {
	const out = {};
	let depth = 0;
	let quote = null;
	let cur = '';
	const flush = () => {
		const m = cur.match(/^\s*(--[\w-]+)\s*:\s*([\s\S]*?)\s*$/);
		if (m) out[m[1].slice(2)] = m[2].replace(/\s+/g, ' ');
		cur = '';
	};
	for (const ch of body) {
		if (quote) {
			if (ch === quote) quote = null;
		} else if (ch === '"' || ch === "'") quote = ch;
		else if (ch === '(') depth++;
		else if (ch === ')') depth--;
		else if (ch === ';' && depth === 0) {
			flush();
			continue;
		}
		cur += ch;
	}
	flush();
	return out;
}

function resolveVars(tokens) {
	const out = {};
	const get = (name, seen = new Set()) => {
		if (name in out) return out[name];
		if (seen.has(name)) throw new Error(`var() cycle at --${name}`);
		seen.add(name);
		const raw = tokens[name];
		if (raw === undefined) throw new Error(`undefined var --${name}`);
		const v = raw.replace(/var\(\s*--([\w-]+)\s*(?:,\s*([^)]*))?\)/g, (_, n, fb) =>
			n in tokens ? get(n, seen) : (fb ?? (() => { throw new Error(`undefined var --${n}`); })())
		);
		return (out[name] = v);
	};
	for (const k of Object.keys(tokens)) get(k);
	return out;
}

const css = readFileSync(SRC, 'utf8');
const norm = (s) => s.replace(/\s+/g, '').replace(/"/g, "'");
const rawLight = {};
const rawDarkOverrides = {};
for (const r of topLevelRules(css)) {
	const sel = norm(r.selector);
	if (sel === ':root') Object.assign(rawLight, declarations(r.body));
	else if (sel === "[data-theme='dark']") Object.assign(rawDarkOverrides, declarations(r.body));
}
if (!rawLight.paper || !rawDarkOverrides.paper) throw new Error(`No :root / dark tokens found in ${SRC}`);

const light = resolveVars(rawLight);
const dark = resolveVars({ ...rawLight, ...rawDarkOverrides });

// The site's --rose is pink. The theme uses no pink: turn it toward red (hue halfway between
// --rose and --o3, the same hue as the close pill), keeping its lightness and chroma, so every
// rose user (icon tiles, cursor badges, ANSI red, the rose accent) reads as a pastel rose-red.
for (const t of [light, dark]) {
	const rose = hexToOklch(t.rose), o3 = hexToOklch(t.o3);
	const hue = (rose.h + (((o3.h - rose.h + 540) % 360) - 180) / 2 + 360) % 360;
	t.rose = oklchToHex({ l: rose.l, c: rose.c * 1.15, h: hue });
}

// Dark --sun: the site's value is a dark olive (yellow can't go dark without turning muddy).
// Use a pale sand instead (user pick): the light sun's hue, L 0.80, C 0.09. The minimize pill,
// sun tiles and wallpaper sand use it; icons/cursors switch to dark ink on fills this light.
{
	const sun = hexToOklch(light.sun);
	dark.sun = oklchToHex({ l: 0.8, c: 0.09, h: (sun.h - 2 + 360) % 360 });
}
// The sun accent's dark tiers would be olive at the yellow hue: lean it toward gold/amber.
const SUN_ACCENT_HUE_SHIFT = -14;

// ---------- ANSI palettes ----------
// Hue + family come from the tokens; only OKLCH lightness moves (and chroma is
// lifted to CHROMA_FLOOR so pastel sources still read as a hue) until the color
// reaches its contrast target against --paper. A source that already passes is used as-is.

const CHROMA_FLOOR = 0.1;
const TARGET = {
	light: { normal: 5.5, bright: 4.6 }, // light bg: "bright" = lighter, still >= 4.5
	dark: { normal: 5.5, bright: 8.0 } //   dark bg: "bright" = lighter, and always >= normal + 1
};

// [ansi name, source token, kind]   kind: hue | text | exempt (background-role color)
const ANSI_MAP = {
	light: [
		['black', 'ink', 'text'],
		['red', 'rose', 'hue'],
		['green', 'green', 'hue'],
		['yellow', 'sun', 'hue'],
		['blue', 'peri', 'hue'],
		['magenta', 'v3', 'hue'],
		['cyan', 'c3', 'hue'],
		['white', 'line', 'exempt'],
		['brightBlack', 'muted', 'text'],
		['brightRed', 'rose', 'hue'],
		['brightGreen', 'm3', 'hue'],
		['brightYellow', 'sun', 'hue'],
		['brightBlue', 's3', 'hue'],
		['brightMagenta', 'v2', 'hue'],
		['brightCyan', 'cdeep', 'hue'],
		['brightWhite', 'sheet', 'exempt']
	],
	dark: [
		['black', 'line', 'exempt'],
		['red', 'rose', 'hue'],
		['green', 'green', 'hue'],
		['yellow', 'sun', 'hue'],
		['blue', 'peri', 'hue'],
		['magenta', 'v3', 'hue'],
		['cyan', 'c3', 'hue'],
		['white', 'ink2', 'text'],
		['brightBlack', 'muted', 'text'],
		['brightRed', 'rose', 'hue'],
		['brightGreen', 'm3', 'hue'],
		['brightYellow', 'sun', 'hue'],
		['brightBlue', 's3', 'hue'],
		['brightMagenta', 'v2', 'hue'],
		['brightCyan', 'cdeep', 'hue'],
		['brightWhite', 'ink', 'exempt']
	]
};

function buildAnsi(mode, t) {
	const bg = t.paper;
	const colors = [];
	ANSI_MAP[mode].forEach(([name, token, kind], i) => {
		const src = t[token];
		let target = i < 8 ? TARGET[mode].normal : TARGET[mode].bright;
		// On dark, a bright must stay brighter than its normal even when the normal source passes high.
		if (mode === 'dark' && i >= 8 && colors[i - 8]) target = Math.max(target, colors[i - 8].ratio + 1);
		let hex = src;
		let shifted = false;
		if (kind === 'hue') ({ hex, shifted } = fitContrast(src, bg, target, { chromaFloor: CHROMA_FLOOR }));
		else if (kind === 'text') ({ hex, shifted } = fitContrast(src, bg, 4.6));
		const ratio = +contrast(hex, bg).toFixed(2);
		colors.push({
			index: i,
			name,
			token,
			source: src,
			hex,
			shifted,
			ratio,
			status: kind === 'exempt' ? 'exempt' : ratio >= 4.5 ? 'pass' : 'FAIL'
		});
	});
	return {
		background: bg,
		foreground: t.ink,
		cursor: t.brand,
		cursorText: t.paper,
		selectionBackground: t.c1, // ctile is ~1.0:1 on light paper: invisible
		selectionForeground: t.ink,
		bold: t.ink,
		colors
	};
}

const ansi = { light: buildAnsi('light', light), dark: buildAnsi('dark', dark) };

// ---------- accents ----------
// The site's accent is cyan. Other accents rotate the cyan ramp to a tile family's
// hue: OKLCH lightness is kept (so contrast behaves like cyan), and chroma is scaled by
// how saturated that family is next to cyan at the same lightness (so slate stays muted).
// Roles that carry text or focus are then contrast-fitted.

const ACCENT_ROLES = ['ctile', 'c1', 'c2', 'c3', 'cdeep', 'brand', 'brand-node'];
const CYAN_TIERS = ['ctile', 'c1', 'c2', 'c3', 'cdeep'];
const ACCENT_FAMILIES = {
	cyan: [],
	violet: ['violet', 'v2', 'v3'],
	orange: ['orange', 'o2', 'o3'],
	mint: ['mint', 'm2', 'm3'],
	slate: ['slate', 's2', 's3'],
	sun: ['sun'],
	rose: ['rose'],
	peri: ['peri']
};

function accentShape(names) {
	if (!names.length) return null; // cyan = the site's own values, untouched
	const fam = names.map((n) => hexToOklch(light[n]));
	const ref = CYAN_TIERS.map((n) => hexToOklch(light[n]));
	let hue = fam.reduce((a, b) => (b.c > a.c ? b : a)).h; // most chromatic token's hue
	// yellow turns olive at the dark tiers: lean the sun accent toward gold/amber
	if (names.includes('sun')) hue = (hue + SUN_ACCENT_HUE_SHIFT + 360) % 360;
	const nearest = (f) => ref.reduce((a, b) => (Math.abs(b.l - f.l) < Math.abs(a.l - f.l) ? b : a));
	const k = Math.max(...fam.map((f) => f.c / nearest(f).c));
	return { hue, k: Math.min(1.2, Math.max(0.3, k)) };
}

function buildAccent(shape, t) {
	const out = {};
	for (const role of ACCENT_ROLES) {
		if (!shape) out[role] = t[role];
		else {
			const o = hexToOklch(t[role]);
			out[role] = oklchToHex({ l: o.l, c: o.c * shape.k, h: shape.hue });
		}
	}
	// Contrast-carrying roles, fitted only if they fail.
	out.brand = fitContrast(out.brand, t['brand-ink'], 4.5).hex; // suggested-button text
	out.cdeep = fitContrast(out.cdeep, t.paper, 4.5).hex; //         accent text / links
	out.focus = fitContrast(out.c3, t.paper, 3).hex; //               focus ring (WCAG 1.4.11)
	// Text on a cdeep fill (GTK suggested buttons, switches, checks): paper or ink, whichever reads.
	out.onaccent = contrast(t.paper, out.cdeep) >= contrast(t.ink, out.cdeep) ? t.paper : t.ink;
	const checks = {
		'brand / brand-ink': contrast(out.brand, t['brand-ink']),
		'cdeep / paper': contrast(out.cdeep, t.paper),
		'cdeep / sheet': contrast(out.cdeep, t.sheet),
		'cdeep / card': contrast(out.cdeep, t.card),
		'onaccent / cdeep': contrast(out.onaccent, out.cdeep),
		'focus / paper': contrast(out.focus, t.paper),
		'ink / c1 (selection)': contrast(t.ink, out.c1)
	};
	return { colors: out, checks: Object.fromEntries(Object.entries(checks).map(([k, v]) => [k, +v.toFixed(2)])) };
}

const accents = {};
for (const [name, names] of Object.entries(ACCENT_FAMILIES)) {
	const shape = accentShape(names);
	accents[name] = { light: buildAccent(shape, light), dark: buildAccent(shape, dark) };
}

// ---------- titlebar pills ----------
// Close pill: a stronger pastel red in the (already red-shifted) --rose hue, lightness a step
// under --o2, chroma 1.8x --m2 (so it sits with the green pill), reduced to fit sRGB if needed.
for (const t of [light, dark]) {
	const rose = hexToOklch(t.rose), o2 = hexToOklch(t.o2), m2 = hexToOklch(t.m2);
	t['pill-close'] = oklchToHex({ l: o2.l - 0.04, c: m2.c * 1.8, h: rose.h });
}

// ---------- write ----------

const write = (rel, text) => {
	const p = join(ROOT, rel);
	mkdirSync(dirname(p), { recursive: true });
	writeFileSync(p, text);
	console.log('wrote', rel);
};
const header = (c) => `${c} GENERATED by scripts/sync-tokens.mjs from ${SRC_LABEL}\n${c} Do not edit by hand.\n`;

const scss = (mode, t) => {
	const lines = Object.entries(t)
		.filter(([, v]) => !/url\(/.test(v))
		.map(([k, v]) => `$${k}: ${v};`);
	const a = ansi[mode];
	lines.push('', '// ANSI terminal palette (derived, contrast-checked)');
	for (const c of a.colors) lines.push(`$ansi-${c.index}: ${c.hex}; // ${c.name} <- --${c.token} (${c.ratio}:1)`);
	lines.push(`$is-dark: ${mode === 'dark'};`);
	return header('//') + `// Mode: ${mode}\n\n` + lines.join('\n') + '\n';
};
write('src/_tokens-light.scss', scss('light', light));
write('src/_tokens-dark.scss', scss('dark', dark));

for (const [name, a] of Object.entries(accents))
	for (const mode of ['light', 'dark'])
		write(
			`src/accents/_${name}-${mode}.scss`,
			header('//') +
				`// Accent: ${name} (${mode}). Import after _tokens-${mode}.scss.\n\n` +
				Object.entries(a[mode].colors)
					.map(([k, v]) => `$${k}: ${v};`)
					.join('\n') +
				`\n$accent-name: ${name};\n`
		);

write(
	'src/tokens.json',
	JSON.stringify({ source: SRC_LABEL, light, dark, ansi, ansiRules: { CHROMA_FLOOR, TARGET }, accents }, null, '\t') + '\n'
);

const cssVars = (sel, t, a) =>
	`${sel} {\n` +
	Object.entries(t)
		.map(([k, v]) => `\t--${k}: ${v};`)
		.join('\n') +
	'\n' +
	a.colors.map((c) => `\t--ansi-${c.index}: ${c.hex};`).join('\n') +
	`\n\t--ansi-bg: ${a.background};\n\t--ansi-fg: ${a.foreground};\n\t--ansi-cursor: ${a.cursor};\n\t--ansi-sel: ${a.selectionBackground};\n}\n`;
write(
	'preview/tokens.css',
	`/* GENERATED by scripts/sync-tokens.mjs from ${SRC_LABEL}. Do not edit by hand. */\n` +
		cssVars('.theme-light', light, ansi.light) +
		cssVars('.theme-dark', dark, ansi.dark)
);

// ---------- contrast report ----------
for (const mode of ['light', 'dark']) {
	const a = ansi[mode];
	console.log(`\nANSI contrast vs --paper ${a.background} (${mode})`);
	console.log('  #  name           token   source    ->  final     ratio  status');
	for (const c of a.colors)
		console.log(
			`  ${String(c.index).padStart(2)} ${c.name.padEnd(14)} ${c.token.padEnd(7)} ${c.source}  ${c.shifted ? '->' : '  '}  ${c.hex}  ${String(c.ratio).padStart(5)}  ${c.status}`
		);
}
console.log('\nAccent contrast (light | dark)');
for (const [name, a] of Object.entries(accents))
	console.log(
		`  ${name.padEnd(7)} ` +
			Object.keys(a.light.checks)
				.map((k) => `${k.replace(' / ', '/').split(' ')[0]} ${a.light.checks[k]}|${a.dark.checks[k]}`)
				.join('  ')
	);
const accentFails = Object.entries(accents).flatMap(([n, a]) =>
	['light', 'dark'].flatMap((m) =>
		Object.entries(a[m].checks)
			.filter(([k, v]) => v < (k.startsWith('focus') ? 3 : 4.5))
			.map(([k]) => `${n}/${m}: ${k}`)
	)
);
if (accentFails.length) {
	console.error('Accent contrast failures:', accentFails);
	process.exit(1);
}
const fails = ['light', 'dark'].flatMap((m) => ansi[m].colors.filter((c) => c.status === 'FAIL'));
if (fails.length) {
	console.error(`\n${fails.length} ANSI color(s) fail 4.5:1`);
	process.exit(1);
}
