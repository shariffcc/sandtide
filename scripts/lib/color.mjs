// Small color toolkit: hex <-> OKLCH, WCAG contrast, gamut mapping.
// No dependencies, so sync-tokens runs on plain Node.

export function hexToRgb(hex) {
	let h = hex.replace('#', '');
	if (h.length === 3) h = [...h].map((c) => c + c).join('');
	return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

export function rgbToHex(rgb) {
	return (
		'#' +
		rgb
			.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0'))
			.join('')
	);
}

const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const fromLinear = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

export function luminance(hex) {
	const [r, g, b] = hexToRgb(hex).map(toLinear);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
	const x = luminance(a);
	const y = luminance(b);
	return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export function hexToOklch(hex) {
	const [r, g, b] = hexToRgb(hex).map(toLinear);
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
	const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
	const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
	return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

function oklchToLinear({ l: L, c, h }) {
	const A = c * Math.cos((h * Math.PI) / 180);
	const B = c * Math.sin((h * Math.PI) / 180);
	const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
	const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
	const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	];
}

const inGamut = (lin) => lin.every((v) => v >= -1e-4 && v <= 1 + 1e-4);

// OKLCH -> hex; if out of sRGB, reduce chroma (keep L and h) until it fits.
export function oklchToHex(lch) {
	let { l, c, h } = lch;
	let lin = oklchToLinear({ l, c, h });
	if (!inGamut(lin)) {
		let lo = 0;
		let hi = c;
		for (let i = 0; i < 30; i++) {
			const mid = (lo + hi) / 2;
			if (inGamut(oklchToLinear({ l, c: mid, h }))) lo = mid;
			else hi = mid;
		}
		lin = oklchToLinear({ l, c: lo, h });
	}
	return rgbToHex(lin.map((v) => fromLinear(Math.min(1, Math.max(0, v)))));
}

// Move OKLCH lightness (hue kept, chroma raised to at least chromaFloor) until
// contrast against bg reaches target. Returns the source untouched if it already passes.
export function fitContrast(hex, bg, target, { chromaFloor = 0 } = {}) {
	if (contrast(hex, bg) >= target) return { hex, shifted: false };
	const src = hexToOklch(hex);
	const darker = luminance(bg) > 0.18; // light background -> go darker
	const c = Math.max(src.c, chromaFloor);
	let lo = darker ? 0 : src.l;
	let hi = darker ? src.l : 1;
	// Binary search for the L nearest the source that still passes.
	for (let i = 0; i < 40; i++) {
		const mid = (lo + hi) / 2;
		const ok = contrast(oklchToHex({ l: mid, c, h: src.h }), bg) >= target;
		if (darker) ok ? (lo = mid) : (hi = mid);
		else ok ? (hi = mid) : (lo = mid);
	}
	const l = darker ? lo : hi;
	return { hex: oklchToHex({ l, c, h: src.h }), shifted: true, from: hex, dl: +(l - src.l).toFixed(3) };
}
