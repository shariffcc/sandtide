// Media apps: video, audio, graphics, photo. Simplified geometric marks in the Sandtide style.
// Colors only come from h (tile families + tokens); see core.mjs for the helper API.

const play = (h, cx, cy, s, fill) =>
	h.path(`M${cx - s * 0.55} ${cy - s}L${cx + s * 0.85} ${cy}L${cx - s * 0.55} ${cy + s}Z`, { fill });

// regular-ish star / polygon helpers
const poly = (pts) => 'M' + pts.map(([x, y]) => `${+x.toFixed(2)} ${+y.toFixed(2)}`).join('L') + 'Z';

export const ICONS = [
	// ---- video -----------------------------------------------------------------------------
	{
		names: ['com.obsproject.Studio', 'obs', 'obs-studio'],
		label: 'OBS Studio',
		family: 'slate',
		shape: (h) => h.disc(h.b2),
		glyph: (h) => {
			let s = h.circle(32, 32, 16, { fill: h.paper });
			for (const a of [-90, 30, 150]) {
				const r = (a * Math.PI) / 180;
				s += h.circle(32 + 8 * Math.cos(r), 32 + 8 * Math.sin(r), h.small ? 5.5 : 5, { fill: h.b3 });
			}
			return s;
		}
	},
	{
		names: ['vlc', 'org.videolan.VLC'],
		label: 'VLC',
		family: 'orange',
		glyph: (h) => {
			const cone = 'M27.5 15h9l8 29h-25Z';
			let s = h.path(cone, { fill: h.b3 });
			s += h.path('M25.2 23.5h13.6l1.5 5.5H23.7Z', { fill: h.paper, stroke: false });
			if (!h.small) s += h.path('M22.5 33.5h19l1.2 4.5H21.3Z', { fill: h.paper, stroke: false });
			s += h.path(cone, {});
			s += h.rect(15, 43, 34, 6, 2.5, { fill: h.b2 });
			return s;
		}
	},
	{
		names: ['mpv', 'io.mpv.Mpv'],
		label: 'mpv',
		family: 'violet',
		shape: (h) => h.disc(),
		glyph: (h) => h.circle(32, 32, 17, { fill: h.b2 }) + h.circle(33, 32, 11, { fill: h.b3 }) + play(h, 33.5, 32, 6, h.paper)
	},
	{
		names: ['io.github.celluloid_player.Celluloid', 'celluloid'],
		label: 'Celluloid',
		family: 'mint',
		glyph: (h) => {
			let s = h.rect(17, 14, 30, 36, 3, { fill: h.b3 });
			s += h.rect(24, 18, 16, 28, 2, { fill: h.paper });
			if (!h.small) for (let y = 18; y <= 42; y += 6) s += h.rect(19.2, y, 2.6, 3, 0.8, { fill: h.paper, sw: 1 }) + h.rect(42.2, y, 2.6, 3, 0.8, { fill: h.paper, sw: 1 });
			return s + play(h, 32, 32, 6, h.b2);
		}
	},
	{
		names: ['org.gnome.Totem', 'totem'],
		label: 'Videos',
		family: 'sun',
		glyph: (h) => {
			let s = h.rect(15, 28, 34, 20, 3, { fill: h.paper });
			s += h.group(
				h.rect(15, 20, 34, 7, 2, { fill: h.b3 }) + (h.small ? '' : h.line('M24 20l-4 7M32 20l-4 7M40 20l-4 7M48 20l-4 7')),
				'rotate(-12 15 27)'
			);
			return s + play(h, 32, 38, 5.5, h.b3);
		}
	},
	{
		names: ['org.kde.kdenlive', 'kdenlive'],
		label: 'Kdenlive',
		family: 'cyan',
		glyph: (h) =>
			h.rect(14, 17, 22, 8, 2, { fill: h.b2 }) +
			h.rect(22, 28, 26, 8, 2, { fill: h.b3 }) +
			h.rect(16, 39, 18, 8, 2, { fill: h.paper }) +
			h.line('M40 18v31') +
			h.path('M36 14h8l-4 5Z', { fill: h.fam('orange')[2] })
	},
	{
		names: ['org.shotcut.Shotcut', 'shotcut'],
		label: 'Shotcut',
		family: 'violet',
		glyph: (h) => {
			const w = h.small ? h.gw * 1.4 : h.gw * 2;
			let s = h.line('M25 39L40 15', { sw: w }) + h.line('M39 39L24 15', { sw: w });
			s += h.circle(23, 43, 5.5, { fill: h.b3 }) + h.circle(41, 43, 5.5, { fill: h.b3 });
			if (!h.small) s += h.circle(32, 27.5, 1.8, { fill: h.paper, sw: 1 });
			return s;
		}
	},
	{
		names: ['openshot-qt', 'org.openshot.OpenShot', 'openshot'],
		label: 'OpenShot',
		family: 'peri',
		glyph: (h) => {
			let s = h.circle(32, 32, 17, { fill: h.paper });
			for (let i = 0; i < 5; i++) {
				const r = ((i * 72 - 90) * Math.PI) / 180;
				s += h.circle(32 + 9.5 * Math.cos(r), 32 + 9.5 * Math.sin(r), h.small ? 3.6 : 3.8, { fill: h.b3 });
			}
			return s + h.circle(32, 32, 2, { fill: h.ink, stroke: false });
		}
	},
	{
		names: ['fr.handbrake.ghb', 'handbrake', 'ghb'],
		label: 'HandBrake',
		family: 'rose',
		glyph: (h) =>
			h.circle(43, 19, 5, { fill: h.fam('mint')[2] }) +
			h.path('M17 19h28L31 35Z', { fill: h.fam('orange')[1] }) +
			h.line('M31 35v11M23 47h16') +
			(h.small ? '' : h.line('M24 19l12-6'))
	},
	{
		names: ['DaVinciResolve', 'davinci-resolve', 'com.blackmagicdesign.resolve'],
		label: 'DaVinci Resolve',
		family: 'slate',
		glyph: (h) =>
			h.circle(32, 23, 9, { fill: h.fam('orange')[1] }) +
			h.circle(24, 38, 9, { fill: h.fam('cyan')[2] }) +
			h.circle(40, 38, 9, { fill: h.fam('mint')[2] })
	},
	// ---- audio -----------------------------------------------------------------------------
	{
		names: ['audacity', 'org.audacityteam.Audacity'],
		label: 'Audacity',
		family: 'peri',
		glyph: (h) =>
			h.line('M18 37v-5a14 14 0 0 1 28 0v5') +
			h.rect(14, 34, 8, 13, 3, { fill: h.b3 }) +
			h.rect(42, 34, 8, 13, 3, { fill: h.b3 }) +
			(h.small ? h.line('M29 36v8M35 33v14') : h.line('M27 38v6M30 34v14M33 31v20M36 35v12M39 38v6', { stroke: h.fam('orange')[2] }))
	},
	{
		names: ['spotify-client', 'spotify', 'com.spotify.Client'],
		label: 'Spotify',
		family: 'mint',
		glyph: (h) => {
			const o = { stroke: h.small ? h.ink : h.paper, sw: h.small ? h.gw * 1.4 : h.gw * 1.6 };
			let s = h.circle(32, 32, 17, { fill: h.b3 });
			s += h.small ? h.line('M21 26q11-7 22 0', o) + h.line('M24 38q8-5 16 0', o) : h.line('M22 26q11-4 21 1', o) + h.line('M24 39q7-2 14 1', o);
			if (!h.small) s += h.line('M23 32.5q9-3 18 1', o);
			return s;
		}
	},
	{
		names: ['org.gnome.Rhythmbox3', 'rhythmbox', 'org.gnome.Rhythmbox'],
		label: 'Rhythmbox',
		family: 'orange',
		glyph: (h) =>
			h.rect(20, 14, 24, 36, 4, { fill: h.paper }) +
			h.circle(32, 38, 7.5, { fill: h.b3 }) +
			h.circle(32, 22.5, 3.5, { fill: h.b2 }) +
			(h.small ? '' : h.circle(32, 38, 2, { fill: h.ink, stroke: false }))
	},
	{
		names: ['org.gnome.Music'],
		label: 'Music',
		family: 'cyan',
		glyph: (h) =>
			h.path('M27 21L45 16v6L27 27Z', { fill: h.ink }) +
			h.line('M27 21v23M45 16v23') +
			h.circle(22, 44, 5, { fill: h.b3 }) +
			h.circle(40, 39.5, 5, { fill: h.b3 })
	},
	{
		names: ['org.gnome.Lollypop', 'lollypop'],
		label: 'Lollypop',
		family: 'rose',
		glyph: (h) =>
			h.line('M32 38v12', { sw: h.gw * 1.8 }) +
			h.circle(32, 26, 12.5, { fill: h.paper }) +
			h.line('M32 26a2.5 2.5 0 0 1 5 0a5 5 0 0 1-10 0a7.5 7.5 0 0 1 15 0', { stroke: h.b3, sw: h.small ? h.gw : h.gw * 1.4 })
	},
	{
		names: ['io.bassi.Amberol', 'amberol'],
		label: 'Amberol',
		family: 'sun',
		shape: (h) => h.disc(),
		glyph: (h) =>
			h.circle(32, 32, 17, { fill: h.b3 }) +
			(h.small ? '' : h.circle(32, 32, 12.5, { sw: 1 })) +
			h.circle(32, 32, 6, { fill: h.paper }) +
			h.circle(32, 32, 1.6, { fill: h.ink, stroke: false })
	},
	{
		names: ['org.gnome.SoundRecorder', 'gnome-sound-recorder'],
		label: 'Sound Recorder',
		family: 'rose',
		glyph: (h) =>
			h.rect(26, 13, 12, 23, 6, { fill: h.b3 }) +
			h.line('M20 29a12 12 0 0 0 24 0M32 41v7M25 49h14') +
			(h.small ? '' : h.line('M29 20h6M29 25h6', { sw: 1 }))
	},
	{
		names: ['com.github.wwmm.easyeffects', 'easyeffects'],
		label: 'EasyEffects',
		family: 'mint',
		glyph: (h) =>
			h.line('M22 15v34M32 15v34M42 15v34') +
			h.rect(17.5, 34, 9, 7, 2.5, { fill: h.b3 }) +
			h.rect(27.5, 19, 9, 7, 2.5, { fill: h.paper }) +
			h.rect(37.5, 27, 9, 7, 2.5, { fill: h.b2 })
	},
	{
		names: ['multimedia-volume-control', 'pavucontrol', 'org.pulseaudio.pavucontrol'],
		label: 'Volume Control',
		family: 'slate',
		glyph: (h) =>
			h.path('M15 26h7l10-8v28l-10-8h-7Z', { fill: h.paper }) +
			h.line('M38 26q4 6 0 12') +
			(h.small ? '' : h.line('M43 21q8 11 0 22'))
	},
	{
		names: ['org.kde.elisa', 'elisa'],
		label: 'Elisa',
		family: 'peri',
		shape: (h) => h.disc(),
		glyph: (h) =>
			h.line('M34 42V16q2 7 11 9', { sw: h.small ? h.gw : h.gw * 1.6 }) + h.circle(28, 42, 6.5, { fill: h.b3 })
	},
	{
		names: ['org.strawberrymusicplayer.strawberry', 'strawberry'],
		label: 'Strawberry',
		family: 'mint',
		glyph: (h) => {
			let s = h.path('M32 49C21 45 16 34 19 27q6-6 13-2q7-4 13 2C48 34 43 45 32 49Z', { fill: h.fam('rose')[2] });
			if (!h.small) for (const [x, y] of [[26, 32], [32, 30], [38, 32], [29, 39], [35, 39], [32, 44]]) s += h.circle(x, y, 1.1, { fill: h.paper, stroke: false });
			s += h.path('M23 22l9 4l9-4l-5-5l-4 3l-4-3Z', { fill: h.b3 });
			return s;
		}
	},
	{
		names: ['de.haeckerfelix.Shortwave', 'shortwave'],
		label: 'Shortwave',
		family: 'sun',
		glyph: (h) =>
			h.line('M22 24L40 14') +
			h.rect(14, 24, 36, 23, 4, { fill: h.b3 }) +
			h.circle(25, 35.5, 6, { fill: h.paper }) +
			(h.small ? '' : h.line('M36 31h8M36 36h8M36 41h8'))
	},
	{
		names: ['lmms', 'io.lmms.LMMS'],
		label: 'LMMS',
		family: 'mint',
		glyph: (h) => {
			let s = h.rect(14, 17, 36, 30, 3, { fill: h.paper });
			s += h.line(h.small ? 'M26 17v30M38 17v30' : 'M23 17v30M32 17v30M41 17v30');
			const bk = h.small ? [23.5, 35.5] : [20.5, 29.5, 38.5];
			for (const x of bk) s += h.rect(x - 0.5, 17, 6, 16, 1, { fill: h.b3 });
			return s;
		}
	},
	// ---- graphics + photo ------------------------------------------------------------------
	{
		names: ['gimp', 'org.gimp.GIMP'],
		label: 'GIMP',
		family: 'orange',
		glyph: (h) => {
			let s = h.path('M21 29L19 14L30 24ZM43 29L45 14L34 24Z', { fill: h.b3 });
			s += h.circle(32, 35, 13, { fill: h.fam('slate')[1] });
			if (h.small) s += h.circle(27, 33, 2.4, { fill: h.ink, stroke: false }) + h.circle(37, 33, 2.4, { fill: h.ink, stroke: false });
			else s += h.circle(27, 33, 3.5, { fill: h.paper }) + h.circle(37, 33, 3.5, { fill: h.paper }) + h.circle(27.6, 33.4, 1.5, { fill: h.ink, stroke: false }) + h.circle(37.6, 33.4, 1.5, { fill: h.ink, stroke: false });
			s += h.path('M29 41h6l-3 3Z', { fill: h.ink, sw: 1 });
			return s;
		}
	},
	{
		names: ['krita', 'org.kde.krita'],
		label: 'Krita',
		family: 'violet',
		glyph: (h) =>
			h.line('M15 46q8-9 17-3', { stroke: h.fam('rose')[2], sw: h.small ? 4 : 5 }) +
			h.group(
				h.rect(29, 10, 6, 22, 3, { fill: h.b2 }) + h.rect(28, 31, 8, 5, 1, { fill: h.paper }) + h.path('M28 36h8q0 8-4 12q-4-4-4-12Z', { fill: h.b3 }),
				'rotate(40 32 32)'
			)
	},
	{
		names: ['inkscape', 'org.inkscape.Inkscape'],
		label: 'Inkscape',
		family: 'peri',
		glyph: (h) =>
			h.path('M14 40L28 18Q32 13 36 18L50 40Z', { fill: h.b3 }) +
			h.path('M24.2 24L28 18Q32 13 36 18L39.8 24L35 22L32 26L29 22Z', { fill: h.paper }) +
			h.circle(24, 46, 3, { fill: h.b3 }) +
			h.circle(37, 47, 2.6, { fill: h.b3 })
	},
	{
		names: ['blender', 'org.blender.Blender'],
		label: 'Blender',
		family: 'orange',
		glyph: (h) =>
			h.path('M14 20.5h17l-5 6H14a3 3 0 0 1 0-6Z', { fill: h.b3 }) +
			(h.small ? '' : h.path('M18 30.5h7l-1 5h-6a2.5 2.5 0 0 1 0-5Z', { fill: h.b3 })) +
			h.circle(35, 35, 13, { fill: h.b3 }) +
			h.circle(35, 35, 8, { fill: h.paper }) +
			h.circle(35, 35, 4, { fill: h.fam('cyan')[2] })
	},
	{
		names: ['darktable', 'org.darktable.Darktable'],
		label: 'darktable',
		family: 'slate',
		glyph: (h) => {
			const R = 17, r = 7;
			const v = [...Array(6)].map((_, i) => [32 + r * Math.cos((i * Math.PI) / 3), 32 + r * Math.sin((i * Math.PI) / 3)]);
			let s = h.circle(32, 32, R, { fill: h.paper });
			s += h.path(poly(v), { fill: h.b3 });
			let d = '';
			for (let i = 0; i < 6; i++) {
				const [x0, y0] = v[i], [x1, y1] = v[(i + 1) % 6];
				const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
				const ux = dx / L, uy = dy / L;
				// extend from v[i+1] along the edge until radius R
				const bx = x1 - 32, by = y1 - 32;
				const b = bx * ux + by * uy, c = bx * bx + by * by - R * R;
				const tt = -b + Math.sqrt(b * b - c);
				d += `M${x1.toFixed(2)} ${y1.toFixed(2)}l${(ux * tt).toFixed(2)} ${(uy * tt).toFixed(2)}`;
			}
			return s + h.line(d, { sw: h.small ? h.gw : 1.2 });
		}
	},
	{
		names: ['pinta', 'com.github.PintaProject.Pinta'],
		label: 'Pinta',
		family: 'cyan',
		glyph: (h) => {
			let s = h.path('M32 15c-10 0-18 7-18 16s7 17 16 17c3 0 4-2 3-4s0-5 3-5h5c5 0 9-3 9-8c0-9-8-16-18-16Z', { fill: h.paper });
			const dots = [[23.5, 29, h.fam('rose')[2]], [31, 22.5, h.b3], [40, 25, h.fam('mint')[2]], [24, 38.5, h.fam('violet')[2]]];
			for (const [x, y, f] of h.small ? dots.slice(0, 3) : dots) s += h.circle(x, y, h.small ? 3.4 : 3.2, { fill: f });
			return s;
		}
	},
	{
		names: ['org.gnome.eog', 'eog', 'org.gnome.Loupe', 'loupe'],
		label: 'Image Viewer',
		family: 'cyan',
		glyph: (h) =>
			h.rect(14, 17, 36, 30, 4, { fill: h.paper, stroke: false }) +
			h.path('M14 44L25 31L32 39L38 33L50 45V47H14Z', { fill: h.b2 }) +
			h.circle(40, 25, 3.5, { fill: h.fam('orange')[1] }) +
			h.rect(14, 17, 36, 30, 4, {})
	},
	{
		names: ['org.kde.gwenview', 'gwenview'],
		label: 'Gwenview',
		family: 'violet',
		glyph: (h) =>
			h.line('M39 39l9 9', { sw: h.gw * 2.2 }) +
			h.circle(30, 30, 13, { fill: h.paper }) +
			h.path('M18 35Q30 25 42 35A13 13 0 0 1 18 35Z', { fill: h.b2 }) +
			(h.small ? '' : h.circle(34, 24, 3, { fill: h.fam('orange')[1] }))
	},
	{
		names: ['shotwell', 'org.gnome.Shotwell'],
		label: 'Shotwell',
		family: 'mint',
		glyph: (h) =>
			h.rect(14, 17, 30, 24, 3, { fill: h.b3, transform: 'rotate(-10 29 29)' }) +
			h.group(
				h.rect(20, 22, 30, 24, 3, { fill: h.paper }) +
					h.circle(28, 30, 3, { fill: h.fam('orange')[1] }) +
					h.path('M21 44l9-8l6 5l5-4l8 7', {}),
				'rotate(6 35 34)'
			)
	},
	{
		names: ['org.kde.digikam', 'digikam'],
		label: 'digiKam',
		family: 'cyan',
		shape: (h) => h.disc(h.b1),
		glyph: (h) =>
			h.circle(32, 32, 16, { fill: h.b3 }) +
			h.circle(32, 32, 10.5, { fill: h.paper }) +
			h.circle(32, 32, 5.5, { fill: h.fam('violet')[2] }) +
			(h.small ? '' : h.line('M25 27a8 8 0 0 1 5-4.5', { sw: 1.2 }))
	},
	{
		names: ['rawtherapee', 'com.rawtherapee.RawTherapee'],
		label: 'RawTherapee',
		family: 'slate',
		glyph: (h) => {
			const cols = [h.fam('rose')[2], h.fam('sun')[0], h.fam('mint')[2], h.fam('cyan')[2]];
			let s = '';
			cols.forEach((c, i) => (s += h.path('M32 32V15a8.5 8.5 0 0 1 0 17Z', { fill: c, transform: `rotate(${i * 90} 32 32)` })));
			return s;
		}
	},
	{
		names: ['org.gnome.Cheese', 'cheese'],
		label: 'Cheese',
		family: 'sun',
		glyph: (h) =>
			h.line('M32 41v5') +
			h.rect(22, 45, 20, 5, 2, { fill: h.b3 }) +
			h.circle(32, 28, 13.5, { fill: h.paper }) +
			h.circle(32, 28, 7, { fill: h.b3 }) +
			h.circle(32, 28, 2.6, { fill: h.ink, stroke: false })
	},
	{
		names: ['org.gnome.Snapshot', 'snapshot'],
		label: 'Camera',
		family: 'peri',
		glyph: (h) =>
			h.path('M24 23l3-6h10l3 6', { fill: h.b3 }) +
			h.rect(13, 22, 38, 25, 4, { fill: h.b3 }) +
			h.circle(32, 34.5, 8.5, { fill: h.paper }) +
			h.circle(32, 34.5, 4, { fill: h.b1 }) +
			(h.small ? '' : h.circle(45, 27, 1.5, { fill: h.paper, sw: 1 }))
	},
	{
		names: ['display-im6.q16', 'display-im6', 'imagemagick', 'display-im7.q16', 'display-im6.q16hdri'],
		label: 'ImageMagick',
		family: 'violet',
		glyph: (h) =>
			h.path('M20 44L33 13L44 44Z', { fill: h.b3 }) +
			h.rect(14, 43, 36, 6, 3, { fill: h.b2 }) +
			h.path('M34 26l1.8 3.7l3.7 1.8l-3.7 1.8l-1.8 3.7l-1.8-3.7l-3.7-1.8l3.7-1.8Z', { fill: h.paper, sw: h.small ? h.gw * 0.6 : 1 })
	},
	{
		names: ['kodi', 'tv.kodi.Kodi'],
		label: 'Kodi',
		family: 'cyan',
		glyph: (h) => {
			const dia = (cx, cy, f) => h.path(`M${cx} ${cy - 8}l8 8l-8 8l-8-8Z`, { fill: f });
			return dia(32, 22, h.b3) + dia(22, 32, h.b2) + dia(42, 32, h.b2) + dia(32, 42, h.paper);
		}
	}
];
