// Generic text + source code / markup mimetypes.
import { plain, code, col } from './_kit.mjs';

// ---- marks (local space, about -12..12) ----
const textLines = (g) =>
	g.h.small ? g.line('M-9 -7h18M-9 0h18M-9 7h12') : g.line('M-9 -9h18M-9 -3h18M-9 3h18M-9 9h11');

const chevrons = (g, slash = true) =>
	g.line('M-5 -7l-6.5 7l6.5 7M5 -7l6.5 7l-6.5 7') + (slash ? g.line('M2.5 -10l-5 20') : '');

const braces = (g) =>
	g.line('M-4 -11q-4 0-4 4v3.5q0 3.5-3.5 3.5q3.5 0 3.5 3.5v3.5q0 4 4 4M4 -11q4 0 4 4v3.5q0 3.5 3.5 3.5q-3.5 0-3.5 3.5v3.5q0 4-4 4');

const prompt = (g) => g.line('M-10 -7l7 7l-7 7M1 8h10');

const python = (g, h) =>
	g.rect(-11, -11, 13.5, 13.5, 4.5, { fill: col(h, 'cyan', 2) }) +
	g.rect(-2.5, -2.5, 13.5, 13.5, 4.5, { fill: col(h, 'sun', 0) }) +
	(h.small ? '' : g.circle(-6.5, -6.5, 1.6, { fill: h.ink, stroke: false }) + g.circle(6.5, 6.5, 1.6, { fill: h.ink, stroke: false }));

const cArc = (g, cx = 0, r = 11) => {
	const dx = r * 0.766;
	const dy = r * 0.643;
	return g.line(`M${cx + dx} ${-dy}A${r} ${r} 0 1 0 ${cx + dx} ${dy}`, { sw: g.sw * 1.35 });
};
const cMark = (g) => cArc(g);
const cppMark = (g) => cArc(g, -4, 8.5) + g.line('M8 -8.5v7M4.5 -5h7M8 1.5v7M4.5 5h7');
const csMark = (g) => cArc(g, -4, 8.5) + g.line('M6 -5.5l-1 11M10 -5.5l-1 11M3.5 -2h8M3 2h8');

const java = (g, h) =>
	g.path('M-9 -2h14v5q0 7-7 7q-7 0-7-7Z', { fill: col(h, 'orange', 1) }) +
	g.line('M5 0q5 0 5 3.5t-5 3.5') +
	(h.small ? '' : g.line('M-5 -11q-2 2 0 4.5M-0.5 -11q-2 2 0 4.5') + g.line('M-11 13h17'));

const gopher = (g, h) =>
	g.path('M-10 12v-12q0-10 10-10t10 10v12', { fill: col(h, 'cyan', 1) }) +
	g.circle(-4.2, -2, 3.8, { fill: h.paper }) +
	g.circle(4.2, -2, 3.8, { fill: h.paper }) +
	(h.small ? '' : g.circle(-3.3, -2, 1.3, { fill: h.ink, stroke: false }) + g.circle(5.1, -2, 1.3, { fill: h.ink, stroke: false }) + g.path('M-2 4q2 2 4 0', { fill: 'none' }));

const crab = (g, h) =>
	(h.small ? '' : g.line('M-8 7l-3 4M8 7l3 4M-6 -1l-3 -4M6 -1l3 -4')) +
	g.path('M-10 4a10 6.5 0 1 0 20 0a10 6.5 0 1 0 -20 0Z', { fill: col(h, 'orange', 2) }) +
	g.circle(-9, -7, 3.2, { fill: col(h, 'orange', 1) }) +
	g.circle(9, -7, 3.2, { fill: col(h, 'orange', 1) }) +
	(h.small ? '' : g.circle(-3, 2, 1.3, { fill: h.ink, stroke: false }) + g.circle(3, 2, 1.3, { fill: h.ink, stroke: false }));

const php = (g, h) =>
	g.path('M-12 0a12 8 0 1 0 24 0a12 8 0 1 0 -24 0Z', { fill: col(h, 'violet', 1) }) +
	(h.small ? '' : g.line('M-5 5l2-10h3.5q3 0 2.4 3t-3.4 3h-3.4'));

const gem = (g, h) =>
	g.path('M-6 -9h12l6 6l-12 13l-12 -13Z', { fill: col(h, 'rose', 2) }) +
	(h.small ? g.line('M-12 -3h24') : g.line('M-12 -3h24M-4 -3l4 13l4 -13M-6 -9l2 6M6 -9l-2 6'));

const jsMark = (g, h) =>
	g.rect(-11, -11, 22, 22, 4, { fill: col(h, 'sun', 0) }) +
	g.line('M-2 -4v8q0 3.5-3 3.5q-2 0-3-1.5') +
	(h.small ? '' : g.line('M8.5 -2.5q-1-1.5-2.8-1.5q-2.5 0-2.5 2.2q0 1.6 2.6 2.5q2.8 0.9 2.8 2.8q0 2.5-2.9 2.5q-1.9 0-2.9-1.6'));

const tsMark = (g, h) =>
	g.rect(-11, -11, 22, 22, 4, { fill: col(h, 'cyan', 2) }) +
	g.line('M-8 -4h9M-3.5 -4v11.5') +
	(h.small ? '' : g.line('M9 -2.5q-1-1.5-2.8-1.5q-2.5 0-2.5 2.2q0 1.6 2.6 2.5q2.8 0.9 2.8 2.8q0 2.5-2.9 2.5q-1.9 0-2.9-1.6'));

const drop = (g, h) =>
	g.path('M0 -12q9 9.5 9 15a9 9 0 0 1 -18 0q0-5.5 9-15Z', { fill: col(h, 'violet', 1) }) +
	(h.small ? '' : g.line('M-4 3q0 3.5 3.5 4.5'));

const xmlMark = (g, h) =>
	g.line('M-6 -7l-6 7l6 7M6 -7l6 7l-6 7') +
	g.circle(-2.6, 0, 1.8, { fill: h.ink, stroke: false }) +
	g.circle(2.6, 0, 1.8, { fill: h.ink, stroke: false });

const markdown = (g) =>
	g.rect(-12.5, -9, 25, 18, 3, { fill: g.h.paper }) + g.line('M-8 5v-10l4 5l4-5v10M7 -5v10M3.5 1.5l3.5 3.5l3.5-3.5');

const yaml = (g) => g.line('M-10 -9h12M-6 -3h2M-1 -3h10M-6 3h2M-1 3h8M-10 9h12');

const toml = (g) => g.line('M-6 -11h-4v8h4M6 -11h4v8h-4M-3 -7h6M-10 3h20M-10 9h14');

const hammer = (g, h) =>
	`<g transform="rotate(-35)">` +
	g.rect(-2.2, -4, 4.4, 16, 1.5, { fill: col(h, 'orange', 1) }) +
	g.rect(-10, -10, 18, 7, 2, { fill: col(h, 'slate', 1) }) +
	`</g>`;

const cmake = (g, h) =>
	g.path('M0 -11v21h-11Z', { fill: col(h, 'cyan', 1) }) +
	g.path('M0 -11l11 21h-11Z', { fill: col(h, 'mint', 2) }) +
	(h.small ? '' : g.path('M-11 10l11 -7l11 7Z', { fill: col(h, 'rose', 0) }));

const cylinder = (g, h) =>
	g.path('M-9 -7v14a9 3.5 0 0 0 18 0v-14', { fill: col(h, 'peri', 0) }) +
	g.path('M-9 -7a9 3.5 0 1 0 18 0a9 3.5 0 1 0 -18 0Z', { fill: h.paper }) +
	(h.small ? '' : g.line('M-9 0a9 3.5 0 0 0 18 0'));

const patch = (g, h) =>
	g.rect(-11.5, -11.5, 12, 12, 3, { fill: col(h, 'mint', 1) }) +
	g.line('M-5.5 -9v7M-9 -5.5h7') +
	g.rect(-0.5, -0.5, 12, 12, 3, { fill: col(h, 'rose', 0) }) +
	g.line('M2 5.5h7');

const logLines = (g, h) => {
	const ys = h.small ? [-7, 0, 7] : [-9, -3, 3, 9];
	const ln = h.small ? [14, 11, 14] : [14, 10, 13, 8];
	return ys.map((y, i) => g.circle(-9.5, y, 1.8, { fill: h.ink, stroke: false }) + g.line(`M-5 ${y}h${ln[i]}`)).join('');
};

const grid = (g, h) =>
	g.rect(-11.5, -9.5, 23, 19, 2, { fill: h.paper }) +
	(h.small ? g.line('M-11.5 0h23M0 -9.5v19') : g.line('M-11.5 -3h23M-11.5 3.3h23M-3.8 -9.5v19M3.8 -9.5v19'));

const sigma = (g) => g.line('M9 -7v-3.5h-17l8.5 10.5l-8.5 10.5h17v-3.5', { sw: g.sw * 1.2 });

// ---- generic ----
const binary = (g, h) => {
	let s = '';
	const on = [1, 0, 1, 0, 1, 1, 1, 0, 0];
	for (let i = 0; i < 9; i++) {
		const x = -10.5 + (i % 3) * 7.5;
		const y = -10.5 + Math.floor(i / 3) * 7.5;
		s += g.rect(x, y, 6, 6, 1.5, { fill: on[i] ? h.b2 : h.paper });
	}
	return s;
};
const question = (g, h) =>
	g.line('M-5.5 -5q0-6.5 5.5-6.5t5.5 5.5q0 3.5-3.5 5q-2 1-2 4.5', { sw: g.sw * 1.3 }) +
	g.circle(0, 10, 2, { fill: h.ink, stroke: false });
const emptySet = (g) => g.circle(0, 0, 8.5) + g.line('M9 -9l-18 18');
const templateLines = (g) =>
	g.rect(-11, -11, 22, 22, 3, { dash: '3 3' }) + (g.h.small ? g.line('M-6 -3h12M-6 3h8') : g.line('M-6 -4h12M-6 1h12M-6 6h8'));

const slate = (h) => h.fam('slate')[0];

export const ICONS = [
	plain(['text-x-generic', 'text-plain'], 'Text', 'slate', textLines),
	plain(['text-x-generic-template'], 'Template', 'slate', templateLines),
	plain(['application-octet-stream'], 'Binary', 'slate', binary),
	plain(['unknown'], 'Unknown', 'slate', question, slate),
	plain(['application-x-zerosize'], 'Empty', 'slate', emptySet, slate),

	code(['text-x-script', 'application-x-shellscript'], 'Shell', (h) => col(h, 'mint', 2), prompt),
	code(['text-x-python', 'text-x-python3'], 'Python', (h) => col(h, 'cyan', 1), python),
	code(['application-x-python-code'], 'Python bytecode', (h) => col(h, 'slate', 1), python),
	code(['text-x-csrc'], 'C', (h) => col(h, 'slate', 2), cMark),
	code(['text-x-chdr'], 'C header', (h) => col(h, 'slate', 2), cMark, true),
	code(['text-x-c++src'], 'C++', (h) => col(h, 'peri', 0), cppMark),
	code(['text-x-c++hdr'], 'C++ header', (h) => col(h, 'peri', 2), cppMark, true),
	code(['text-x-csharp'], 'C#', (h) => col(h, 'violet', 2), csMark),
	code(['text-x-java'], 'Java', (h) => col(h, 'orange', 2), java),
	code(['text-x-go'], 'Go', (h) => col(h, 'cyan', 2), gopher),
	code(['text-rust', 'text-x-rust'], 'Rust', (h) => col(h, 'orange', 1), crab),
	code(['text-x-php', 'application-x-php'], 'PHP', (h) => col(h, 'violet', 1), php),
	code(['text-x-ruby', 'application-x-ruby'], 'Ruby', (h) => col(h, 'rose', 0), gem),
	code(['application-javascript', 'text-javascript', 'application-x-javascript'], 'JavaScript', (h) => col(h, 'sun', 0), jsMark),
	code(['application-typescript', 'text-x-typescript'], 'TypeScript', (h) => col(h, 'c3'), tsMark),
	code(['text-html', 'application-xhtml+xml'], 'HTML', (h) => col(h, 'orange', 0), (g) => chevrons(g)),
	code(['text-css'], 'CSS', (h) => col(h, 'violet', 0), drop),
	code(['application-json'], 'JSON', (h) => col(h, 'mint', 1), braces),
	code(['application-xml', 'text-xml'], 'XML', (h) => col(h, 'slate', 0), xmlMark),
	code(['text-markdown', 'text-x-markdown'], 'Markdown', (h) => col(h, 'mint', 0), markdown),
	code(['application-x-yaml', 'text-x-yaml'], 'YAML', (h) => col(h, 'rose', 0), yaml),
	code(['application-toml'], 'TOML', (h) => col(h, 'orange', 0), toml),
	code(['text-x-makefile'], 'Makefile', (h) => col(h, 'slate', 1), hammer),
	code(['text-x-cmake'], 'CMake', (h) => col(h, 'mint', 1), cmake),
	code(['application-sql', 'text-x-sql'], 'SQL', (h) => col(h, 'peri', 0), cylinder),
	code(['text-x-patch'], 'Patch', (h) => col(h, 'slate', 0), patch),
	code(['text-x-log'], 'Log', (h) => col(h, 'slate', 0), logLines),
	code(['text-csv'], 'CSV', (h) => col(h, 'mint', 1), grid),
	code(['text-x-tex'], 'TeX', (h) => col(h, 'violet', 1), sigma)
];
