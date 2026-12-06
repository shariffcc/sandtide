// Shared building blocks for the mimetype modules (this file exports no ICONS).
// Every mimetype is h.page() with a family-colored fold; groups differ by treatment:
//   generic/media/archive/system: paper page + one bold mark
//   office: page tinted in the family color
//   code: paper page + a colored label band at the bottom (one color per language)

// Mark drawing space: marks are drawn in a local box around (0,0), roughly -12..12, and
// placed with place(). Stroke widths are compensated so they stay h.gw after scaling.
export function local(h, s = 1) {
	const sw = h.gw / s;
	const o2 = (o = {}) => ({ sw, ...o });
	return {
		h,
		s,
		sw,
		path: (d, o) => h.path(d, o2(o)),
		line: (d, o) => h.line(d, o2(o)),
		circle: (cx, cy, r, o) => h.circle(cx, cy, r, o2(o)),
		rect: (x, y, w, hh, r, o) => h.rect(x, y, w, hh, r, o2(o))
	};
}

export const place = (inner, cx, cy, s) => `<g transform="translate(${cx} ${cy}) scale(${s})">${inner}</g>`;

// Mark centers on the page (page spans x 12..51, y 6..58; fold occupies the top right).
export const BODY = [31.5, 35, 1]; // plain page
export const CODE = [31.5, 30, 0.8]; // page with a bottom band

// Tokens: col(h, 'mint', 2) -> family tier (0..2); col(h, 'c3') -> raw token.
export const col = (h, fam, tier) => (tier === undefined ? h.t[fam] : h.fam(fam)[tier]);

// Bottom label band (code group). header: only a colored tab, rest paper.
export function band(h, fill, header = false) {
	const y = 42.5;
	const hh = 9;
	if (!header) return h.rect(12, y, 39, hh, 0, { fill, sw: h.sw });
	return h.rect(12, y, 39, hh, 0, { fill: h.paper, sw: h.sw }) + h.rect(12, y, 15, hh, 0, { fill, sw: h.sw });
}

// Definition builders ---------------------------------------------------------------------
// mark(g, h) draws in local space.
export function plain(names, label, family, mark, fold) {
	return {
		names,
		label,
		family,
		shape: (h) => h.page(h.paper, fold ? fold(h) : h.b2),
		glyph: (h) => place(mark(local(h, BODY[2]), h), BODY[0], BODY[1], BODY[2])
	};
}

export function tinted(names, label, family, mark) {
	return {
		names,
		label,
		family,
		shape: (h) => h.page(h.b1, h.b2),
		glyph: (h) => place(mark(local(h, BODY[2]), h), BODY[0], BODY[1], BODY[2])
	};
}

// bandColor(h) -> fill. Fold takes the band color too.
export function code(names, label, bandColor, mark, header = false) {
	return {
		names,
		label,
		family: 'violet',
		shape: (h) => h.page(h.paper, bandColor(h)),
		glyph: (h) => band(h, bandColor(h), header) + place(mark(local(h, CODE[2]), h), CODE[0], CODE[1], CODE[2])
	};
}

// Small round badge at the lower right of a mark (local space), e.g. shortcut arrow.
export function badge(g, fill, inner) {
	return g.circle(7.5, 7.5, 5.5, { fill }) + inner;
}
export const ARROW_UP_RIGHT = 'M5.5 9.5l4-4M6.5 5.5h3v3';
export const ARROW_DOWN = 'M7.5 4.5v6M5 8l2.5 2.5L10 8';

// Gear outline path centered at 0,0.
export function gearPath(r1, r2, teeth) {
	const pts = [];
	const step = (Math.PI * 2) / teeth;
	for (let i = 0; i < teeth; i++) {
		const a = i * step;
		const w = step * 0.22;
		const p = (r, ang) => `${(r * Math.cos(ang)).toFixed(2)} ${(r * Math.sin(ang)).toFixed(2)}`;
		pts.push(p(r1, a - step / 2 + w), p(r1, a - w * 1.4), p(r2, a - w), p(r2, a + w), p(r1, a + w * 1.4), p(r1, a + step / 2 - w));
	}
	return 'M' + pts.join('L') + 'Z';
}
