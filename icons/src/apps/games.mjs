// Games + launchers. Simplified geometric marks in the Sandtide style.
// Colors only come from h (tile families + tokens); see core.mjs for the helper API.

const rimmed = (h, d, color, w = h.small ? 3 : 5) => h.line(d, { sw: w + 2 * h.gw }) + h.line(d, { stroke: color, sw: w });

// pixel sprite: rows of '#'/'.' drawn as filled cells (no stroke)
const sprite = (h, rows, x0, y0, c, fill) => {
	let d = '';
	rows.forEach((row, j) => [...row].forEach((ch, i) => ch === '#' && (d += `M${x0 + i * c} ${y0 + j * c}h${c}v${c}h-${c}Z`)));
	return h.path(d, { fill, stroke: false });
};

const INVADER = ['..#.....#..', '...#...#...', '..#######..', '.##.###.##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...'];
const INVADER_S = ['.#...#.', '#######', '##.#.##', '#######', '.#...#.'];

export const ICONS = [
	{
		names: ['steam', 'com.valvesoftware.Steam', 'steam-launcher'],
		label: 'Steam',
		family: 'slate',
		shape: (h) => h.disc(h.b2),
		glyph: (h) =>
			h.line('M24 40L37 27', { sw: h.small ? h.gw * 1.4 : h.gw * 3 }) +
			h.circle(37, 27, 9, { fill: h.paper }) +
			h.circle(37, 27, 4.2, { fill: h.b3 }) +
			h.circle(24, 40, 5.5, { fill: h.paper })
	},
	{
		names: ['net.lutris.Lutris', 'lutris'],
		label: 'Lutris',
		family: 'orange',
		glyph: (h) =>
			h.group(
				h.path('M20 22h24a8 8 0 0 1 8 8l2 10a5 5 0 0 1-9 4l-4-6H23l-4 6a5 5 0 0 1-9-4l2-10a8 8 0 0 1 8-8Z', { fill: h.paper }) +
					h.line('M22 27v8M18 31h8') +
					h.circle(41, 28, 2.3, { fill: h.b3 }) +
					h.circle(46, 33, 2.3, { fill: h.b3 }),
				'translate(32 33) scale(.85) translate(-32 -33)'
			)
	},
	{
		names: ['com.usebottles.bottles', 'bottles'],
		label: 'Bottles',
		family: 'cyan',
		glyph: (h) =>
			h.path('M27.5 16h9v7l5 6v17a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3V29l5-6Z', { fill: h.paper }) +
			h.path('M22.5 35h19v11a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3Z', { fill: h.b3 }) +
			h.rect(26.5, 12, 11, 5, 1.5, { fill: h.fam('orange')[1] })
	},
	{
		names: ['heroic', 'com.heroicgameslauncher.hgl'],
		label: 'Heroic',
		family: 'peri',
		glyph: (h) =>
			h.path('M32 13L47 19V30Q47 43 32 50Q17 43 17 30V19Z', { fill: h.paper }) +
			h.path('M32 13L47 19V30Q47 43 32 50Z', { fill: h.b3 }) +
			h.path('M32 13L47 19V30Q47 43 32 50Q17 43 17 30V19Z', {})
	},
	{
		names: ['org.prismlauncher.PrismLauncher', 'prismlauncher'],
		label: 'Prism Launcher',
		family: 'slate',
		glyph: (h) =>
			h.path('M32 14L48 23L32 32L16 23Z', { fill: h.fam('sun')[0] }) +
			h.path('M16 23L32 32V50L16 41Z', { fill: h.fam('rose')[2] }) +
			h.path('M48 23V41L32 50V32Z', { fill: h.fam('cyan')[2] })
	},
	{
		names: ['minecraft-launcher', 'com.mojang.Minecraft', 'minecraft'],
		label: 'Minecraft Launcher',
		family: 'sun',
		glyph: (h) =>
			h.rect(16, 16, 32, 32, 2, { fill: h.fam('orange')[2] }) +
			h.path('M16 18q0-2 2-2h28q2 0 2 2v9h-4v4h-4v-4h-8v3h-4v-3h-4v5h-4v-5h-4Z', { fill: h.fam('mint')[2] }) +
			(h.small ? '' : h.rect(24, 38, 4, 4, 0, { fill: h.paper, stroke: false }) + h.rect(37, 41, 4, 4, 0, { fill: h.paper, stroke: false }))
	},
	{
		names: ['retroarch', 'org.libretro.RetroArch'],
		label: 'RetroArch',
		family: 'violet',
		glyph: (h) => (h.small ? sprite(h, INVADER_S, 14.5, 22, 5, h.ink) : sprite(h, INVADER, 15.5, 20, 3, h.ink))
	},
	{
		names: ['wine', 'wine-winecfg', 'org.winehq.Wine'],
		label: 'Wine',
		family: 'violet',
		shape: (h) => h.disc(),
		glyph: (h) =>
			h.path('M22 14h20q1 16-10 20q-11-4-10-20Z', { fill: h.paper }) +
			h.path('M22.3 22h19.4q-1.5 10-9.7 12q-8.2-2-9.7-12Z', { fill: h.b3 }) +
			h.line('M32 34v12M24 47h16')
	},
	{
		names: ['net.davidotek.pupgui2', 'protonup-qt'],
		label: 'ProtonUp-Qt',
		family: 'mint',
		glyph: (h) => h.circle(32, 32, 17, { fill: h.paper }) + rimmed(h, 'M32 42V23M24 30l8-8l8 8', h.b3, h.small ? 2.5 : 4)
	},
	{
		names: ['org.gnome.Mines', 'gnome-mines'],
		label: 'Mines',
		family: 'rose',
		glyph: (h) =>
			h.line('M32 15v34M15 32h34M20 20l24 24M44 20L20 44', { sw: h.small ? h.gw : h.gw * 1.6 }) +
			h.circle(32, 32, 10.5, { fill: h.fam('slate')[2] }) +
			h.circle(28.5, 28.5, h.small ? 2.4 : 2.8, { fill: h.paper, stroke: false })
	},
	{
		names: ['org.gnome.Sudoku', 'gnome-sudoku'],
		label: 'Sudoku',
		family: 'sun',
		glyph: (h) =>
			h.rect(15, 15, 34, 34, 3, { fill: h.paper, stroke: false }) +
			h.rect(26.3, 15, 11.4, 11.4, 0, { fill: h.b3, stroke: false }) +
			h.rect(15, 37.7, 11.3, 11.3, 0, { fill: h.fam('cyan')[1], stroke: false }) +
			h.rect(37.7, 26.3, 11.3, 11.4, 0, { fill: h.fam('mint')[2], stroke: false }) +
			h.line('M26.3 15v34M37.7 15v34M15 26.3h34M15 37.7h34', { sw: h.small ? h.gw * 0.7 : h.gw }) +
			h.rect(15, 15, 34, 34, 3, {})
	},
	{
		names: ['org.gnome.Chess', 'gnome-chess'],
		label: 'Chess',
		family: 'peri',
		glyph: (h) =>
			h.path('M26 31h12l-2.5 4l3.5 10H25l3.5-10Z', { fill: h.paper }) +
			h.circle(32, 23, 6.5, { fill: h.paper }) +
			h.rect(20, 44, 24, 6, 2, { fill: h.b3 })
	},
	{
		names: ['gnome-aisleriot', 'org.gnome.Aisleriot', 'sol'],
		label: 'Aisleriot',
		family: 'mint',
		glyph: (h) =>
			h.rect(14, 17, 22, 30, 3, { fill: h.b3, transform: 'rotate(-14 25 32)' }) +
			h.rect(26, 16, 22, 30, 3, { fill: h.paper, transform: 'rotate(8 37 31)' }) +
			h.path('M37.5 38q-8-5-8-9.5a4 4 0 0 1 8-1a4 4 0 0 1 8 1q0 4.5-8 9.5Z', { fill: h.fam('rose')[2] })
	},
	{
		names: ['supertuxkart', 'net.supertuxkart.SuperTuxKart'],
		label: 'SuperTuxKart',
		family: 'cyan',
		glyph: (h) => {
			let s = h.line('M19 14v36', { sw: h.small ? h.gw : h.gw * 1.6 });
			s += h.path('M19 16h28v20H19Z', { fill: h.paper, stroke: false });
			let d = '';
			const rows = h.small ? 2 : 3, cols = h.small ? 2 : 4, cw = 28 / cols, ch = 20 / rows;
			for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if ((i + j) % 2 === 0) d += `M${19 + i * cw} ${16 + j * ch}h${cw}v${ch}h-${cw}Z`;
			s += h.path(d, { fill: h.ink, stroke: false });
			return s + h.path('M19 16h28v20H19Z', {});
		}
	},
	{
		names: ['io.itch.itch', 'itch'],
		label: 'itch',
		family: 'rose',
		glyph: (h) =>
			h.path('M15 24h34v18q0 4-4 4H19q-4 0-4-4Z', { fill: h.paper }) +
			h.path('M18 16h28l4 8' + 'a3.6 4 0 0 1-7.2 0'.repeat(5) + 'l4-8Z', { fill: h.b3 }) +
			h.circle(26, 36, 2.2, { fill: h.ink, stroke: false }) +
			h.circle(38, 36, 2.2, { fill: h.ink, stroke: false })
	},
	{
		names: ['org.gnome.TwentyFortyEight', 'gnome-2048'],
		label: '2048',
		family: 'orange',
		glyph: (h) =>
			h.rect(15, 15, 16, 16, 3, { fill: h.paper }) +
			h.rect(33, 15, 16, 16, 3, { fill: h.b2 }) +
			h.rect(15, 33, 16, 16, 3, { fill: h.b3 }) +
			h.rect(33, 33, 16, 16, 3, { fill: h.fam('sun')[0] })
	},
	{
		names: ['org.gnome.Quadrapassel', 'quadrapassel'],
		label: 'Quadrapassel',
		family: 'slate',
		glyph: (h) => {
			const c = 9;
			const cell = (x, y, f) => h.rect(14 + x * c, 14 + y * c, c, c, 1.2, { fill: f });
			const v = h.fam('violet')[2], m = h.fam('mint')[2], o = h.fam('orange')[1];
			return cell(1, 0, v) + cell(0, 1, v) + cell(1, 1, v) + cell(2, 1, v) + cell(3, 1, m) + cell(3, 2, m) + cell(3, 3, m) + cell(2, 3, m) + cell(0, 3, o) + cell(1, 3, o) + cell(0, 2, o);
		}
	}
];
