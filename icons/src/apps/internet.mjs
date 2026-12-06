// Internet apps: browsers, chat + meetings, mail, remote / sync / transfer, network
// settings and password managers. Brand apps get a simplified geometric mark in the
// Sandtide style (tile-family colors, ink outline), never the official artwork.

const f = (n) => +n.toFixed(2);
const pt = (a, r, cx = 32, cy = 32) => {
	const t = (a * Math.PI) / 180;
	return `${f(cx + r * Math.cos(t))} ${f(cy + r * Math.sin(t))}`;
};

// Chrome-style pinwheel: three tangent-cut wedges and a hub.
function pinwheel(h, fills, hub) {
	const R = 16, r = 7, d = 64;
	const I = [-30, 90, 210];
	let s = '';
	for (let k = 0; k < 3; k++) {
		const a = I[k], b = I[(k + 1) % 3];
		s += h.path(`M${pt(a, r)}L${pt(a + d, R)}A${R} ${R} 0 0 1 ${pt(b + d, R)}L${pt(b, r)}L32 32Z`, { fill: fills[k], sw: h.gw * (h.small ? 0.7 : 1) });
	}
	s += h.circle(32, 32, R, {});
	s += h.circle(32, 32, h.small ? 5.5 : 7.5, { fill: h.small ? hub : h.paper });
	if (!h.small) s += h.circle(32, 32, 4.5, { fill: hub, stroke: false });
	return s;
}

// Envelope body + flap, centered.
function envelope(h, x, y, w, ht, fill = h.paper, flap) {
	let s = h.rect(x, y, w, ht, 2.5, { fill });
	if (flap) s += h.path(`M${x + 1} ${y + 1}L${x + w / 2} ${y + ht * 0.58}L${x + w - 1} ${y + 1}Z`, { fill: flap });
	else s += h.line(`M${x + 1.5} ${y + 2}L${x + w / 2} ${y + ht * 0.58}L${x + w - 1.5} ${y + 2}`);
	return s;
}

// Round speech bubble with a tail at the lower left.
const BUBBLE = 'M32 16a15 15 0 1 1-7.6 28L17 46l2.4-7.2A15 15 0 0 1 32 16Z';
// Squarish bubble with tail.
const SQ_BUBBLE = 'M21 16h22a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H30l-8 6v-6h-1a6 6 0 0 1-6-6V22a6 6 0 0 1 6-6Z';

// Telephone handset (small, centered at cx, cy, scale s).
const handset = (h, cx, cy, s, o = {}) =>
	h.path(
		'M-5.5-6.5l2.5-1 2.5 4-1.6 1.6q1 2.6 3.5 4l1.6-1.6 4 2.5-1 2.5q-1.5 1.5-4 .8Q-1.5 4.5-4.8 0q-2-3.5-.7-6.5Z',
		{ fill: h.paper, ...o, transform: `translate(${cx} ${cy}) scale(${s})` }
	);

// Phone outline.
const phone = (h, x, y, w, ht, screen) =>
	h.rect(x, y, w, ht, 3.5, { fill: h.paper }) +
	(screen ? h.rect(x + 2.5, y + 4, w - 5, ht - 9, 1, { fill: screen, sw: h.gw * 0.7 }) : '') +
	(h.small ? '' : h.line(`M${x + w / 2 - 2} ${y + ht - 2.5}h4`));

// Shield.
const SHIELD = 'M32 14l15 5v11c0 9.5-6.5 16.5-15 20c-8.5-3.5-15-10.5-15-20V19Z';

// ---------------------------------------------------------------- browsers
const browsers = [
	{
		names: ['google-chrome', 'google-chrome-stable', 'google-chrome-beta', 'google-chrome-unstable', 'com.google.Chrome'],
		label: 'Chrome',
		family: 'slate',
		shape: (h) => h.tile(h.paper),
		glyph: (h) => pinwheel(h, [h.t.rose, h.t.sun, h.fam('mint')[2]], h.fam('cyan')[2])
	},
	{
		names: ['chromium', 'chromium-browser', 'org.chromium.Chromium'],
		label: 'Chromium',
		family: 'peri',
		glyph: (h) => {
			const c = h.fam('cyan');
			return pinwheel(h, [c[2], c[1], c[0]], c[2]);
		}
	},
	{
		names: ['brave-browser', 'com.brave.Browser', 'brave', 'brave-desktop'],
		label: 'Brave',
		family: 'orange',
		glyph: (h) => {
			const head = 'M24 15h16l4 4l3 1l-2 7l1 4l-4 11l-8 6h-4l-8-6l-4-11l1-4l-2-7l3-1Z';
			let s = h.path(head, { fill: h.b3 });
			if (!h.small) {
				s += h.line('M26 28l4 2M38 28l-4 2');
				s += h.path('M28 38l4-2l4 2l-4 4Z', { fill: h.paper });
			} else s += h.path('M28 37h8l-4 4Z', { fill: h.paper });
			return s;
		}
	},
	{
		names: ['firefox', 'org.mozilla.firefox', 'firefox-esr'],
		label: 'Firefox',
		family: 'violet',
		shape: (h) => h.disc(),
		glyph: (h) => {
			let s = h.circle(32, 33, 11, { fill: h.b3 });
			// fox tail sweeping around the globe from the top, finishing in a flame tip
			s += h.path('M41 15c7 4 10 11 9 18c-1 10-9 17-18 17c-10 0-18-8-18-17c0-5 2-8 4-10c0 3 1 5 3 6c-1-5 1-10 6-12c-2 3-2 6 0 8c-4 2-6 5-5 9c1 6 6 9 11 9c7 0 12-5 12-12c0-7-3-12-8-16Z', { fill: h.fam('orange')[2] });
			return s;
		}
	},
	{
		names: ['microsoft-edge', 'microsoft-edge-stable', 'microsoft-edge-beta', 'microsoft-edge-dev', 'com.microsoft.Edge'],
		label: 'Edge',
		family: 'mint',
		glyph: (h) => {
			const c = h.fam('cyan');
			// wave-shaped "e": outer swirl + inner curl
			let s = h.path('M16 33c0-10 7-17 16-17c9 0 16 6 16 14c0 5-4 8-9 8H27c0 5 5 8 11 8c3 0 6-1 8-2c-3 3-8 5-14 5c-9 0-16-7-16-16Z', { fill: c[2] });
			s += h.path('M27 31h12c0-4-3-7-6-7c-3 0-6 3-6 7Z', { fill: h.b1 });
			return s;
		}
	},
	{
		names: ['vivaldi', 'vivaldi-stable', 'vivaldi-snapshot', 'com.vivaldi.Vivaldi'],
		label: 'Vivaldi',
		family: 'rose',
		glyph: (h) => {
			let s = h.circle(32, 32, 16, { fill: h.b3 });
			s += h.line('M23.5 24l8.5 17l8.5-17', { sw: h.gw * 2.4, stroke: h.ink });
			s += h.line('M23.5 24l8.5 17l8.5-17', { sw: h.gw * 1.1, stroke: h.paper });
			s += h.circle(40.5, 23, 3, { fill: h.paper });
			return s;
		}
	},
	{
		names: ['opera', 'com.opera.Opera', 'opera-beta', 'opera-developer'],
		label: 'Opera',
		family: 'sun',
		glyph: (h) => h.circle(32, 32, 16, { fill: h.fam('orange')[2] }) + h.path('M32 21c-3.6 0-6 4.8-6 11s2.4 11 6 11s6-4.8 6-11s-2.4-11-6-11Z', { fill: h.b1 })
	},
	{
		names: ['torbrowser', 'tor-browser', 'torbrowser-launcher', 'org.torproject.torbrowser-launcher', 'com.github.micahflee.torbrowser-launcher'],
		label: 'Tor Browser',
		family: 'slate',
		glyph: (h) => {
			const v = h.fam('violet');
			let s = h.path('M32 15c1 4 4 7 8 10c5 3 8 8 8 13c0 7-7 11-16 11s-16-4-16-11c0-5 3-10 8-13c4-3 7-6 8-10Z', { fill: v[1] });
			s += h.path('M32 24c3 4 9 7 9 14c0 4-4 6-9 6s-9-2-9-6c0-7 6-10 9-14Z', { fill: v[2] });
			if (!h.small) s += h.line('M32 31c2 2 4 4 4 7s-2 3-4 3s-4-1-4-3s2-5 4-7Z');
			return s;
		}
	},
	{
		names: ['org.gnome.Epiphany', 'epiphany', 'epiphany-browser'],
		label: 'Web',
		family: 'cyan',
		glyph: (h) => {
			let s = h.circle(32, 32, 16, { fill: h.paper });
			s += h.path('M32 16c-5 4-7 10-7 16s2 12 7 16c5-4 7-10 7-16s-2-12-7-16Z', { fill: h.b2 });
			s += h.line(h.small ? 'M16 32h32' : 'M16 32h32M19 24h26M19 40h26');
			return s;
		}
	},
	{
		names: ['librewolf', 'io.gitlab.librewolf-community'],
		label: 'LibreWolf',
		family: 'cyan',
		shape: (h) => h.disc(),
		glyph: (h) => {
			// wolf head: two tall ears, broad cheeks, pointed snout
			let s = h.path('M20 16l7 9h10l7-9l2 15l-4 8l-8 8l-8-8l-4-8Z', { fill: h.b3 });
			if (!h.small) {
				s += h.line('M26 32l3 1.5M38 32l-3 1.5');
				s += h.path('M29.5 40h5L32 43Z', { fill: h.ink });
			}
			return s;
		}
	},
	{
		names: ['app.zen_browser.zen', 'zen-browser', 'zen'],
		label: 'Zen',
		family: 'slate',
		shape: (h) => h.disc(),
		glyph: (h) => {
			let s = h.circle(32, 32, 15, { fill: h.paper });
			s += h.circle(32, 32, 9.5, { fill: h.b3 });
			if (!h.small) s += h.circle(32, 32, 4, { fill: h.paper });
			return s;
		}
	},
	{
		names: ['floorp', 'one.ablaze.floorp'],
		label: 'Floorp',
		family: 'peri',
		shape: (h) => h.disc(),
		glyph: (h) => {
			const v = h.fam('violet');
			// stacked "floors": three stepped bars
			return h.rect(18, 37, 28, 8, 3, { fill: v[2] }) + h.rect(22, 28, 20, 8, 3, { fill: v[1] }) + h.rect(26, 19, 12, 8, 3, { fill: h.paper });
		}
	}
];

// ---------------------------------------------------------------- chat + meetings
const chat = [
	{
		names: ['discord', 'com.discordapp.Discord', 'discord-ptb', 'discord-canary'],
		label: 'Discord',
		family: 'peri',
		glyph: (h) => {
			let s = h.path('M21 21q5-3 9-3l1 2h2l1-2q4 0 9 3q5 8 5 19q-4 4-9 5l-2-4q-5 1.5-10 0l-2 4q-5-1-9-5q0-11 5-19Z', { fill: h.fam('violet')[2] });
			s += h.circle(26.5, 33, h.small ? 3.2 : 3.6, { fill: h.paper, stroke: false });
			s += h.circle(37.5, 33, h.small ? 3.2 : 3.6, { fill: h.paper, stroke: false });
			return s;
		}
	},
	{
		names: ['telegram', 'telegram-desktop', 'telegramdesktop', 'org.telegram.desktop'],
		label: 'Telegram',
		family: 'cyan',
		shape: (h) => h.disc(),
		glyph: (h) => {
			let s = h.path('M15 31L47 18L41 46L30 39L25 45L25 36Z', { fill: h.paper });
			s += h.line('M25 36L46 19', { sw: h.gw * 0.9 });
			if (!h.small) s += h.path('M25 36L30 39L25 45Z', { fill: h.b2 });
			return s;
		}
	},
	{
		names: ['io.github.mimbrero.WhatsAppDesktop', 'whatsapp', 'whatsapp-desktop', 'whatsapp-for-linux', 'com.github.eneshecan.WhatsAppForLinux', 'com.rtosta.zapzap'],
		label: 'WhatsApp',
		family: 'mint',
		shape: (h) => h.disc(),
		glyph: (h) => h.path(BUBBLE, { fill: h.paper }) + handset(h, 32, 31, h.small ? 1.25 : 1.15, { fill: h.b3 })
	},
	{
		names: ['signal-desktop', 'signal-desktop-beta', 'org.signal.Signal'],
		label: 'Signal',
		family: 'slate',
		glyph: (h) => {
			const c = h.fam('cyan');
			let s = '';
			if (!h.small) s += h.circle(32, 31, 17, { dash: '4 3.2' });
			s += h.path('M32 19a12 12 0 1 1-6 22.4L19.5 43.5l2-6.4A12 12 0 0 1 32 19Z', { fill: c[2] });
			return s;
		}
	},
	{
		names: ['Zoom', 'zoom', 'us.zoom.Zoom', 'zoom-client'],
		label: 'Zoom',
		family: 'cyan',
		glyph: (h) => {
			let s = h.rect(15, 23, 24, 18, 4, { fill: h.paper });
			s += h.path('M39 30l9-6v16l-9-6Z', { fill: h.b2 });
			return s;
		}
	},
	{
		names: ['slack', 'com.slack.Slack'],
		label: 'Slack',
		family: 'slate',
		shape: (h) => h.tile(h.paper),
		glyph: (h) =>
			h.rect(22, 15, 7, 20, 3.5, { fill: h.t.rose }) +
			h.rect(29, 22, 20, 7, 3.5, { fill: h.fam('cyan')[1] }) +
			h.rect(35, 29, 7, 20, 3.5, { fill: h.fam('mint')[2] }) +
			h.rect(15, 35, 20, 7, 3.5, { fill: h.t.sun })
	},
	{
		names: ['teams-for-linux', 'com.github.IsmaelMartinez.teams_for_linux', 'teams', 'com.microsoft.Teams'],
		label: 'Teams',
		family: 'violet',
		glyph: (h) => {
			let s = '';
			if (!h.small) s += h.circle(43, 21, 4.5, { fill: h.b2 }) + h.path('M36 30h12v9a6 6 0 0 1-12 0Z', { fill: h.b2 });
			s += h.rect(15, 22, 24, 22, 3.5, { fill: h.b3 });
			s += h.line('M21 29h12M27 29v10', { stroke: h.paper, sw: h.gw * 1.4 });
			return s;
		}
	},
	{
		names: ['skypeforlinux', 'skype', 'com.skype.Client'],
		label: 'Skype',
		family: 'peri',
		shape: (h) => h.disc(),
		glyph: (h) => {
			const c = h.fam('cyan');
			let s = h.circle(22, 22, 6.5, { fill: c[2] }) + h.circle(42, 42, 6.5, { fill: c[2] });
			s += h.circle(32, 32, 14, { fill: c[2] });
			s += h.line('M37.5 26.5q-2-3-5.5-3q-6 0-6 4.5q0 3.5 6 4q6 .5 6 4.5q0 4.5-6 4.5q-4 0-6-3', { stroke: h.paper, sw: h.gw * 1.4 });
			return s;
		}
	},
	{
		names: ['element-desktop', 'element', 'im.riot.Riot', 'io.element.Element'],
		label: 'Element',
		family: 'mint',
		glyph: (h) => {
			let s = h.circle(32, 32, 17, { fill: h.b3 });
			// four offset arcs in a pinwheel
			const arc = 'M25.5 21.5a11 11 0 0 1 12.5 0';
			for (const r of [0, 90, 180, 270]) s += h.line(arc, { stroke: h.paper, sw: h.gw * (h.small ? 1.3 : 2.2), transform: `rotate(${r} 32 32)` });
			return s;
		}
	},
	{
		names: ['viber', 'Viber', 'com.viber.Viber'],
		label: 'Viber',
		family: 'violet',
		shape: (h) => h.disc(),
		glyph: (h) => {
			let s = h.path('M22 17h20a6 6 0 0 1 6 6v13a6 6 0 0 1-6 6h-9l-7 6v-6h-4a6 6 0 0 1-6-6V23a6 6 0 0 1 6-6Z', { fill: h.b3 });
			s += handset(h, 31, 29.5, h.small ? 1.1 : 1, { fill: h.paper });
			if (!h.small) s += h.line('M37 22.5a5 5 0 0 1 4.5 4.5M37 19.5a8 8 0 0 1 7.5 7.5', { stroke: h.paper, sw: h.gw * 0.9 });
			return s;
		}
	},
	{
		names: ['org.gnome.Fractal', 'fractal'],
		label: 'Fractal',
		family: 'rose',
		glyph: (h) => {
			let s = h.path(SQ_BUBBLE, { fill: h.paper });
			// Matrix-style brackets around a dot
			s += h.line('M24 22h-3v14h3M40 22h3v14h-3', { sw: h.gw * 1.2 });
			s += h.circle(32, 29, 3, { fill: h.b3 });
			return s;
		}
	},
	{
		names: ['org.gnome.Polari', 'polari'],
		label: 'Polari',
		family: 'sun',
		glyph: (h) => {
			const o = h.fam('orange');
			let s = h.path('M30 16h14a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5h-1v5l-5-5h-8a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5Z', { fill: o[1] });
			s += h.path('M20 26h14a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5h-8l-5 5v-5h-1a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5Z', { fill: h.paper });
			if (!h.small) s += h.line('M22 33.5h10M22 38h6');
			return s;
		}
	}
];

// ---------------------------------------------------------------- mail
const mail = [
	{
		names: ['thunderbird', 'thunderbird-esr', 'org.mozilla.Thunderbird', 'net.thunderbird.Thunderbird'],
		label: 'Thunderbird',
		family: 'peri',
		shape: (h) => h.disc(),
		glyph: (h) => {
			const c = h.fam('cyan');
			let s = envelope(h, 18, 25, 28, 19, h.paper, h.small ? null : c[0]);
			// bird wing sweeping over the envelope
			s += h.path('M14 30c2-9 9-15 18-15c7 0 12 3 15 8c-5-3-11-3-15 0c-4 3-6 7-6 11c-4-3-8-4-12-4Z', { fill: c[2] });
			return s;
		}
	},
	{
		names: ['org.gnome.Evolution', 'evolution'],
		label: 'Evolution',
		family: 'orange',
		glyph: (h) => {
			let s = envelope(h, 14, 18, 28, 20, h.paper);
			// calendar page tucked in front
			s += h.rect(32, 30, 17, 17, 2.5, { fill: h.t.sun });
			s += h.rect(32, 30, 17, 5, 2.5, { fill: h.b3 });
			if (!h.small) s += h.circle(40.5, 41, 2, { fill: h.ink, stroke: false });
			return s;
		}
	},
	{
		names: ['org.gnome.Geary', 'geary'],
		label: 'Geary',
		family: 'cyan',
		glyph: (h) => {
			let s = h.rect(20, 16, 28, 19, 2.5, { fill: h.b2 });
			s += envelope(h, 15, 25, 30, 21, h.paper, h.small ? null : h.b1);
			return s;
		}
	},
	{
		names: ['mailspring', 'Mailspring', 'com.getmailspring.Mailspring'],
		label: 'Mailspring',
		family: 'violet',
		glyph: (h) => {
			let s = envelope(h, 15, 22, 30, 21, h.paper, h.b3);
			// sparkle
			s += h.path('M44 13l2 5l5 2l-5 2l-2 5l-2-5l-5-2l5-2Z', { fill: h.t.sun });
			return s;
		}
	}
];

// ---------------------------------------------------------------- remote, sync, transfer
const remote = [
	{
		names: ['anydesk', 'com.anydesk.Anydesk'],
		label: 'AnyDesk',
		family: 'rose',
		glyph: (h) => {
			const dia = (cx, fill) => h.path(`M${cx} 21l11 11l-11 11l-11-11Z`, { fill });
			return dia(26, h.b3) + dia(38, h.paper);
		}
	},
	{
		names: ['org.remmina.Remmina', 'remmina'],
		label: 'Remmina',
		family: 'slate',
		glyph: (h) => {
			let s = h.rect(14, 16, 36, 24, 3, { fill: h.paper });
			s += h.line('M26 47h12M32 40v7');
			s += h.line('M22 28h20M37 23l5 5l-5 5M27 23l-5 5l5 5', { stroke: h.fam('cyan')[2], sw: h.gw * 1.3 });
			return s;
		}
	},
	{
		names: ['TeamViewer', 'teamviewer', 'com.teamviewer.TeamViewer'],
		label: 'TeamViewer',
		family: 'cyan',
		shape: (h) => h.disc(),
		glyph: (h) => {
			let s = h.circle(32, 32, 15, { fill: h.b3 });
			s += h.path('M17 32l8-6v4h14v-4l8 6l-8 6v-4H25v4Z', { fill: h.paper, sw: h.gw * 0.9 });
			return s;
		}
	},
	{
		names: ['org.localsend.localsend_app', 'localsend', 'localsend_app'],
		label: 'LocalSend',
		family: 'mint',
		glyph: (h) => {
			const petal = 'M32 31c-5 0-9-4-9-9c0-4 4-7 9-7s9 3 9 7c0 5-4 9-9 9Z';
			const fills = [h.b3, h.b2, h.paper];
			let s = '';
			[0, 120, 240].forEach((r, i) => (s += h.path(petal, { fill: fills[i], transform: `rotate(${r} 32 33)` })));
			return s;
		}
	},
	{
		names: ['mega', 'megasync', 'nz.mega.MEGAsync'],
		label: 'MEGA',
		family: 'rose',
		shape: (h) => h.disc(),
		glyph: (h) => h.circle(32, 32, 15, { fill: h.b3 }) + h.line(h.small ? 'M22.5 42V22l9.5 11l9.5-11v20' : 'M24 40V24l8 9l8-9v16', { stroke: h.paper, sw: h.gw * (h.small ? 1.05 : 1.6) })
	},
	{
		names: ['dropbox', 'com.dropbox.Client'],
		label: 'Dropbox',
		family: 'peri',
		glyph: (h) => {
			const c = h.fam('cyan')[2];
			const dia = (cx, cy) => h.path(`M${cx} ${cy - 6}l8 5l-8 5l-8-5Z`, { fill: c });
			let s = dia(24, 22) + dia(40, 22) + dia(24, 32) + dia(40, 32);
			s += h.path('M24 39.5l8 5l8-5l0 0l-8-5Z', { fill: c });
			return s;
		}
	},
	{
		names: ['Nextcloud', 'nextcloud', 'com.nextcloud.desktopclient.nextcloud', 'nextcloud-desktop'],
		label: 'Nextcloud',
		family: 'cyan',
		glyph: (h) => {
			const w = h.gw * 2.2;
			let s = '';
			for (const [cx, r] of [[32, 8], [17.5, 4.5], [46.5, 4.5]]) {
				s += h.circle(cx, 32, r, { sw: w + h.gw * 1.8 });
				s += h.circle(cx, 32, r, { stroke: h.paper, sw: w });
			}
			return s;
		}
	},
	{
		names: ['syncthing', 'syncthing-gtk', 'me.kozec.syncthingtk', 'syncthingtray'],
		label: 'Syncthing',
		family: 'slate',
		shape: (h) => h.disc(),
		glyph: (h) => {
			const c = h.fam('cyan');
			const A = [42, 22], B = [45, 38], C = [21, 40];
			let s = h.circle(32, 32, 15, { fill: h.paper });
			s += h.line(`M30 31L${A}M30 31L${B}M30 31L${C}`);
			for (const [x, y] of [A, B, C]) s += h.circle(x, y, 3.2, { fill: c[2] });
			s += h.circle(30, 31, 2.8, { fill: h.ink, stroke: false });
			return s;
		}
	},
	{
		names: ['transmission', 'transmission-gtk', 'transmission-qt', 'com.transmissionbt.Transmission'],
		label: 'Transmission',
		family: 'orange',
		glyph: (h) => {
			// valve wheel
			let s = h.circle(32, 32, 15, { fill: h.t.rose, sw: h.gw * 1.4 });
			s += h.circle(32, 32, 10.5, { fill: h.b1 });
			s += h.line(h.small ? 'M32 21.5v21M21.5 32h21' : 'M32 21.5v21M21.5 32h21M24.6 24.6l14.8 14.8M39.4 24.6L24.6 39.4');
			s += h.circle(32, 32, 4, { fill: h.b3 });
			return s;
		}
	},
	{
		names: ['qbittorrent', 'org.qbittorrent.qBittorrent'],
		label: 'qBittorrent',
		family: 'peri',
		shape: (h) => h.disc(),
		glyph: (h) => {
			const st = { stroke: h.fam('cyan')[2], sw: h.gw * 1.8 };
			return h.circle(32, 32, 15, { fill: h.paper }) + h.line('M30 28v16M34 21v15', st) + h.circle(25.5, 32, 4.5, st) + h.circle(38.5, 32, 4.5, st);
		}
	},
	{
		names: ['deluge', 'org.deluge_torrent.deluge'],
		label: 'Deluge',
		family: 'peri',
		glyph: (h) => {
			const c = h.fam('cyan');
			let s = h.path('M32 14c5 8 13 15 13 23a13 13 0 0 1-26 0c0-8 8-15 13-23Z', { fill: c[2] });
			if (!h.small) s += h.line('M26 37a6 6 0 0 0 5 6', { stroke: h.paper, sw: h.gw * 1.4 });
			return s;
		}
	},
	{
		names: ['proton-vpn-logo', 'protonvpn', 'protonvpn-app', 'protonvpn-gui', 'com.protonvpn.www'],
		label: 'Proton VPN',
		family: 'violet',
		glyph: (h) => {
			let s = h.path(SHIELD, { fill: h.b3 });
			s += h.path('M24 24h16l-8 16Z', { fill: h.paper });
			return s;
		}
	},
	{
		names: ['kdeconnect', 'org.kde.kdeconnect', 'org.kde.kdeconnect.app'],
		label: 'KDE Connect',
		family: 'cyan',
		glyph: (h) => {
			let s = phone(h, 17, 15, 18, 33, h.b2);
			s += h.line('M40 26a7 7 0 0 1 0 12M44 22a12 12 0 0 1 0 20', { sw: h.gw * 1.3 });
			return s;
		}
	},
	{
		names: ['org.gnome.Shell.Extensions.GSConnect'],
		label: 'GSConnect',
		family: 'mint',
		glyph: (h) => {
			let s = h.rect(14, 18, 26, 18, 2.5, { fill: h.paper });
			s += h.line('M11 40h32', { sw: h.gw * 1.4 });
			s += phone(h, 37, 24, 13, 23, h.b3);
			return s;
		}
	},
	{
		names: ['org.x.Warpinator', 'warpinator'],
		label: 'Warpinator',
		family: 'peri',
		glyph: (h) => {
			const c = h.fam('cyan')[2];
			let s = h.path('M16 27c3-8 10-12 18-11l-1-4l9 7l-10 5l1-4c-6 0-11 3-13 8Z', { fill: c });
			s += h.path('M48 37c-3 8-10 12-18 11l1 4l-9-7l10-5l-1 4c6 0 11-3 13-8Z', { fill: h.paper });
			return s;
		}
	},
	{
		names: ['waydroid'],
		label: 'Waydroid',
		family: 'mint',
		shape: (h) => h.disc(),
		glyph: (h) => {
			let s = h.line('M24 20l-3-4M40 20l3-4');
			s += h.path('M18 36a14 14 0 0 1 28 0Z', { fill: h.b3 });
			s += h.circle(26, 29, 1.8, { fill: h.paper, stroke: false }) + h.circle(38, 29, 1.8, { fill: h.paper, stroke: false });
			s += h.line(h.small ? 'M17 43q7.5-4 15 0t15 0' : 'M16 43q4-3 8 0t8 0t8 0t8 0', { sw: h.gw * 1.3 });
			return s;
		}
	},
	{
		names: ['com.android.vending'],
		label: 'Play Store',
		family: 'slate',
		shape: (h) => h.tile(h.paper),
		glyph: (h) => {
			const A = '21 15', B = '21 49', C = '48 32', P = '33 32', Q = '39.5 26.4', R = '39.5 37.6';
			let s = h.path(`M${A}L${P}L${B}Z`, { fill: h.fam('cyan')[2] });
			s += h.path(`M${A}L${Q}L${P}Z`, { fill: h.fam('mint')[2] });
			s += h.path(`M${B}L${P}L${R}Z`, { fill: h.t.rose });
			s += h.path(`M${Q}L${C}L${R}L${P}Z`, { fill: h.t.sun });
			return s;
		}
	},
	{
		names: ['scrcpy'],
		label: 'scrcpy',
		family: 'sun',
		glyph: (h) => {
			// phone lying on its side, mirrored as a play screen, with a cable
			let s = h.line('M14 44q4-6 9-6', { sw: h.gw * 1.3 });
			s += h.rect(21, 22, 28, 17, 3.5, { fill: h.paper });
			s += h.path('M32 26l7 4.5l-7 4.5Z', { fill: h.fam('mint')[2] });
			return s;
		}
	}
];

// ---------------------------------------------------------------- network settings
const network = [
	{
		names: ['preferences-system-network', 'nm-connection-editor'],
		label: 'Network',
		family: 'slate',
		glyph: (h) => {
			const c = h.fam('cyan');
			let s = h.line('M32 24v7M20 39v-8h24v8');
			s += h.rect(25, 14, 14, 10, 2.5, { fill: h.paper });
			s += h.rect(13, 38, 14, 10, 2.5, { fill: c[2] });
			s += h.rect(37, 38, 14, 10, 2.5, { fill: c[2] });
			return s;
		}
	}
];

// ---------------------------------------------------------------- passwords
const passwords = [
	{
		names: ['bitwarden', 'com.bitwarden.desktop'],
		label: 'Bitwarden',
		family: 'peri',
		glyph: (h) => {
			let s = h.path(SHIELD, { fill: h.paper });
			s += h.path('M32 18.5l11 3.6v8c0 7-4.5 12.6-11 15.4Z', { fill: h.fam('cyan')[2], stroke: false });
			s += h.path(SHIELD, {});
			return s;
		}
	},
	{
		names: ['keepassxc', 'org.keepassxc.KeePassXC'],
		label: 'KeePassXC',
		family: 'mint',
		glyph: (h) => {
			let s = h.line('M30 34l15 15M40 44l4-4M36 40l3-3', { sw: h.gw * 1.6 });
			s += h.circle(25, 27, 10, { fill: h.b3 });
			s += h.circle(22.5, 24.5, 3, { fill: h.paper });
			return s;
		}
	},
	{
		names: ['org.gnome.seahorse.Application', 'seahorse'],
		label: 'Passwords and Keys',
		family: 'sun',
		glyph: (h) => {
			let s = h.line('M24 29v-5a8 8 0 0 1 16 0v5', { sw: h.gw * 1.8 });
			s += h.rect(18, 28, 28, 20, 4, { fill: h.fam('orange')[2] });
			s += h.circle(32, 36, 2.8, { fill: h.paper });
			if (!h.small) s += h.line('M32 39v4', { sw: h.gw * 1.4 });
			return s;
		}
	}
];

export const ICONS = [...browsers, ...chat, ...mail, ...remote, ...network, ...passwords];
