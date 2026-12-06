// Folder + place icon generator. Pure functions -> SVG strings.
// Used by the icon render script and the README image generator.
//
// t    = token object for one mode (src/tokens.json .light or .dark)
// opts = { style: 'tab'|'tile'|'branch', outline: token name, pop: token name, dark: bool }

export const PLACES = {
	folder: { family: 'cyan', glyph: null, label: 'Folder' },
	home: { family: 'peri', glyph: 'house', label: 'Home' },
	desktop: { family: 'slate', glyph: 'monitor', label: 'Desktop' },
	documents: { family: 'violet', glyph: 'doc', label: 'Documents' },
	downloads: { family: 'mint', glyph: 'download', label: 'Downloads' },
	music: { family: 'rose', glyph: 'note', label: 'Music' },
	pictures: { family: 'orange', glyph: 'picture', label: 'Pictures' },
	videos: { family: 'sun', glyph: 'play', label: 'Videos' },
	templates: { family: 'slate', glyph: 'template', label: 'Templates' },
	public: { family: 'mint', glyph: 'share', label: 'Public' },
	trash: { family: 'slate', glyph: null, label: 'Trash', shape: 'trash' },
	'trash-full': { family: 'slate', glyph: null, label: 'Trash (full)', shape: 'trash', full: true },
	'folder-open': { family: 'cyan', glyph: null, label: 'Folder (open)', open: true },
	remote: { family: 'peri', glyph: 'globe', label: 'Remote' },
	harddisk: { family: 'slate', glyph: null, label: 'Hard disk', shape: 'drive' },
	removable: { family: 'orange', glyph: null, label: 'Removable', shape: 'usb' },
	network: { family: 'peri', glyph: 'globe', label: 'Network', shape: 'tile' },
	server: { family: 'slate', glyph: null, label: 'Server', shape: 'server' }
};

// Tile families from the site: [base, tier2, tier3]. Single-token families repeat.
export const FAMILIES = {
	cyan: ['ctile', 'c1', 'c2'],
	violet: ['violet', 'v2', 'v3'],
	orange: ['orange', 'o2', 'o3'],
	mint: ['mint', 'm2', 'm3'],
	slate: ['slate', 's2', 's3'],
	sun: ['sun', 'sun', 'o2'],
	rose: ['rose', 'rose', 'o3'],
	peri: ['peri', 'peri', 's3']
};

// 16x16 line glyphs (stroke) + optional filled parts.
const GLYPHS = {
	house: { d: 'M2.5 8 8 3l5.5 5M4 7v6.5h8V7M6.6 13.5V10h2.8v3.5' },
	monitor: { d: 'M3.5 3h9A1.5 1.5 0 0 1 14 4.5V10a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 10V4.5A1.5 1.5 0 0 1 3.5 3ZM8 11.5v2M5 13.5h6' },
	doc: { d: 'M4 2.5h5.5l3 3v8H4ZM9.5 2.5v3h3M6 8.5h4.5M6 11h4.5' },
	download: { d: 'M8 2.5V10M4.6 6.8 8 10.2l3.4-3.4M3 13.5h10' },
	note: { d: 'M6 12V3.6l7-1.1v8', fill: '<circle cx="4.4" cy="12" r="1.7"/><circle cx="11.4" cy="10.5" r="1.7"/>' },
	picture: { d: 'M3.5 3h9A1.5 1.5 0 0 1 14 4.5v7a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5v-7A1.5 1.5 0 0 1 3.5 3ZM2.5 11.5l3.8-4 3 3 1.5-1.5 2.7 2.7', fill: '<circle cx="10.6" cy="6.2" r="1.2"/>' },
	play: { d: 'M4 3.5h8A2 2 0 0 1 14 5.5v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2Z', fill: '<path d="M6.8 5.8 10.6 8l-3.8 2.2Z"/>' },
	template: { d: 'M3 3h4v4H3ZM9 3h4v4H9ZM3 9h4v4H3ZM9 9h4v4H9Z', dash: true },
	share: { d: 'M5.5 7.2 10.5 4.8M5.5 8.8l5 2.4', fill: '<circle cx="4" cy="8" r="1.9"/><circle cx="12" cy="4" r="1.9"/><circle cx="12" cy="12" r="1.9"/>' },
	globe: { d: 'M8 2.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11ZM2.5 8h11M8 2.5c-2.2 2-2.2 9 0 11M8 2.5c2.2 2 2.2 9 0 11' }
};

// Outline width and shadow offset in 64-unit icon space. folderSVG sets them per call:
// small sizes (16/24 px) need a heavier stroke to stay visible.
let SW = 1.5;
let GW = 1.5; // glyph stroke
let SHX = 1.5;
let SHY = 2.5;

function glyph(name, cx, cy, size, color) {
	const g = GLYPHS[name];
	if (!g) return '';
	const s = size / 16;
	const x = cx - size / 2;
	const y = cy - size / 2;
	return (
		`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="${GW / s}" stroke-linecap="round" stroke-linejoin="round"${g.dash ? ` stroke-dasharray="${1.6} ${1.2}"` : ''}>` +
		`<path d="${g.d}"/>` +
		(g.fill ? `<g fill="${color}" stroke="none">${g.fill}</g>` : '') +
		`</g>`
	);
}

const pathEl = (d, fill, stroke, extra = '') =>
	`<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${SW}" stroke-linejoin="round"` : ''}${extra}/>`;

// Hard pop shadow: same silhouette, offset like --pop-shadow (1.5px 2.5px 0).
const shadow = (d, pop) => `<path d="${d}" fill="${pop}" transform="translate(${SHX} ${SHY})"/>`;

// Back face = base + pop overlay, so no colors are invented.
const shade = (d, base, pop, a) => pathEl(d, base) + `<path d="${d}" fill="${pop}" fill-opacity="${a}"/>`;

const TAB_BACK = 'M6 50V15q0-3 3-3h14q1.5 0 2.5 1.2L28 17h27q3 0 3 3v30q0 3-3 3H9q-3 0-3-3Z';
const FRONT = 'M6 50V26q0-3 3-3h46q3 0 3 3v24q0 3-3 3H9q-3 0-3-3Z';
const FLAT_BACK = 'M6 50V20q0-3 3-3h46q3 0 3 3v30q0 3-3 3H9q-3 0-3-3Z';
const TILE = 'M19 6h26a13 13 0 0 1 13 13v26a13 13 0 0 1-13 13H19A13 13 0 0 1 6 45V19A13 13 0 0 1 19 6Z';
const BIN = 'M15 19h34l-3.2 32.4Q45.5 54 43 54H21q-2.5 0-2.8-2.6Z';
const FRONT_OPEN = 'M6 50 11 29q.8-3 3.8-3H56q3 0 2.2 3L53 50.4q-.8 2.6-3.6 2.6H9q-3 0-3-3Z';
const DRIVE = 'M10 20h44q4 0 4 4v20q0 4-4 4H10q-4 0-4-4V24q0-4 4-4Z';
const USB_BODY = 'M10 24h32q4 0 4 4v16q0 4-4 4H10q-4 0-4-4V28q0-4 4-4Z';
const USB_PLUG = 'M46 29h10q2 0 2 2v10q0 2-2 2H46Z';
const RACK_A = 'M10 10h44q4 0 4 4v12q0 4-4 4H10q-4 0-4-4V14q0-4 4-4Z';
const RACK_B = 'M10 34h44q4 0 4 4v12q0 4-4 4H10q-4 0-4-4V38q0-4 4-4Z';

// Relative luminance of a #rrggbb color (WCAG), to pick a readable ink on light fills.
export const luminance = (hex) => {
	const n = parseInt(hex.slice(1, 7), 16);
	const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
		v /= 255;
		return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
// In dark mode the ink is light; a fill this light (e.g. the pale-sand sun) needs dark ink.
export const LIGHT_FILL = 0.35;

export function folderSVG(place, t, opts = {}) {
	const p = PLACES[place];
	const { style = 'tab', dark = false } = opts;
	SW = opts.sw ?? 1.5;
	GW = opts.gw ?? SW;
	SHX = 1.5 * (opts.shadowK ?? 1);
	SHY = 2.5 * (opts.shadowK ?? 1);
	const pop = dark ? t[opts.pop || 'pop'] : t.pop;
	const [b1, b2, b3] = FAMILIES[p.family].map((k) => t[k]);
	const ink = dark && luminance(b1) < LIGHT_FILL ? t[opts.outline || 'muted'] : t.edge;
	const overlay = dark ? 0.35 : 0.14;
	const glyphColor = ink;
	let body = '';

	const led = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="${Math.max(2.4, SW * 1.3)}" fill="${t[FAMILIES.mint[2]]}" stroke="${ink}" stroke-width="${SW}"/>`;
	const line = (d) => `<path d="${d}" stroke="${ink}" stroke-width="${SW}" stroke-linecap="round" fill="none"/>`;
	if (p.shape === 'drive') {
		body += shadow(DRIVE, pop) + pathEl(DRIVE, b1, ink);
		body += line('M6 37h52') + line('M14 42.5h16') + led(49, 42.5);
	} else if (p.shape === 'usb') {
		body += shadow(USB_BODY, pop) + shadow(USB_PLUG, pop);
		body += pathEl(USB_PLUG, t.sheet, ink) + line('M50 33.5v2M53.5 33.5v2');
		body += pathEl(USB_BODY, b1, ink) + line('M14 36h18') + led(38, 36);
	} else if (p.shape === 'server') {
		for (const r of [RACK_A, RACK_B]) body += shadow(r, pop);
		body += pathEl(RACK_A, b1, ink) + line('M14 20h20') + led(48, 20);
		body += pathEl(RACK_B, b2, ink) + line('M14 44h20') + led(48, 44);
	} else if (p.shape === 'tile') {
		body += shadow(TILE, pop) + pathEl(TILE, b1, ink);
		if (p.glyph) body += glyph(p.glyph, 32, 32, 32, glyphColor);
	} else if (p.shape === 'trash') {
		const lid = 'M11 15.5q0-2 2-2h38q2 0 2 2v1.5q0 2-2 2H13q-2 0-2-2Z';
		body += shadow(BIN, pop) + shadow(lid, pop);
		if (p.full) {
			body += pathEl('M20 8l9 2-2 8-9-2Z', t.sheet, ink) + pathEl('M33 6h10v12H33Z', t[FAMILIES.violet[0]], ink);
		}
		body += pathEl(BIN, b1, ink);
		body += `<path d="M25 26v20M32 26v20M39 26v20" stroke="${ink}" stroke-width="${SW}" stroke-linecap="round"/>`;
		body += pathEl('M26 13.5V11q0-2 2-2h8q2 0 2 2v2.5', 'none', ink) + pathEl(lid, b2, ink);
	} else if (style === 'tile') {
		body += shadow(TILE, pop) + pathEl(TILE, b1, ink);
		if (p.glyph) body += glyph(p.glyph, 32, 32, 30, glyphColor);
		else {
			// generic folder glyph inside the tile
			body +=
				pathEl('M17 42V24q0-2 2-2h8l3 3h15q2 0 2 2v15q0 2-2 2H19q-2 0-2-2Z', b2, ink) +
				pathEl('M17 42V30q0-2 2-2h26q2 0 2 2v12q0 2-2 2H19q-2 0-2-2Z', b3, ink);
		}
	} else if (style === 'branch') {
		body += shadow(FLAT_BACK, pop) + shade(FLAT_BACK, b2, pop, overlay * 0.4) + pathEl(FLAT_BACK, 'none', ink);
		body += pathEl(FRONT, b1, ink);
		// git-branch node on the back edge, like the logo's nodes
		body += `<path d="M16 17V12.5" stroke="${ink}" stroke-width="${SW}" stroke-linecap="round"/>`;
		body += `<circle cx="16" cy="11" r="4.2" fill="${t['brand-node']}" stroke="${ink}" stroke-width="${SW}"/>`;
		if (p.glyph && opts.glyph !== false) body += glyph(p.glyph, 32, 38.5, 18 * (opts.glyphK ?? 1), glyphColor);
	} else {
		const front = p.open ? FRONT_OPEN : FRONT;
		body += shadow(TAB_BACK, pop) + shade(TAB_BACK, b2, pop, overlay) + pathEl(TAB_BACK, 'none', ink);
		if (p.open) body += pathEl('M10 26V20h40v6', t.sheet, ink); // paper peeking out
		body += pathEl(front, b1, ink);
		if (p.glyph && opts.glyph !== false) body += glyph(p.glyph, 32, 38.5, 18 * (opts.glyphK ?? 1), glyphColor);
	}
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">${body}</svg>`;
}

// The Sandtide logo: a round tide. A circle split by a wave, accent water over sand, with a
// sand sun on top; ink outline (muted in dark mode, like every Sandtide outline).
let logoN = 0; // unique clip ids, so several logos can sit in one SVG document
export function logoSVG(t, size = 64) {
	const dark = luminance(t.paper) < 0.2;
	const ink = dark ? t.muted : t['brand-ink'];
	const id = `sdlogo${++logoN}`;
	// a smooth wave across the circle: alternating quadratic bumps
	const wave = (y, amp, step) => {
		let d = `M0 ${y}`;
		for (let x = 0, i = 0; x < 120; x += step, i++) d += ` Q${x + step / 2} ${y + (i % 2 ? amp : -amp)} ${x + step} ${y}`;
		return `${d} V120 H0Z`;
	};
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}"><defs><clipPath id="${id}"><circle cx="60" cy="60" r="52"/></clipPath></defs><circle cx="60" cy="60" r="52" fill="${t.sheet}"/><g clip-path="url(#${id})" stroke="${ink}" stroke-width="4.5" stroke-linejoin="round"><path d="${wave(58, 8, 26)}" fill="${t.brand}"/><path d="${wave(82, 6, 30)}" fill="${t.sun}"/></g><circle cx="60" cy="31" r="10" fill="${t.sun}" stroke="${ink}" stroke-width="4.5"/><circle cx="60" cy="60" r="52" fill="none" stroke="${ink}" stroke-width="5"/></svg>`;
}

// The shariff.cc mark (the site's git-branch S), used only next to the website link in the docs.
export function siteLogoSVG(t, size = 64) {
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}"><rect x="4" y="4" width="112" height="112" rx="24" fill="${t.brand}" stroke="${t['brand-ink']}" stroke-width="4"/><path d="M84 30 H52 a16 16 0 0 0 0 32 H76 a16 16 0 0 1 0 32 H40" fill="none" stroke="${t['brand-ink']}" stroke-width="9" stroke-linecap="round"/><g fill="${t['brand-node']}" stroke="${t['brand-ink']}" stroke-width="4.5"><circle cx="84" cy="30" r="8.5"/><circle cx="64" cy="62" r="8.5"/><circle cx="40" cy="94" r="8.5"/></g></svg>`;
}
