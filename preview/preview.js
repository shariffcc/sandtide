import { folderSVG, logoSVG, PLACES } from '../icons/src/folders.mjs';

const T = await (await fetch('../src/tokens.json', { cache: 'no-store' })).json();
const body = document.body;
const KEYS = ['color', 'font', 'btn', 'accent', 'outline', 'darkpop', 'titlebtn', 'topbar', 'folder', 'termfont', 'prompt'];

// ---------- state ----------
const saved = JSON.parse(localStorage.getItem('sandtide-preview') || '{}');
for (const k of KEYS) if (saved[k]) body.dataset[k] = saved[k];
if (matchMedia('(prefers-color-scheme: dark)').matches) body.className = 'theme-dark';

document.getElementById('logo').innerHTML = logoSVG(T.light, 56);
const fav = document.createElement('link');
fav.rel = 'icon';
fav.href = 'data:image/svg+xml,' + encodeURIComponent(logoSVG(T.light));
document.head.append(fav);

// ---------- helpers ----------
const lum = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const ic = {
	back: '<path d="M10 3 5 8l5 5"/>',
	fwd: '<path d="m6 3 5 5-5 5"/>',
	search: '<circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/>',
	menu: '<path d="M3 4.5h10M3 8h10M3 11.5h10"/>',
	wifi: '<path d="M2 6.5a9 9 0 0 1 12 0M4.2 9a5.6 5.6 0 0 1 7.6 0M6.4 11.4a2.3 2.3 0 0 1 3.2 0"/>',
	vol: '<path d="M2.5 6h2.5L8.5 3v10L5 10H2.5ZM11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.6a6.2 6.2 0 0 1 0 8.8"/>',
	bat: '<rect x="1.5" y="4.5" width="11" height="7" rx="1.5"/><path d="M14.5 7v2M3.5 6.5h5v3h-5Z"/>',
	bt: '<path d="m4.5 5 7 6-3.5 3V2l3.5 3-7 6"/>',
	moon: '<path d="M12.5 10A5.5 5.5 0 0 1 6 3.5a5.5 5.5 0 1 0 6.5 6.5Z"/>',
	sun: '<circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/>',
	power: '<path d="M8 2v6M4.5 4.2a5 5 0 1 0 7 0"/>',
	night: '<path d="M3 13h10M5 10.5a3 3 0 0 1 6 0M8 3v2M3.5 6l1.2 1M12.5 6l-1.2 1"/>'
};
const svg = (name) => `<svg class="ic" viewBox="0 0 16 16">${ic[name]}</svg>`;
const folderOpts = (mode) => ({ style: body.dataset.folder, outline: body.dataset.outline, pop: body.dataset.darkpop, dark: mode === 'dark' });
const acc = (mode) => T.accents[body.dataset.color || 'cyan'][mode].colors;
const tok = (mode) => ({ ...T[mode], ...acc(mode) });
const folder = (place, mode) => folderSVG(place, tok(mode), folderOpts(mode));
const accentVars = (mode) => Object.entries(acc(mode)).map(([k, v]) => `--${k === 'focus' ? 'focus-ring' : k}:${v}`).join(';') + `;--ansi-cursor:${acc(mode).brand};--ansi-sel:${acc(mode).c1}`;

// ---------- demos (each returns HTML for one mode) ----------
const demos = {
	tokens(mode) {
		const t = T[mode];
		const groups = {
			Surfaces: ['paper', 'sheet', 'card', 'line', 'face'],
			Ink: ['ink', 'ink2', 'muted', 'edge', 'pop', 'chip', 'onchip', 'green'],
			Brand: ['brand', 'brand-node', 'ctile', 'c1', 'c2', 'c3', 'cdeep'],
			Families: ['violet', 'v2', 'v3', 'orange', 'o2', 'o3', 'mint', 'm2', 'm3', 'slate', 's2', 's3', 'sun', 'rose', 'peri']
		};
		return `<div class="swatches">${Object.entries(groups)
			.map(([g, names]) => `<div class="group-label">${g}</div>` + names.map((n) => `<div class="sw"><i style="background:${t[n]}"></i><span><b>--${n}</b><br>${t[n]}</span></div>`).join(''))
			.join('')}</div>`;
	},

	font() {
		return `<p class="sample-big">Appearance</p>
		<p class="sample-body">The quick brown fox jumps over the lazy dog. 0123456789 — iIl1 O0 {}[] Files · Settings · Text Editor</p>
		<div class="prefs">
			<div class="row"><div>Style<small>Light, dark or follow the clock</small></div><span class="linked"><button class="btn toggled">Light</button><button class="btn">Dark</button></span></div>
			<div class="row"><div>Large text<small>Increase the size of all text</small></div><span class="switch"></span></div>
			<div class="row"><div>Scaling factor<small>Fractional scaling on Wayland</small></div><span>125 %</span></div>
		</div>`;
	},

	buttons() {
		return `<div class="row-gap">
			<button class="btn">Button</button>
			<button class="btn suggested">Save</button>
			<button class="btn destructive">Delete</button>
			<button class="btn toggled">Toggled</button>
			<button class="btn flat">Flat</button>
			<span class="linked"><button class="btn">Day</button><button class="btn toggled">Week</button><button class="btn">Month</button></span>
		</div>
		<div class="row-gap">
			<input class="entry" value="Search files…" />
			<input class="entry focused" value="Focused entry" />
		</div>
		<div class="row-gap" style="align-items:start">
			<div class="card"><h4>Card</h4><p>Outline + hard pop shadow, radius 14.</p></div>
			<div class="menu"><div>New Window <kbd>Ctrl N</kbd></div><div class="hl">Open Folder… <kbd>Ctrl O</kbd></div><hr><div>Preferences</div><div>About</div></div>
		</div>`;
	},

	accent() {
		return `<div class="row-gap">
			<span class="lbl"><span class="switch on"></span> On</span>
			<span class="lbl"><span class="switch"></span> Off</span>
			<span class="lbl"><span class="check on"></span> Checked</span>
			<span class="lbl"><span class="check"></span> Unchecked</span>
			<span class="lbl"><span class="radio on"></span> Radio</span>
		</div>
		<div class="row-gap"><div class="progress"><i style="width:62%"></i></div> <span class="muted">progress 62%</span></div>
		<div class="row-gap"><div class="slider"><i style="width:40%"></i><b style="left:40%"></b></div> <span class="muted">slider</span></div>
		<div class="row-gap" style="align-items:start">
			<div class="list"><div>Wi-Fi</div><div class="sel">Appearance</div><div>Notifications</div></div>
			<div><input class="entry focused" value="Focus ring" /><p>Text with <span class="sel-text">selected words</span> in it.</p></div>
		</div>`;
	},

	window(mode) {
		const places = ['home', 'desktop', 'documents', 'downloads', 'music', 'pictures', 'videos', 'trash'];
		const items = ['folder', 'documents', 'downloads', 'music', 'pictures', 'videos', 'templates', 'public'];
		return `<div class="win">
			<div class="hb">
				<button class="btn icon-btn">${svg('back')}</button><button class="btn icon-btn">${svg('fwd')}</button>
				<span class="path">⌂ <b>Home</b></span>
				<span class="title"></span>
				<button class="btn icon-btn">${svg('search')}</button><button class="btn icon-btn">${svg('menu')}</button>
				<span class="wbtns"><i class="min"></i><i class="max"></i><i class="close"></i></span>
			</div>
			<div class="wbody">
				<div class="side">${places.map((p, i) => `<div class="${i === 0 ? 'sel' : ''}">${folder(p, mode)}${PLACES[p].label}</div>`).join('')}</div>
				<div class="grid-icons">${items.map((p, i) => `<div class="gi ${i === 3 ? 'sel' : ''}">${folder(p, mode)}<span>${p === 'folder' ? 'Projects' : PLACES[p].label}</span></div>`).join('')}</div>
			</div>
		</div>`;
	},

	topbar(mode) {
		const t = tok(mode);
		const app = (fam, letter, cls = '') => `<span class="app ${cls}" style="background:${t[fam]}">${letter}</span>`;
		return `<div class="desk">
			<span class="wm">${logoSVG(t, 330)}</span>
			<div class="blob" style="left:40px;top:250px;width:180px;height:110px;background:${t.violet}"></div>
			<div class="blob" style="left:250px;top:300px;width:120px;height:80px;background:${t.mint}"></div>
			<div class="panel">
				<span class="act">${logoSVG(t, 20)}</span>
				<span class="apps">${app('ctile', '>_', 'run focus')}${app('orange', 'C', 'run')}${app('peri', 'D', 'run')}${app('mint', 'F')}${app('violet', 'S')}</span>
				<span class="clock">Sun 6 Dec  16:56</span>
				<span class="status open">${svg('wifi')}${svg('vol')}${svg('bat')}</span>
			</div>
			<div class="notif"><span class="ai">${folder('downloads', mode)}</span><div><b>Download complete</b><span>JetBrainsMono-2.304.zip · 5.3 MB</span></div></div>
			<div class="qs">
				<div class="tiles">
					<div class="tile on">${svg('wifi')} Wi-Fi</div>
					<div class="tile">${svg('bt')} Bluetooth</div>
					<div class="tile on">${svg('moon')} Dark Style</div>
					<div class="tile">${svg('night')} Night Light</div>
				</div>
				<div class="srow">${svg('vol')}<div class="slider"><i style="width:70%"></i><b style="left:70%"></b></div></div>
				<div class="srow">${svg('sun')}<div class="slider"><i style="width:45%"></i><b style="left:45%"></b></div></div>
			</div>
		</div>`;
	},

	folders(mode) {
		const list = ['folder', 'home', 'desktop', 'documents', 'downloads', 'music', 'pictures', 'videos', 'templates', 'public', 'trash', 'trash-full'];
		return `<div class="fgrid">${list.map((p) => `<figure>${folder(p, mode)}<figcaption>${PLACES[p].label}</figcaption></figure>`).join('')}</div>
		<div class="sizes">${[64, 48, 32, 24, 16].map((s) => `<div>${folder('folder', mode).replace('width="64" height="64"', `width="${s}" height="${s}"`).replace('<svg', `<svg style="width:${s}px;height:${s}px"`)}<span>${s}</span></div>`).join('')}
		${[48, 32, 16].map((s) => `<div>${folder('home', mode).replace('<svg', `<svg style="width:${s}px;height:${s}px"`)}<span>${s}</span></div>`).join('')}</div>`;
	},

	terminal() {
		const c = (n, s, cls = '') => `<span style="color:var(--ansi-${n})"${cls ? ` class="${cls}"` : ''}>${s}</span>`;
		const BR = ''; // nerd-font git branch
		const L = '';
		const R = '';
		const chip = (s, n) =>
			n === undefined
				? `<span style="color:var(--ansi-fg)">${L}</span><span class="inv b"> ${s} </span><span style="color:var(--ansi-fg)">${R}</span>`
				: `<span style="color:var(--ansi-${n})">${L}</span><span class="b" style="background:var(--ansi-${n});color:var(--ansi-bg)"> ${s} </span><span style="color:var(--ansi-${n})">${R}</span>`;
		const style = body.dataset.prompt;
		const prompt = (dir, branch, status = '') => {
			if (style === 'inline')
				return `${c(6, dir, 'b')} ${c(8, 'on')} ${c(5, BR + ' ' + branch, 'b')}${status ? ' ' + c(1, status) : ''} ${c(6, '❯', 'b')} `;
			if (style === 'twoline')
				return `${c(8, '╭─')}${chip(dir)} ${chip(BR + ' ' + branch + (status ? ' ' + status : ''), 6)} ${c(8, 'took 2s')}\n${c(8, '╰─')}${c(6, '❯', 'b')} `;
			return `${chip(dir)} ${chip(BR + ' ' + branch + (status ? ' ' + status : ''), 6)} ${c(6, '❯', 'b')} `;
		};
		const dir = '~/R/Sandtide';
		const ls =
			`${c(4, 'icons', 'b')}  ${c(4, 'preview', 'b')}  ${c(4, 'scripts', 'b')}  ${c(4, 'src', 'b')}  ${c(4, 'node_modules', 'b')}  ${c(2, 'build.sh', 'b')}  ${c(1, 'icons.tar.gz')}\n` +
			`${c(5, 'logo.svg')}  ${c(5, 'wall.png')}  PROMPT.md  README.md  ${c(6, 'ghostty')} → ${c(4, '~/.config/ghostty', 'b')}  ${c(8, '.gitignore')}`;
		const git =
			`On branch ${c(6, 'main', 'b')}\nChanges to be committed:\n\t${c(2, 'new file:   scripts/sync-tokens.mjs')}\n\t${c(2, 'modified:   preview/preview.css')}\n\n` +
			`Changes not staged for commit:\n\t${c(1, 'modified:   preview/index.html')}\n\nUntracked files:\n\t${c(1, 'icons/src/folders.mjs')}`;
		const screen1 = `${prompt(dir, 'main', '!2 ?1')}ls\n${ls}\n${prompt(dir, 'main', '!2 ?1')}git status\n${git}\n${prompt(dir, 'main', '!2 ?1')}<span class="cur"> </span>`;

		const n = (i) => c(8, String(i).padStart(3) + ' ');
		const vim =
			`${n(1)}${c(8, '// Parse tokens and build the ANSI palette', 'i')}\n` +
			`${n(2)}${c(5, 'import')} { ${c(4, 'fitContrast')} } ${c(5, 'from')} ${c(2, "'./lib/color.mjs'")};\n` +
			`${n(3)}\n` +
			`${n(4)}${c(5, 'const')} ${c(6, 'TARGET')} = { normal: ${c(3, '5.5')}, bright: ${c(3, '4.6')} };\n` +
			`<span class="sel">${c(3, '  5 ', 'b')}${c(5, 'export function')} ${c(4, 'buildAnsi')}(mode, t) {                </span>\n` +
			`${n(6)}  ${c(5, 'if')} (!t.paper) ${c(5, 'throw new')} ${c(6, 'Error')}(${c(2, '`missing ${mode}`')});\n` +
			`${n(7)}  ${c(5, 'return')} t.colors.${c(4, 'map')}((x) => x.hex ${c(5, '??')} ${c(1, 'null')});\n` +
			`${n(8)}}\n` +
			`${c(4, '~')}\n` +
			`${chip('NORMAL', 6)} ${chip('scripts/sync-tokens.mjs')}  ${c(8, 'utf-8 · javascript')}   ${c(8, '5:1  62%')}`;
		const win = (title, content, tabs) => `<div class="term"><div class="hb"><div class="tabs">${tabs.map((x, i) => `<span class="${i === 0 ? 'on' : ''}">${x}</span>`).join('')}</div><span class="wbtns"><i class="min"></i><i class="max"></i><i class="close"></i></span></div><div class="screen">${content}</div></div>`;
		return win('zsh', screen1, ['zsh — Sandtide', 'htop']) + win('vim', vim, ['vim sync-tokens.mjs']);
	},

	contrast(mode) {
		const a = T.ansi[mode];
		return `<table class="ctable"><tr><th>#</th><th>name</th><th></th><th>token</th><th>source → final</th><th>ratio</th><th></th></tr>${a.colors
			.map(
				(x) =>
					`<tr><td>${x.index}</td><td class="sample" style="color:${x.hex}">${x.name}</td><td><span class="chip" style="background:${x.hex}"></span></td><td>--${x.token}</td><td>${x.source}${x.shifted ? ' → ' + x.hex : ''}</td><td>${x.ratio}:1</td><td class="${x.status}">${x.status}</td></tr>`
			)
			.join('')}</table>
		<div class="palette">${a.colors.map((x) => `<i style="background:${x.hex};color:${lum(x.hex) > 0.25 ? T.light.ink : T.light.paper}">${x.index}</i>`).join('')}</div>`;
	}
};

// ---------- render ----------
function render() {
	for (const el of document.querySelectorAll('[data-demo]')) {
		const fn = demos[el.dataset.demo];
		el.innerHTML = ['light', 'dark']
			.map((m) => `<div class="demo theme-${m}" style="${el.dataset.demo === 'tokens' || el.dataset.demo === 'contrast' ? '' : accentVars(m)}"><span class="tag">${m}</span>${fn(m)}</div>`)
			.join('');
	}
	for (const g of document.querySelectorAll('.opts')) {
		for (const b of g.querySelectorAll('button')) b.classList.toggle('on', body.dataset[g.dataset.key] === b.dataset.v);
	}
	const label = (k) => document.querySelector(`.opts[data-key="${k}"] button[data-v="${body.dataset[k]}"]`)?.textContent.replace(/\s+/g, ' ').trim();
	document.getElementById('summary').textContent =
		'Preview picks — ' + KEYS.map((k) => `${k}: ${label(k)}`).join(' · ');
	localStorage.setItem('sandtide-preview', JSON.stringify(Object.fromEntries(KEYS.map((k) => [k, body.dataset[k]]))));
}

document.addEventListener('click', (e) => {
	const b = e.target.closest('.opts button');
	if (b) {
		body.dataset[b.parentElement.dataset.key] = b.dataset.v;
		render();
	}
});
for (const b of document.querySelectorAll('.opts[data-key=color] button')) b.style.setProperty('--dot', T.accents[b.dataset.v].light.colors.brand);
document.getElementById('copy').addEventListener('click', async (e) => {
	await navigator.clipboard.writeText(document.getElementById('summary').textContent);
	e.target.textContent = 'Copied ✓';
	setTimeout(() => (e.target.textContent = 'Copy choices'), 1500);
});
render();
