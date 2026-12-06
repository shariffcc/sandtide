// App + mimetype icon framework. Every icons/src/apps/*.mjs and icons/src/mimetypes/*.mjs
// module exports a list of definitions; render.mjs draws each one with iconSVG().
//
// Definition:
//   {
//     names:  ['org.gnome.Nautilus', 'nautilus'],   // every Icon= name this icon answers to
//     label:  'Files',                              // for the contact sheet
//     family: 'cyan',                               // tile family (see FAMILIES)
//     shape:  (h) => svg,   // optional: replaces the default tile (silhouette + shadow + outline)
//     glyph:  (h) => svg,   // the drawing on top, in the 64x64 box (content area ~16..48)
//   }
//
// Rules: no hex values (colors come from h), no <text> (fonts differ per machine), no
// gradients or blur. Flat fills, ink outline (h.sw), hard offset shadow (h.shadow).
// h.small is true for the 16/24 px buckets: drop fine detail there.

import { FAMILIES, luminance, LIGHT_FILL } from '../folders.mjs';

export { FAMILIES };

// 64-unit geometry
export const TILE = 'M19 6h26a13 13 0 0 1 13 13v26a13 13 0 0 1-13 13H19A13 13 0 0 1 6 45V19A13 13 0 0 1 19 6Z';
export const CIRCLE = 'M32 6a26 26 0 1 0 0 52a26 26 0 1 0 0-52Z';
// Page with a folded corner (mimetypes): body + fold
export const PAGE = 'M15 6h24l12 12v37q0 3-3 3H15q-3 0-3-3V9q0-3 3-3Z';
export const PAGE_FOLD = 'M39 6v9q0 3 3 3h9';

const fmt = (n) => +n.toFixed(2);

export function helpers(def, t, opts = {}) {
	const dark = !!opts.dark;
	const sw = opts.sw ?? 1.5; // outline width
	const gw = opts.gw ?? sw; // glyph stroke width
	const k = opts.shadowK ?? 1;
	const pop = dark ? t.line : t.pop;
	const fam = (name) => FAMILIES[name].map((n) => t[n]);
	const [b1, b2, b3] = fam(def.family || 'slate');
	// dark ink on light tiles (custom shapes such as mimetype pages keep the dark surface)
	const ink = dark && (def.shape || luminance(b1) < LIGHT_FILL) ? t.muted : t.edge;

	const attrs = (o = {}) => {
		const fill = o.fill ?? 'none';
		const stroke = o.stroke === undefined ? ink : o.stroke;
		let a = ` fill="${fill}"`;
		if (stroke) {
			a += ` stroke="${stroke}" stroke-width="${fmt(o.sw ?? gw)}" stroke-linecap="${o.cap ?? 'round'}" stroke-linejoin="${o.join ?? 'round'}"`;
			if (o.dash) a += ` stroke-dasharray="${o.dash}"`;
		}
		if (o.opacity !== undefined) a += ` opacity="${o.opacity}"`;
		if (o.fillOpacity !== undefined) a += ` fill-opacity="${o.fillOpacity}"`;
		if (o.transform) a += ` transform="${o.transform}"`;
		return a;
	};

	const h = {
		t, // every token of the current mode (+ accent roles): t.paper, t.sheet, t.ink, t.c3 ...
		dark,
		small: !!opts.small,
		sw,
		gw,
		ink, // outline + line glyph color
		pop, // shadow color
		paper: t.sheet, // light surface inside icons (screens, pages)
		b1, // family tiers: light, mid, strong
		b2,
		b3,
		fam, // fam('violet') -> [base, tier2, tier3] for a second color
		// Primitives (64-unit space). o = { fill, stroke (false = none), sw, cap, join, dash, opacity, transform }
		path: (d, o) => `<path d="${d}"${attrs(o)}/>`,
		line: (d, o = {}) => `<path d="${d}"${attrs({ ...o, fill: 'none' })}/>`,
		circle: (cx, cy, r, o) => `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}"${attrs(o)}/>`,
		rect: (x, y, w, hh, r, o) => `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(hh)}" rx="${fmt(r)}"${attrs(o)}/>`,
		group: (inner, transform) => `<g${transform ? ` transform="${transform}"` : ''}>${inner}</g>`,
		// Hard pop shadow of any path, offset like the site's --pop-shadow.
		shadow: (d) => `<path d="${d}" fill="${pop}" transform="translate(${fmt(1.5 * k)} ${fmt(2.5 * k)})"/>`,
		// Silhouette with shadow + fill + ink outline. Use for custom shapes.
		solid: (d, fill = b1) => h.shadow(d) + `<path d="${d}" fill="${fill}" stroke="${ink}" stroke-width="${fmt(sw)}" stroke-linejoin="round"/>`,
		tile: (fill = b1) => h.solid(TILE, fill),
		disc: (fill = b1) => h.solid(CIRCLE, fill),
		page: (fill = h.paper, foldFill = b1) =>
			h.solid(PAGE, fill) + `<path d="${PAGE_FOLD}" fill="${foldFill}" stroke="${ink}" stroke-width="${fmt(sw)}" stroke-linejoin="round"/>`
	};
	return h;
}

export function iconSVG(def, t, opts = {}) {
	const h = helpers(def, t, opts);
	const base = def.shape ? def.shape(h) : h.tile();
	const glyph = def.glyph ? def.glyph(h) : '';
	return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${base}${glyph}</svg>\n`;
}
