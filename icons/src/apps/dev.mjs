// Development apps: terminals, editors/IDEs, data + API tools, git, containers, VMs.
// Brand apps are simplified geometric marks in the Sandtide style, not the official artwork.

// --- shared builders -------------------------------------------------------
// Terminal window with a title bar; returns body + prompt.
const win = (h, fill = h.paper, x = 14, y = 17, w = 36, hh = 30) =>
	h.rect(x, y, w, hh, 4, { fill }) + (h.small ? '' : h.line(`M${x} ${y + 6}h${w}`));
const prompt = (h, x = 20, y = 30, o = {}) =>
	h.line(`M${x} ${y}l5 4.5-5 4.5`, o) + h.line(`M${x + 9} ${y + 9}h8`, o);
// Code page: paper sheet with code lines.
const codeLines = (h, x, y, ws) => ws.map((w, i) => h.line(`M${x} ${y + i * 6}h${w}`)).join('');
// Database cylinder.
const cyl = (h, cx, top, rx, ry, height, fill) => {
	const d = `M${cx - rx} ${top}v${height}a${rx} ${ry} 0 0 0 ${2 * rx} 0v-${height}`;
	return h.path(`${d}a${rx} ${ry} 0 0 0 -${2 * rx} 0Z`, { fill }) +
		h.path(`M${cx - rx} ${top}a${rx} ${ry} 0 0 0 ${2 * rx} 0a${rx} ${ry} 0 0 0 -${2 * rx} 0Z`, { fill: h.paper }) +
		(h.small ? '' : h.line(`M${cx - rx} ${top + height / 2}a${rx} ${ry} 0 0 0 ${2 * rx} 0`));
};
// JetBrains-style: inner dark square, an underscore bar and a small drawn mark.
const jb = (h, mark) => {
	const [, , s3] = h.fam('slate');
	return h.rect(17, 17, 30, 30, 2, { fill: s3 }) +
		h.line('M22 41h10', { stroke: h.paper }) +
		mark(h);
};
// Monitor (screen + stand).
const monitor = (h, fill = h.paper) =>
	h.rect(14, 16, 36, 25, 3.5, { fill }) + h.line('M32 41v6M24 48h16');

export const ICONS = [
	// --- terminals ---------------------------------------------------------
	{
		names: ['com.mitchellh.ghostty', 'ghostty'],
		label: 'Ghostty',
		family: 'peri',
		glyph: (h) => {
			const d = 'M18 48V30a14 14 0 0 1 28 0v18l-4.7-4-4.6 4-4.7-4-4.7 4-4.6-4Z';
			return h.solid(d, h.paper) +
				h.line('M24 29l4 3.5-4 3.5', { sw: h.gw * 1.1 }) + h.line('M31 37h8');
		}
	},
	{
		names: ['org.gnome.Terminal', 'gnome-terminal', 'utilities-terminal'],
		label: 'Terminal',
		family: 'slate',
		glyph: (h) => win(h, h.paper) + prompt(h, 20, h.small ? 27 : 29)
	},
	{
		names: ['org.gnome.Console'],
		label: 'Console',
		family: 'mint',
		glyph: (h) => h.rect(14, 16, 36, 32, 8, { fill: h.paper }) +
			h.rect(21, 34, 7, 7, 1.5, { fill: h.b3 }) + h.line('M21 25h22')
	},
	{
		names: ['org.kde.konsole', 'konsole'],
		label: 'Konsole',
		family: 'cyan',
		glyph: (h) => monitor(h, h.b3) + h.line('M21 24l5 4-5 4', { stroke: h.paper }) +
			h.line('M29 33h7', { stroke: h.paper })
	},
	{
		names: ['kitty'],
		label: 'Kitty',
		family: 'orange',
		glyph: (h) => {
			const d = 'M16 47V20l8 6h16l8-6v27q0 3-3 3H19q-3 0-3-3Z';
			return h.path(d, { fill: h.paper }) + prompt(h, 22, 32);
		}
	},
	{
		names: ['Alacritty', 'alacritty'],
		label: 'Alacritty',
		family: 'rose',
		glyph: (h) => h.path('M32 14L49 49H39L32 33L25 49H15Z', { fill: h.b3 }) +
			h.path('M32 38l3 7h-6Z', { fill: h.paper })
	},
	{
		names: ['org.wezfurlong.wezterm', 'wezterm'],
		label: 'WezTerm',
		family: 'violet',
		glyph: (h) => win(h, h.paper) + h.line(h.small ? 'M20 30l4 11 4-8 4 8 4-11' : 'M20 29l4 11 4-8 4 8 4-11', { sw: h.gw * 1.1 }) +
			(h.small ? '' : h.line('M39 40h5'))
	},
	{
		names: ['com.gexperts.Tilix', 'tilix'],
		label: 'Tilix',
		family: 'sun',
		glyph: (h) => h.rect(14, 16, 36, 32, 4, { fill: h.paper }) +
			h.rect(14, 16, 18, 16, 4, { fill: h.b3 }) + h.line('M32 16v32M14 32h36') +
			(h.small ? '' : h.line('M37 22l3 2.5-3 2.5'))
	},
	{
		names: ['terminator'],
		label: 'Terminator',
		family: 'rose',
		glyph: (h) => h.rect(14, 16, 36, 32, 4, { fill: h.paper }) +
			h.line('M30 16v32M30 30h20') + h.rect(33, 33, 14, 12, 2, { fill: h.fam('orange')[1], stroke: false }) +
			h.line('M30 30h20') + h.line('M18 24l4 3-4 3')
	},
	{
		names: ['com.raggesilver.BlackBox', 'blackbox'],
		label: 'Black Box',
		family: 'slate',
		glyph: (h) => h.rect(15, 15, 34, 34, 6, { fill: h.fam('slate')[2] }) +
			h.line('M22 26l5 4.5-5 4.5', { stroke: h.paper }) + h.line('M30 39h9', { stroke: h.paper })
	},

	// --- editors / IDEs ----------------------------------------------------
	{
		names: ['vscode', 'code', 'com.visualstudio.code', 'visual-studio-code'],
		label: 'VS Code',
		family: 'cyan',
		glyph: (h) => h.path('M40 14l9 4v28l-9 4L22 35l-6 5-3-2V26l3-2 6 5Z', { fill: h.b3 }) +
			h.path('M40 23v18l-11-9Z', { fill: h.paper }) + h.line('M16 26l24 18M16 38l24-18')
	},
	{
		names: ['vscodium', 'com.vscodium.codium', 'codium'],
		label: 'VSCodium',
		family: 'mint',
		shape: (h) => h.disc(),
		glyph: (h) => h.path('M38 16l8 4v24l-8 4L23 35l-5 4-3-2V27l3-2 5 4Z', { fill: h.b3 }) +
			h.path('M38 24v16l-9-8Z', { fill: h.paper })
	},
	{
		names: ['dev.zed.Zed', 'zed'],
		label: 'Zed',
		family: 'peri',
		glyph: (h) => h.rect(15, 15, 34, 34, 4, { fill: h.paper }) +
			h.line('M22 23h20L22 41h20', { sw: h.gw * 1.4 })
	},
	{
		names: ['sublime-text', 'com.sublimetext.three', 'sublime_text'],
		label: 'Sublime Text',
		family: 'orange',
		glyph: (h) => {
			const band = (y) => `M18 ${y}l28-8v8l-28 8Z`;
			return h.path(band(24), { fill: h.b3 }) + h.path(band(36), { fill: h.b3 }) +
				h.path('M18 32v-8l28 8v8Z', { fill: h.paper });
		}
	},
	{
		names: ['gvim', 'vim'],
		label: 'Vim',
		family: 'mint',
		glyph: (h) => h.path('M32 12L52 32L32 52L12 32Z', { fill: h.b3 }) +
			h.path('M22 24h7l3 10 3-10h7L34 42h-4Z', { fill: h.paper })
	},
	{
		names: ['nvim', 'neovim', 'io.neovim.nvim'],
		label: 'Neovim',
		family: 'cyan',
		glyph: (h) => h.path('M16 20l8-6v36l-8-6Z', { fill: h.b3 }) +
			h.path('M48 20l-8-6v36l8-6Z', { fill: h.fam('mint')[2] }) +
			h.path('M24 14l16 26v10L24 24Z', { fill: h.paper })
	},
	{
		names: ['emacs', 'org.gnu.emacs'],
		label: 'Emacs',
		family: 'violet',
		shape: (h) => h.disc(),
		glyph: (h) => h.line('M22 21q16-4 20 1q-18 2-18 8q0 3 16 2q-16 4-16 9q0 4 18 1', { sw: h.gw * 1.5 })
	},
	{
		names: ['intellij-idea-community', 'idea', 'jetbrains-idea', 'com.jetbrains.IntelliJ-IDEA-Community', 'intellij-idea-ultimate', 'jetbrains-idea-ce'],
		label: 'IntelliJ IDEA',
		family: 'rose',
		glyph: (h) => jb(h, (h) => h.line('M23 23v11M29 23h6v8q0 3-3 3h-2', { stroke: h.paper }))
	},
	{
		names: ['pycharm', 'pycharm-community', 'jetbrains-pycharm', 'com.jetbrains.PyCharm-Community', 'jetbrains-pycharm-ce'],
		label: 'PyCharm',
		family: 'sun',
		glyph: (h) => jb(h, (h) => h.line('M23 35V23h5a4 4 0 0 1 0 8h-5', { stroke: h.paper }))
	},
	{
		names: ['webstorm', 'jetbrains-webstorm'],
		label: 'WebStorm',
		family: 'cyan',
		glyph: (h) => jb(h, (h) => h.line('M22 23l3 11 3-8 3 8 3-11', { stroke: h.paper }))
	},
	{
		names: ['android-studio', 'com.google.AndroidStudio', 'androidstudio'],
		label: 'Android Studio',
		family: 'mint',
		glyph: (h) => h.path('M17 33a15 13 0 0 1 30 0Z', { fill: h.paper }) +
			h.line('M21 22l-3-5M43 22l3-5') +
			(h.small ? '' : h.circle(26, 28, 1.2, { fill: h.ink, stroke: false }) + h.circle(38, 28, 1.2, { fill: h.ink, stroke: false })) +
			h.line('M32 36l-7 14M32 36l7 14') + h.circle(32, 37, 3, { fill: h.b3 })
	},
	{
		names: ['antigravity'],
		label: 'Antigravity',
		family: 'peri',
		glyph: (h) => h.path('M15 49C18 33 24 23 32 23S46 33 49 49H41C39 40 36 34 32 34S25 40 23 49Z', { fill: h.paper }) +
			h.circle(32, 15, 4, { fill: h.fam('sun')[0] })
	},
	{
		names: ['ai.opencode.desktop', 'opencode'],
		label: 'OpenCode',
		family: 'slate',
		glyph: (h) => h.path('M16 16h32v32H16Z', { fill: h.paper }) +
			h.rect(24, 24, 16, 16, 0, { fill: h.fam('slate')[2] }) +
			h.rect(24, 32, 16, 8, 0, { fill: h.b2, stroke: false }) + h.rect(24, 24, 16, 16, 0)
	},
	{
		names: ['orca-ide'],
		label: 'Orca IDE',
		family: 'cyan',
		glyph: (h) => {
			const [, , s3] = h.fam('slate');
			const body = 'M13 38q6-12 22-12l6-10 2 11q8 3 8 11q-2 4-10 4H22q-6 0-9-4Z';
			return h.path(body, { fill: s3 }) +
				h.path('M24 42q6-5 13 0Z', { fill: h.paper, stroke: false }) +
				(h.small ? '' : h.path('M40 31q4-1 5 2q-3 1-5-2Z', { fill: h.paper, stroke: false })) +
				h.line(h.small ? 'M14 48h36' : 'M14 49q4-2 8 0t8 0 8 0 8 0');
		}
	},

	// --- data / API ---------------------------------------------------------
	{
		names: ['dbeaver', 'dbeaver-ce', 'io.dbeaver.DBeaverCommunity'],
		label: 'DBeaver',
		family: 'orange',
		glyph: (h) => cyl(h, 28, 20, 11, 5, 22, h.b2) +
			h.path('M39 38l9 2q2 6-3 9l-7-4Z', { fill: h.b3 })
	},
	{
		names: ['pgadmin4', 'pgadmin', 'org.pgadmin.pgadmin4'],
		label: 'pgAdmin',
		family: 'slate',
		glyph: (h) => h.path('M20 30a13 12 0 0 1 26 0v6q0 5-5 6v6h-5v-8q0-3-3-3h-3q-3 0-5 3l-3-2q-2-3-2-8Z', { fill: h.paper }) +
			h.path('M22 26q-6 2-6 9q4 1 7-2Z', { fill: h.b2 }) +
			(h.small ? '' : h.circle(37, 28, 1.3, { fill: h.ink, stroke: false }))
	},
	{
		names: ['mongodb-compass', 'com.mongodb.Compass'],
		label: 'MongoDB Compass',
		family: 'mint',
		shape: (h) => h.disc(),
		glyph: (h) => h.circle(32, 32, 17, { fill: h.paper }) +
			h.path('M32 16q8 9 6 17q-2 6-6 9q-4-3-6-9q-2-8 6-17Z', { fill: h.b3 }) +
			h.line('M32 22v26')
	},
	{
		names: ['postman', 'com.getpostman.Postman', 'Postman'],
		label: 'Postman',
		family: 'orange',
		shape: (h) => h.disc(h.fam('orange')[1]),
		glyph: (h) => h.path('M16 31l32-13-9 30-8-10Z', { fill: h.paper }) + h.line('M31 38l17-20')
	},
	{
		names: ['insomnia', 'rest.insomnia.Insomnia'],
		label: 'Insomnia',
		family: 'violet',
		shape: (h) => h.disc(),
		glyph: (h) => h.circle(32, 32, 16, { fill: h.paper }) +
			h.path('M36 22a10 10 0 1 0 6 13a8 8 0 0 1-6-13Z', { fill: h.b3 })
	},
	{
		names: ['bruno', 'com.usebruno.Bruno'],
		label: 'Bruno',
		family: 'sun',
		glyph: (h) => h.path('M21 24q11-6 22 0v13q0 11-11 11T21 37Z', { fill: h.paper }) +
			h.path('M21 23q-7 1-6 15l7-3Z', { fill: h.fam('orange')[1] }) +
			h.path('M43 23q7 1 6 15l-7-3Z', { fill: h.fam('orange')[1] }) +
			h.path('M29 39h6l-3 3Z', { fill: h.ink }) +
			(h.small ? '' : h.circle(27, 32, 1.3, { fill: h.ink, stroke: false }) + h.circle(37, 32, 1.3, { fill: h.ink, stroke: false }))
	},

	// --- git / containers / VMs --------------------------------------------
	{
		names: ['github-desktop', 'io.github.shiftey.Desktop'],
		label: 'GitHub Desktop',
		family: 'violet',
		shape: (h) => h.disc(),
		glyph: (h) => h.path('M21 33q-2-6 1-11l-1-6 6 3q5-2 10 0l6-3-1 6q3 5 1 11q-2 6-9 7v6h-6v-6q-7-1-7-7Z', { fill: h.paper }) +
			h.line('M29 40q-5 3-9-2')
	},
	{
		names: ['gitkraken', 'com.axosoft.GitKraken'],
		label: 'GitKraken',
		family: 'cyan',
		glyph: (h) => h.path('M20 32a12 13 0 0 1 24 0Z', { fill: h.fam('mint')[2] }) +
			h.line('M23 32q-3 10-7 14M29 32q0 10-3 15M35 32q0 10 3 15M41 32q3 10 7 14', { sw: h.gw * 1.2 }) +
			(h.small ? '' : h.circle(28, 26, 1.3, { fill: h.ink, stroke: false }) + h.circle(36, 26, 1.3, { fill: h.ink, stroke: false }))
	},
	{
		names: ['docker-desktop', 'docker'],
		label: 'Docker Desktop',
		family: 'peri',
		glyph: (h) => {
			const box = (x, y) => h.rect(x, y, 7, 6, 1, { fill: h.paper });
			return box(19, 26) + box(26, 26) + box(33, 26) + box(26, 19) + box(33, 19) + (h.small ? '' : box(33, 12)) +
				h.path('M13 33h33q3-4 7-3q-1 6-8 7q-4 10-17 10q-11 0-15-14Z', { fill: h.fam('peri')[2] });
		}
	},
	{
		names: ['virtualbox', 'VirtualBox', 'org.virtualbox.VirtualBox'],
		label: 'VirtualBox',
		family: 'slate',
		glyph: (h) => h.path('M32 14l17 9-17 9-17-9Z', { fill: h.paper }) +
			h.path('M15 23v18l17 9V32Z', { fill: h.b2 }) + h.path('M49 23v18l-17 9V32Z', { fill: h.b3 })
	},
	{
		names: ['org.gnome.Boxes', 'gnome-boxes'],
		label: 'Boxes',
		family: 'orange',
		glyph: (h) => h.path('M15 24h34v22q0 3-3 3H18q-3 0-3-3Z', { fill: h.b2 }) +
			h.path('M15 24l5-9h24l5 9Z', { fill: h.paper }) +
			h.rect(24, 30, 16, 11, 2, { fill: h.paper })
	},
	{
		names: ['virt-manager'],
		label: 'Virtual Machine Manager',
		family: 'rose',
		glyph: (h) => h.rect(22, 14, 28, 20, 3, { fill: h.b3 }) +
			h.rect(14, 22, 28, 20, 3, { fill: h.paper }) + h.line('M28 42v6M21 49h14') +
			(h.small ? '' : prompt(h, 19, 27))
	},
	{
		names: ['org.gnome.TextEditor', 'gnome-text-editor'],
		label: 'Text Editor',
		family: 'sun',
		glyph: (h) => h.rect(16, 14, 28, 36, 3, { fill: h.paper }) +
			(h.small ? h.line('M21 22h12M21 29h10') : codeLines(h, 21, 22, [14, 10, 16, 8])) +
			h.path('M47 26l4 4-13 13-6 2 2-6Z', { fill: h.fam('orange')[1] })
	},
	{
		names: ['org.gnome.gedit', 'gedit'],
		label: 'gedit',
		family: 'mint',
		glyph: (h) => h.rect(16, 17, 32, 32, 3, { fill: h.paper }) +
			(h.small ? h.line('M22 30h20M22 38h14') : codeLines(h, 22, 27, [20, 14, 18, 10])) +
			h.line('M22 13v8M32 13v8M42 13v8')
	}
];
