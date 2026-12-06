// System + utility apps: files, settings, software, disks, monitors, accessories.

const f = (n) => +n.toFixed(2);

// Gear outline path: n teeth between radius r (root) and R (tip).
const gearPath = (cx, cy, R, r, n) => {
	const pts = [];
	const step = (Math.PI * 2) / n;
	for (let i = 0; i < n; i++) {
		const a = i * step - Math.PI / 2;
		for (const [da, rad] of [[-0.5, r], [-0.28, R], [0.28, R], [0.5, r]]) {
			pts.push([cx + rad * Math.cos(a + da * step), cy + rad * Math.sin(a + da * step)]);
		}
	}
	return 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';
};
// Pie/donut sector between angles a0..a1 (degrees, 0 = up, clockwise).
const sector = (cx, cy, r0, r1, a0, a1) => {
	const p = (r, a) => {
		const t = ((a - 90) * Math.PI) / 180;
		return `${f(cx + r * Math.cos(t))} ${f(cy + r * Math.sin(t))}`;
	};
	const large = a1 - a0 > 180 ? 1 : 0;
	if (r0 <= 0) return `M${cx} ${cy}L${p(r1, a0)}A${r1} ${r1} 0 ${large} 1 ${p(r1, a1)}Z`;
	return `M${p(r0, a0)}L${p(r1, a0)}A${r1} ${r1} 0 ${large} 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 ${large} 0 ${p(r0, a0)}Z`;
};
const dot = (h, x, y, r = 1.4) => h.circle(x, y, r, { fill: h.ink, stroke: false });
const FOLDER = 'M14 21q0-3 3-3h9l4 4h17q3 0 3 3v20q0 3-3 3H17q-3 0-3-3Z';
const PUZZLE = 'M17 25h7a4 4 0 1 1 8 0h7v7a4 4 0 1 1 0 8v8H32a4 4 0 1 0-8 0h-7v-8a4 4 0 1 0 0-8Z';
const KEYBOARD = (h, fill = h.paper) => {
	let s = h.rect(12, 22, 40, 22, 4, { fill });
	if (!h.small) {
		for (const x of [18, 25, 32, 39, 46]) s += dot(h, x, 29, 1.3);
		for (const x of [21, 28, 35, 42]) s += dot(h, x, 34.5, 1.3);
	}
	return s + h.line(h.small ? 'M20 36h24' : 'M22 39.5h20');
};

export const ICONS = [
	// --- core system ---------------------------------------------------------
	{
		names: ['org.gnome.Nautilus', 'nautilus', 'system-file-manager'],
		label: 'Files',
		family: 'cyan',
		glyph: (h) => h.path(FOLDER, { fill: h.b3 }) + h.path('M14 28h36v17q0 3-3 3H17q-3 0-3-3Z', { fill: h.paper })
	},
	{
		names: ['org.gnome.Settings', 'gnome-control-center', 'preferences-system'],
		label: 'Settings',
		family: 'slate',
		glyph: (h) => h.path(gearPath(32, 32, 18, 13.5, 8), { fill: h.paper }) + h.circle(32, 32, 5.5, { fill: h.b3 })
	},
	{
		names: ['org.gnome.Software', 'gnome-software'],
		label: 'Software',
		family: 'orange',
		glyph: (h) => h.line('M25 25v-4a7 7 0 0 1 14 0v4') +
			h.path('M16 25h32l-2 21q0 3-3 3H21q-3 0-3-3Z', { fill: h.paper }) +
			h.path('M27 33l5 5 5-5', { fill: 'none' }) + h.line('M32 38v-9', {})
	},
	{
		names: ['software-properties', 'software-properties-gtk'],
		label: 'Software & Updates',
		family: 'peri',
		glyph: (h) => h.path('M15 22l17-7 17 7v20l-17 8-17-8Z', { fill: h.paper }) +
			h.line('M15 22l17 7 17-7M32 29v21') +
			h.path(gearPath(42, 42, 9, 6.5, 6), { fill: h.fam('sun')[0] }) + h.circle(42, 42, 2.3, { fill: h.paper })
	},
	{
		names: ['system-software-update', 'update-manager'],
		label: 'Software Updater',
		family: 'mint',
		glyph: (h) => h.line('M46 27a15 15 0 0 0-27-4M18 37a15 15 0 0 0 27 4', { sw: h.gw * 1.2 }) +
			h.line('M19 15v8h8M45 49v-8h-8') + h.line('M32 25v12M27 32l5 5 5-5', { sw: h.gw * 1.2 })
	},
	{
		names: ['synaptic'],
		label: 'Synaptic',
		family: 'sun',
		glyph: (h) => h.rect(14, 30, 36, 19, 3, { fill: h.fam('orange')[1] }) + h.line('M14 37h36') +
			h.rect(27, 33, 10, 4, 1, { fill: h.paper, sw: h.gw * 0.8 }) +
			h.path('M27 13h10v9h6L32 32 21 22h6Z', { fill: h.paper })
	},
	{
		names: ['jockey', 'jockey-gtk', 'software-properties-drivers'],
		label: 'Additional Drivers',
		family: 'slate',
		glyph: (h) => h.rect(12, 20, 40, 22, 3, { fill: h.paper }) +
			h.circle(25, 31, 7, { fill: h.b2 }) + (h.small ? '' : h.line('M25 24v14M18 31h14')) +
			h.rect(37, 25, 10, 6, 1, { fill: h.b3 }) + h.line('M18 42v5h14v-5')
	},
	{
		names: ['org.gnome.tweaks', 'gnome-tweaks'],
		label: 'Tweaks',
		family: 'violet',
		glyph: (h) => h.line('M22 15v34M32 15v34M42 15v34') +
			h.rect(17.5, 21, 9, 7, 2, { fill: h.paper }) + h.rect(27.5, 35, 9, 7, 2, { fill: h.b3 }) +
			h.rect(37.5, 25, 9, 7, 2, { fill: h.paper })
	},
	{
		names: ['org.gnome.Extensions', 'gnome-extensions', 'gnome-shell-extension-prefs'],
		label: 'Extensions',
		family: 'peri',
		glyph: (h) => h.path(PUZZLE, { fill: h.paper })
	},
	{
		names: ['com.mattjakeman.ExtensionManager', 'extension-manager'],
		label: 'Extension Manager',
		family: 'mint',
		shape: (h) => h.disc(),
		glyph: (h) => h.path(PUZZLE, { fill: h.b3 }) +
			h.path('M29 31h6v6h4l-7 7-7-7h4Z', { fill: h.paper, sw: h.gw * 0.9 })
	},
	{
		names: ['ca.desrt.dconf-editor', 'dconf-editor'],
		label: 'dconf Editor',
		family: 'slate',
		glyph: (h) => h.rect(14, 15, 36, 34, 3, { fill: h.paper }) +
			h.rect(18, 20, 6, 6, 1.5, { fill: h.b3 }) + h.line('M28 23h17') +
			h.rect(22, 29, 6, 6, 1.5, { fill: h.fam('orange')[1] }) + h.line('M32 32h13') +
			h.rect(22, 38, 6, 6, 1.5, { fill: h.fam('cyan')[1] }) + h.line('M32 41h10') +
			(h.small ? '' : h.line('M21 26v15h1M21 32h1'))
	},
	{
		names: ['org.gnome.DiskUtility', 'gnome-disks'],
		label: 'Disks',
		family: 'cyan',
		glyph: (h) => h.rect(12, 22, 40, 22, 4, { fill: h.paper }) + h.line('M12 36h40') +
			(h.small ? '' : h.line('M17 40h14')) + h.circle(45, 40, 2.2, { fill: h.fam('mint')[2] }) +
			h.circle(32, 28, 3, { fill: h.b2 })
	},
	{
		names: ['org.gnome.baobab', 'baobab'],
		label: 'Disk Usage Analyzer',
		family: 'sun',
		glyph: (h) => h.path(sector(32, 32, 8, 18, 0, 150), { fill: h.fam('orange')[1] }) +
			h.path(sector(32, 32, 8, 18, 150, 250), { fill: h.fam('cyan')[1] }) +
			h.path(sector(32, 32, 8, 18, 250, 360), { fill: h.paper }) +
			(h.small ? '' : h.path(sector(32, 32, 18, 21, 20, 110), { fill: h.fam('rose')[0] }))
	},
	{
		names: ['org.kde.filelight', 'filelight'],
		label: 'Filelight',
		family: 'cyan',
		shape: (h) => h.disc(),
		glyph: (h) => h.path(sector(32, 32, 0, 15, 0, 120), { fill: h.fam('violet')[1] }) +
			h.path(sector(32, 32, 0, 15, 120, 220), { fill: h.fam('sun')[0] }) +
			h.path(sector(32, 32, 0, 15, 220, 360), { fill: h.paper }) + h.circle(32, 32, 5, { fill: h.b2 })
	},
	{
		names: ['gparted'],
		label: 'GParted',
		family: 'rose',
		glyph: (h) => h.rect(12, 24, 40, 16, 3, { fill: h.paper }) +
			h.path('M12 27q0-3 3-3h11v16H15q-3 0-3-3Z', { fill: h.fam('cyan')[1] }) +
			h.rect(26, 24, 12, 16, 0, { fill: h.fam('sun')[0] }) +
			h.line('M26 47V17M38 47V17', { dash: h.small ? undefined : '0.1 4' })
	},
	{
		names: ['org.gnome.SystemMonitor', 'gnome-system-monitor', 'utilities-system-monitor'],
		label: 'System Monitor',
		family: 'mint',
		glyph: (h) => h.rect(14, 16, 36, 32, 4, { fill: h.paper }) +
			h.line('M17 34h7l3-9 5 15 4-10 3 4h8', { sw: h.gw * 1.15 })
	},
	{
		names: ['htop'],
		label: 'htop',
		family: 'slate',
		glyph: (h) => {
			const [, , s3] = h.fam('slate');
			const bar = (y, w, fill) => h.rect(20, y, w, 4, 1, { fill, stroke: false });
			return h.rect(14, 16, 36, 32, 4, { fill: s3 }) +
				bar(22, 22, h.fam('mint')[1]) + bar(29, 14, h.fam('sun')[0]) + bar(36, 18, h.fam('rose')[0]) +
				h.line('M18 22v18', { stroke: h.paper, sw: h.gw * 0.8 }) + h.line('M46 22v18', { stroke: h.paper, sw: h.gw * 0.8 });
		}
	},
	{
		names: ['stacer'],
		label: 'Stacer',
		family: 'peri',
		glyph: (h) => h.path('M14 42a18 18 0 0 1 36 0Z', { fill: h.paper }) +
			h.path(sector(32, 42, 10, 18, -90, -30), { fill: h.fam('mint')[1] }) +
			h.path(sector(32, 42, 10, 18, 30, 90), { fill: h.fam('rose')[0] }) +
			h.line('M32 42l9-11', { sw: h.gw * 1.3 }) + h.circle(32, 42, 2.6, { fill: h.ink, stroke: false }) + h.line('M14 42h36')
	},
	{
		names: ['bleachbit', 'org.bleachbit.BleachBit', 'bleachbit-root'],
		label: 'BleachBit',
		family: 'rose',
		glyph: (h) => h.line('M42 14L32 32', { sw: h.gw * 1.4 }) +
			h.path('M28 29l9 5-3 6H22l-4-3Z', { fill: h.fam('sun')[0] }) +
			h.path('M18 37h16l2 11H14Z', { fill: h.paper }) + (h.small ? '' : h.line('M20 40v6M25 40v7M30 40v7'))
	},
	{
		names: ['auto-cpufreq'],
		label: 'auto-cpufreq',
		family: 'sun',
		glyph: (h) => h.rect(18, 18, 28, 28, 3, { fill: h.paper }) +
			h.line('M24 14v4M32 14v4M40 14v4M24 46v4M32 46v4M40 46v4M14 24h4M14 32h4M14 40h4M46 24h4M46 32h4M46 40h4') +
			h.path('M34 21l-8 12h6l-2 10 8-12h-6Z', { fill: h.fam('orange')[1] })
	},
	{
		names: ['org.gnome.PowerStats', 'gnome-power-statistics'],
		label: 'Power Statistics',
		family: 'mint',
		glyph: (h) => h.rect(13, 22, 34, 20, 3, { fill: h.paper }) + h.rect(47, 28, 4, 8, 1, { fill: h.b3 }) +
			h.rect(17, 26, 16, 12, 1, { fill: h.b3, stroke: false }) + h.rect(13, 22, 34, 20, 3)
	},
	{
		names: ['org.gnome.Logs', 'gnome-logs'],
		label: 'Logs',
		family: 'orange',
		glyph: (h) => h.rect(15, 14, 34, 36, 3, { fill: h.paper }) +
			[21, 28, 35, 42].map((y, i) => dot(h, 21, y, 1.8) + h.line(`M26 ${y}h${[16, 12, 18, 9][i]}`)).join('')
	},

	// --- accessories -------------------------------------------------------
	{
		names: ['org.gnome.Calculator', 'gnome-calculator', 'accessories-calculator'],
		label: 'Calculator',
		family: 'slate',
		glyph: (h) => {
			let s = h.rect(17, 13, 30, 38, 4, { fill: h.paper }) + h.rect(21, 17, 22, 8, 1.5, { fill: h.b2 });
			if (h.small) return s + h.rect(21, 30, 9, 7, 1.5, { fill: h.fam('orange')[1] }) + h.rect(34, 30, 9, 16, 1.5, { fill: h.b3 });
			for (const y of [29, 36, 43]) for (const x of [21, 29]) s += h.rect(x, y, 5, 4, 1, { fill: h.b1, sw: h.gw * 0.7 });
			return s + h.rect(37, 29, 6, 4, 1, { fill: h.fam('orange')[1], sw: h.gw * 0.7 }) + h.rect(37, 36, 6, 11, 1, { fill: h.b3, sw: h.gw * 0.7 });
		}
	},
	{
		names: ['org.gnome.Characters', 'gnome-characters'],
		label: 'Characters',
		family: 'peri',
		glyph: (h) => h.rect(15, 15, 34, 34, 4, { fill: h.paper }) +
			h.line('M22 43l10-22 10 22M26 35h12', { sw: h.gw * 1.3 }) + h.line('M33 13l4-4', { sw: h.gw * 1.2 })
	},
	{
		names: ['org.gnome.clocks', 'gnome-clocks'],
		label: 'Clocks',
		family: 'sun',
		shape: (h) => h.disc(),
		glyph: (h) => h.circle(32, 32, 18, { fill: h.paper }) +
			(h.small ? '' : h.line('M32 17v3M32 44v3M17 32h3M44 32h3')) +
			h.line('M32 32V22M32 32l7 4', { sw: h.gw * 1.2 }) + h.circle(32, 32, 1.8, { fill: h.ink, stroke: false })
	},
	{
		names: ['org.gnome.font-viewer', 'gnome-font-viewer'],
		label: 'Fonts',
		family: 'violet',
		glyph: (h) => h.line('M14 45l9-26 9 26M17.5 36h11', { sw: h.gw * 1.3 }) +
			h.circle(42, 39, 6, { fill: h.b3, sw: h.gw * 1.2 }) + h.line('M48 32v13', { sw: h.gw * 1.2 })
	},
	{
		names: ['org.gnome.Yelp', 'yelp', 'help-browser'],
		label: 'Help',
		family: 'rose',
		shape: (h) => h.disc(),
		glyph: (h) => h.circle(32, 32, 17, { fill: h.paper }) +
			h.path(sector(32, 32, 8, 17, -25, 25), { fill: h.b3 }) + h.path(sector(32, 32, 8, 17, 155, 205), { fill: h.b3 }) +
			h.path(sector(32, 32, 8, 17, 65, 115), { fill: h.b3 }) + h.path(sector(32, 32, 8, 17, 245, 295), { fill: h.b3 }) +
			h.circle(32, 32, 8, { fill: h.b1 })
	},
	{
		names: ['ibus-setup', 'ibus', 'org.freedesktop.IBus.Setup'],
		label: 'IBus Preferences',
		family: 'cyan',
		glyph: (h) => KEYBOARD(h)
	},
	{
		names: ['openbangla-keyboard'],
		label: 'OpenBangla Keyboard',
		family: 'mint',
		glyph: (h) => h.rect(14, 14, 36, 36, 6, { fill: h.paper }) +
			h.line('M19 23h26', { sw: h.gw * 1.4 }) +
			h.line('M27 23v6q-6 0-6 6t6 6q5 0 6-5M37 23v20', { sw: h.gw * 1.2 })
	},
	{
		names: ['preferences-desktop-locale', 'gnome-language-selector'],
		label: 'Language Support',
		family: 'peri',
		glyph: (h) => h.circle(28, 33, 14, { fill: h.paper }) +
			(h.small ? '' : h.line('M14 33h28M28 19q-7 7 0 28M28 19q7 7 0 28')) +
			h.path('M36 14h14v10h-6l-4 4v-4h-4Z', { fill: h.fam('sun')[0] })
	},
	{
		names: ['session-properties', 'gnome-session-properties'],
		label: 'Startup Applications',
		family: 'orange',
		glyph: (h) => h.path('M32 13q9 7 9 19l-3 8H26l-3-8q0-12 9-19Z', { fill: h.paper }) +
			h.circle(32, 28, 3.5, { fill: h.fam('cyan')[1] }) +
			h.path('M23 32l-6 7 7 1ZM41 32l6 7-7 1Z', { fill: h.b3 }) +
			h.path('M28 40h8l-4 10Z', { fill: h.fam('sun')[0] })
	},
	{
		names: ['solaar'],
		label: 'Solaar',
		family: 'slate',
		glyph: (h) => h.path('M20 30a9 9 0 0 1 18 0v11a9 9 0 0 1-18 0Z', { fill: h.paper }) +
			h.line('M29 21v8') +
			h.line('M42 22a7 7 0 0 1 0 10M46 18a12 12 0 0 1 0 18', { stroke: h.ink })
	},
	{
		names: ['timeshift'],
		label: 'Timeshift',
		family: 'cyan',
		glyph: (h) => h.circle(32, 33, 13, { fill: h.paper }) +
			h.line('M17 23a17 17 0 1 1-2 12', { sw: h.gw * 1.1 }) + h.line('M13 18l4 5 6-2') +
			h.line('M32 26v7l5 3')
	},
	{
		names: ['org.flameshot.Flameshot', 'flameshot'],
		label: 'Flameshot',
		family: 'violet',
		glyph: (h) => h.path('M32 13q12 9 12 22a12 12 0 0 1-24 0q0-7 5-12q0 6 4 7q-2-10 3-17Z', { fill: h.fam('orange')[1] }) +
			h.path('M32 34q5 4 5 8a5 5 0 0 1-10 0q0-4 5-8Z', { fill: h.fam('sun')[0] })
	},
	{
		names: ['org.gnome.Screenshot', 'gnome-screenshot', 'applets-screenshooter'],
		label: 'Screenshot',
		family: 'peri',
		glyph: (h) => h.line('M14 22v-6h6M44 16h6v6M50 42v6h-6M20 48h-6v-6', { sw: h.gw * 1.2 }) +
			h.rect(20, 24, 24, 17, 3, { fill: h.paper }) + h.circle(32, 32.5, 5, { fill: h.b3 })
	},
	{
		names: ['org.gnome.Weather', 'gnome-weather'],
		label: 'Weather',
		family: 'cyan',
		glyph: (h) => h.circle(26, 26, 9, { fill: h.fam('sun')[0] }) +
			h.path('M22 46a7 7 0 0 1 1-14a10 10 0 0 1 19 1a7 7 0 0 1 1 13Z', { fill: h.paper })
	},
	{
		names: ['org.gnome.Maps', 'gnome-maps'],
		label: 'Maps',
		family: 'mint',
		glyph: (h) => h.path('M13 20l12-4 14 4 12-4v28l-12 4-14-4-12 4Z', { fill: h.paper }) +
			h.line('M25 16v28M39 20v28') +
			h.path('M39 13a7 7 0 0 1 7 7q0 5-7 12q-7-7-7-12a7 7 0 0 1 7-7Z', { fill: h.fam('rose')[0] }) +
			h.circle(39, 20, 2, { fill: h.paper })
	},
	{
		names: ['org.gnome.Contacts', 'gnome-contacts'],
		label: 'Contacts',
		family: 'orange',
		glyph: (h) => h.rect(16, 14, 32, 36, 4, { fill: h.paper }) +
			h.circle(32, 27, 6, { fill: h.b2 }) + h.path('M21 44a11 9 0 0 1 22 0Z', { fill: h.b2 })
	},
	{
		names: ['org.gnome.Calendar', 'gnome-calendar'],
		label: 'Calendar',
		family: 'rose',
		glyph: (h) => {
			let s = h.rect(14, 17, 36, 32, 4, { fill: h.paper }) +
				h.path('M14 21q0-4 4-4h28q4 0 4 4v5H14Z', { fill: h.b3 }) + h.line('M23 13v7M41 13v7');
			if (!h.small) for (const y of [32, 39]) for (const x of [21, 28, 35, 42]) s += dot(h, x, y, 1.4);
			return s + h.rect(33, 36, 6, 6, 1, { fill: h.fam('sun')[0], sw: h.gw * 0.8 });
		}
	},
	{
		names: ['org.gnome.Gnote', 'gnote'],
		label: 'Notes',
		family: 'sun',
		glyph: (h) => h.path('M16 16h32v22L38 48H16Z', { fill: h.paper }) +
			h.path('M48 38H40q-2 0-2 2v8Z', { fill: h.fam('orange')[1] }) +
			h.line(h.small ? 'M21 25h20M21 32h12' : 'M21 24h20M21 30h18M21 36h12')
	},
	{
		names: ['hwloc', 'lstopo'],
		label: 'Hardware Locality',
		family: 'slate',
		glyph: (h) => h.rect(13, 15, 38, 34, 3, { fill: h.paper }) +
			h.rect(17, 19, 30, 7, 1.5, { fill: h.fam('mint')[1] }) +
			h.rect(17, 30, 13, 15, 1.5, { fill: h.fam('sun')[0] }) + h.rect(34, 30, 13, 15, 1.5, { fill: h.fam('sun')[0] }) +
			(h.small ? '' : h.rect(20, 38, 7, 4, 1, { fill: h.paper, sw: h.gw * 0.7 }) + h.rect(37, 38, 7, 4, 1, { fill: h.paper, sw: h.gw * 0.7 }))
	},
	{
		names: ['dlog'],
		label: 'DLog',
		family: 'violet',
		glyph: (h) => h.rect(18, 13, 28, 38, 3, { fill: h.paper }) + h.rect(18, 13, 7, 38, 3, { fill: h.b3 }) +
			h.line('M30 24h11M30 31h11M30 38h7') + (h.small ? '' : h.line('M14 20h6M14 32h6M14 44h6'))
	},
	{
		names: ['trackabi'],
		label: 'Trackabi',
		family: 'mint',
		glyph: (h) => h.line('M28 13h8M32 13v5M44 20l3-3', { sw: h.gw * 1.2 }) +
			h.circle(32, 34, 15, { fill: h.paper }) +
			h.path(sector(32, 34, 0, 11, 0, 110), { fill: h.b3 }) + h.line('M32 34V23')
	},
	{
		names: ['org.gnome.FileRoller', 'file-roller'],
		label: 'Archive Manager',
		family: 'orange',
		glyph: (h) => h.path('M14 24h36v22q0 3-3 3H17q-3 0-3-3Z', { fill: h.b2 }) +
			h.path('M12 18h40v6H12Z', { fill: h.paper }) +
			h.rect(28, 24, 8, 14, 0, { fill: h.paper }) +
			(h.small ? '' : h.line('M28 28h4M32 31h4M28 34h4'))
	}
];
