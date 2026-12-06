// Office, documents, notes, reading. Simplified geometric marks in the Sandtide style.
// Colors only come from h (tile families + tokens); see core.mjs for the helper API.

// A letter-like stroke with an ink rim: wide ink line under a colored line.
const rimmed = (h, d, color, w = h.small ? 3 : 5) => h.line(d, { sw: w + 2 * h.gw }) + h.line(d, { stroke: color, sw: w });

const star = (cx, cy, R, r) => {
	let d = '';
	for (let i = 0; i < 10; i++) {
		const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R;
		d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
	}
	return d + 'Z';
};

// LibreOffice family: folded page, fold tinted with the component color, glyph on the page.
const lo = (names, label, family, glyph) => ({ names, label, family, shape: (h) => h.page(h.paper, h.b3), glyph });

export const ICONS = [
	lo(['libreoffice-startcenter', 'libreoffice-main', 'org.libreoffice.LibreOffice', 'libreoffice', 'libreoffice-oasis-master-document'], 'LibreOffice', 'slate', (h) =>
		h.rect(18, 25, 10, 10, 2, { fill: h.fam('cyan')[1] }) +
		h.rect(31, 25, 10, 10, 2, { fill: h.fam('mint')[2] }) +
		h.rect(18, 38, 10, 10, 2, { fill: h.fam('orange')[1] }) +
		h.rect(31, 38, 10, 10, 2, { fill: h.fam('sun')[0] })
	),
	lo(['libreoffice-writer', 'org.libreoffice.LibreOffice.writer'], 'Writer', 'cyan', (h) =>
		h.line(h.small ? 'M19 28h18M19 37h24M19 46h16' : 'M19 26h16M19 32h24M19 38h24M19 44h24M19 50h14')
	),
	lo(['libreoffice-calc', 'org.libreoffice.LibreOffice.calc'], 'Calc', 'mint', (h) =>
		h.rect(18, 24, 26, 26, 2, { fill: h.b1 }) +
		h.rect(18, 24, 26, 6, 2, { fill: h.b2, stroke: false }) +
		h.line(h.small ? 'M27 24v26M18 37h26' : 'M27 24v26M35.5 24v26M18 30.5h26M18 37h26M18 43.5h26') +
		h.rect(18, 24, 26, 26, 2, {})
	),
	lo(['libreoffice-impress', 'org.libreoffice.LibreOffice.impress'], 'Impress', 'orange', (h) =>
		h.rect(17, 24, 28, 19, 2, { fill: h.b1 }) +
		h.rect(21, 34, 5, 6, 1, { fill: h.b3 }) +
		h.rect(28.5, 29, 5, 11, 1, { fill: h.b2 }) +
		h.rect(36, 31.5, 5, 8.5, 1, { fill: h.b3 }) +
		h.line('M31 43v6M25 49h12')
	),
	lo(['libreoffice-draw', 'org.libreoffice.LibreOffice.draw'], 'Draw', 'sun', (h) =>
		h.path('M17 47l8-15l8 15Z', { fill: h.b3 }) + h.circle(36, 32, 7, { fill: h.fam('cyan')[1] })
	),
	lo(['libreoffice-math', 'org.libreoffice.LibreOffice.math'], 'Math', 'peri', (h) => rimmed(h, 'M40 26H21l9 11l-9 11h19', h.b3, h.small ? 2.4 : 3.5)),
	lo(['libreoffice-base', 'org.libreoffice.LibreOffice.base'], 'Base', 'violet', (h) =>
		h.path('M19 27v18a12 4 0 0 0 24 0V27', { fill: h.b2 }) +
		(h.small ? '' : h.line('M19 36a12 4 0 0 0 24 0')) +
		h.path('M19 27a12 4 0 1 0 24 0a12 4 0 1 0-24 0Z', { fill: h.paper })
	),
	{
		names: ['onlyoffice-desktopeditors', 'org.onlyoffice.desktopeditors', 'onlyoffice'],
		label: 'ONLYOFFICE',
		family: 'slate',
		glyph: (h) => {
			const layer = (y, f) => h.path(`M32 ${y - 8}L49 ${y}L32 ${y + 8}L15 ${y}Z`, { fill: f });
			return layer(40, h.fam('rose')[2]) + layer(32, h.fam('mint')[2]) + layer(24, h.fam('cyan')[1]);
		}
	},
	{
		names: ['wps-office2019-kprometheus', 'wps-office', 'com.wps.Office'],
		label: 'WPS Office',
		family: 'orange',
		glyph: (h) => rimmed(h, 'M16 22L24 44L32 28L40 44L48 22', h.b3)
	},
	{
		names: ['org.gnome.Evince', 'evince', 'org.gnome.Papers', 'papers'],
		label: 'Document Viewer',
		family: 'peri',
		glyph: (h) =>
			h.rect(15, 13, 25, 33, 3, { fill: h.paper }) +
			h.line(h.small ? 'M20 21h14M20 28h10' : 'M20 20h15M20 25h15M20 30h9') +
			h.line('M42 42l6 6', { sw: h.gw * 2.2 }) +
			h.circle(36, 36, 8.5, { fill: h.b3 })
	},
	{
		names: ['org.kde.okular', 'okular'],
		label: 'Okular',
		family: 'cyan',
		glyph: (h) =>
			h.path('M13 32Q32 12 51 32Q32 52 13 32Z', { fill: h.paper }) +
			h.circle(32, 32, 8, { fill: h.b3 }) +
			h.circle(32, 32, 3.2, { fill: h.ink, stroke: false })
	},
	{
		names: ['calibre-gui', 'calibre', 'com.calibre_ebook.calibre', 'calibre-ebook-viewer'],
		label: 'Calibre',
		family: 'orange',
		glyph: (h) =>
			h.rect(15, 20, 7, 27, 1.5, { fill: h.b3 }) +
			h.rect(23, 15, 8, 32, 1.5, { fill: h.paper }) +
			h.rect(32, 21, 6, 26, 1.5, { fill: h.fam('cyan')[2] }) +
			h.rect(40, 21, 6, 26, 1.5, { fill: h.b2, transform: 'rotate(14 40 47)' }) +
			h.line('M13 48h38')
	},
	{
		names: ['com.github.johnfactotum.Foliate', 'foliate'],
		label: 'Foliate',
		family: 'sun',
		glyph: (h) =>
			h.path('M32 22Q24 16 14 18V45Q24 43 32 48Z', { fill: h.paper }) +
			h.path('M32 22Q40 16 50 18V45Q40 43 32 48Z', { fill: h.paper }) +
			h.path('M39 18.6V31l3-2.5l3 2.5V17.6', { fill: h.b3 })
	},
	{
		names: ['obsidian', 'md.obsidian.Obsidian'],
		label: 'Obsidian',
		family: 'violet',
		glyph: (h) =>
			h.path('M32 13L45 27L40 49H24L19 27Z', { fill: h.b2 }) +
			h.path('M32 13L45 27L40 49L32 40Z', { fill: h.b3 }) +
			h.line('M19 27L32 40L24 49')
	},
	{
		names: ['joplin', 'net.cozic.joplin_desktop', '@joplinapp-desktop'],
		label: 'Joplin',
		family: 'cyan',
		glyph: (h) => rimmed(h, 'M38 16V35a7.5 7.5 0 0 1-15 0', h.b3, h.small ? 3.5 : 6)
	},
	{
		names: ['logseq', 'com.logseq.Logseq'],
		label: 'Logseq',
		family: 'mint',
		glyph: (h) =>
			h.line('M22 24L41 27M22 24L30 42M41 27L30 42') +
			h.circle(22, 24, 6, { fill: h.paper }) +
			h.circle(41, 27, 5, { fill: h.b2 }) +
			h.circle(30, 42, 7.5, { fill: h.b3 })
	},
	{
		names: ['notion-app', 'notion-desktop', 'notion-app-enhanced', 'notion-snap-reborn'],
		label: 'Notion',
		family: 'slate',
		glyph: (h) =>
			h.path('M18 18l6-4h22v31l-6 4H18Z', { fill: h.b3 }) +
			h.rect(18, 18, 22, 31, 1.5, { fill: h.paper }) +
			h.line('M24 42V25l10 17V25', { sw: h.small ? h.gw : h.gw * 1.8 })
	},
	{
		names: ['anki', 'net.ankiweb.Anki'],
		label: 'Anki',
		family: 'cyan',
		glyph: (h) =>
			h.rect(16, 16, 22, 30, 3, { fill: h.b3, transform: 'rotate(-12 27 31)' }) +
			h.rect(24, 18, 23, 30, 3, { fill: h.paper, transform: 'rotate(6 35 33)' }) +
			h.path(star(35.5, 33.5, 8, 3.6), { fill: h.fam('orange')[1] })
	},
	{
		names: ['com.github.xournalpp.xournalpp', 'xournalpp', 'xournal'],
		label: 'Xournal++',
		family: 'rose',
		glyph: (h) =>
			h.rect(14, 13, 26, 35, 3, { fill: h.paper }) +
			h.line(h.small ? 'M19 22h16M19 31h16' : 'M19 21h16M19 27h16M19 33h12M19 39h9', { stroke: h.small ? h.ink : h.fam('slate')[2] }) +
			h.group(h.rect(38, 14, 7, 25, 2, { fill: h.b3 }) + h.path('M38 39h7l-3.5 7Z', { fill: h.paper }), 'rotate(32 41 30)')
	},
	{
		names: ['zotero', 'org.zotero.Zotero', 'zotero7'],
		label: 'Zotero',
		family: 'rose',
		glyph: (h) => rimmed(h, 'M20 19H44L20 45H44', h.b3)
	},
	{
		names: ['org.gnome.SimpleScan', 'simple-scan', 'scanner'],
		label: 'Document Scanner',
		family: 'slate',
		glyph: (h) =>
			h.rect(14, 15, 36, 7, 2.5, { fill: h.b2, transform: 'rotate(-14 14 30)' }) +
			h.path('M14 30h36v14q0 3-3 3H17q-3 0-3-3Z', { fill: h.paper }) +
			h.line('M14 35h36') +
			h.circle(44, 41, 2, { fill: h.fam('mint')[2], sw: h.small ? h.gw * 0.6 : 1 })
	},
	{
		names: ['scribus', 'net.scribus.Scribus'],
		label: 'Scribus',
		family: 'peri',
		glyph: (h) =>
			h.path('M32 13L43 31L35 49H29L21 31Z', { fill: h.b3 }) + h.line('M32 35v14') + h.circle(32, 31, 3, { fill: h.paper })
	},
	{
		names: ['org.gnome.gitlab.somas.Apostrophe', 'apostrophe'],
		label: 'Apostrophe',
		family: 'violet',
		glyph: (h) => h.path('M34 15a8 8 0 0 1 6 13q-4 8-13 13l-2-3q5-4 6-8a8 8 0 0 1 3-15Z', { fill: h.b3 }) + h.line('M16 46h32')
	},
	{
		names: ['gnumeric', 'org.gnome.Gnumeric'],
		label: 'Gnumeric',
		family: 'sun',
		glyph: (h) =>
			h.rect(14, 15, 36, 34, 3, { fill: h.paper }) +
			(h.small ? '' : h.line('M14 23h36M23 15v34', { sw: 1 })) +
			rimmed(h, 'M19 42l9-9l6 5l10-12', h.b3, h.small ? 1.6 : 2.5)
	}
];
