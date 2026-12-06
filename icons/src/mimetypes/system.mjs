// Archives, packages, disk images and system mimetypes.
import { plain, col, badge, gearPath, ARROW_UP_RIGHT, ARROW_DOWN } from './_kit.mjs';

// Zipper running down from the page top (local y -29 is the page edge).
const zipper = (g, h) => {
	let teeth = '';
	if (h.small) teeth = g.rect(-3.5, -29, 7, 21, 0, { fill: h.b2 });
	else for (let y = -27; y < -8; y += 4) teeth += g.line(`M-3.5 ${y}h3.5M0 ${y + 2}h3.5`);
	return teeth + g.rect(-4.5, -8, 9, 14, 2.5, { fill: h.b3 }) + g.line(h.small ? 'M0 -3v4' : 'M0 -4v6');
};

// Cardboard box with a sticker; sticker(g) draws on the box front.
const box = (lid, body, sticker) => (g, h) =>
	g.rect(-10.5, -4, 21, 15, 1.5, { fill: body(h) }) +
	g.rect(-12, -10.5, 24, 6.5, 1.5, { fill: lid(h) }) +
	(sticker ? sticker(g, h) : g.rect(-4, 0, 8, 4.5, 1, { fill: h.paper }));

const cube = (top, left, right) => (g, h) =>
	g.path('M0 -11l10.5 5.5l-10.5 5.5l-10.5 -5.5Z', { fill: top(h) }) +
	g.path('M-10.5 -5.5v11.5l10.5 5.5v-11.5Z', { fill: left(h) }) +
	g.path('M10.5 -5.5v11.5l-10.5 5.5v-11.5Z', { fill: right(h) });

const hexApp = (g, h) =>
	g.path('M0 -12l10.4 6v12l-10.4 6l-10.4-6v-12Z', { fill: h.b2 }) +
	g.circle(0, 0, 4.5, { fill: h.paper }) +
	(h.small ? '' : g.line('M0 -2v4M-2 0h4'));

const disc = (g, h) =>
	g.circle(0, 0, 11.5, { fill: h.b2 }) +
	g.circle(0, 0, 3.5, { fill: h.paper }) +
	(h.small ? '' : g.line('M-7.5 -2a7.8 7.8 0 0 1 5.5-5.5', { stroke: h.paper }));

const drive = (g, h) =>
	g.rect(-12, -7, 24, 14, 3, { fill: h.b2 }) + g.line('M-8 0h9') + g.circle(7, 0, 2.2, { fill: col(h, 'mint', 2) });

const gear = (g, h) => g.path(gearPath(8.5, 12, 8), { fill: h.b2 }) + g.circle(0, 0, 3.8, { fill: h.paper });

const layers = (g, h) =>
	g.line('M-11 4l11 5.5l11-5.5') +
	g.path('M-11 -1l11 5.5l11-5.5l-11-5.5Z', { fill: h.b2 }) +
	g.path('M0 -12l11 5.5l-11 5.5l-11-5.5Z', { fill: h.b1 });

const launcher = (g, h) =>
	g.rect(-11, -11, 18, 18, 5, { fill: h.b2 }) +
	g.circle(-2, -2, 3.2, { fill: h.paper }) +
	badge(g, h.paper, g.line(ARROW_UP_RIGHT));

const fontA = (g, h) =>
	g.rect(-12, 8, 24, 4, 1.5, { fill: h.b3 }) + g.line('M-9 6.5l9-18l9 18M-5 -1.5h10', { sw: g.sw * 1.3 });

const torrent = (g, h) =>
	g.circle(0, 0, 11.5, { fill: h.b2 }) + g.line('M0 -6.5v11M-5 -0.5l5 5l5-5', { sw: g.sw * 1.2 });

const calendar = (g, h) =>
	g.rect(-11.5, -9, 23, 20, 3, { fill: h.paper }) +
	g.path('M-11.5 -3v-3q0-3 3-3h17q3 0 3 3v3Z', { fill: h.b3 }) +
	g.line('M-5 -12v5M5 -12v5') +
	g.rect(1.5, 2, 5.5, 5, 1, { fill: col(h, 'sun', 0) }) +
	(h.small ? '' : g.circle(-6, 4.5, 1.3, { fill: h.ink, stroke: false }) + g.circle(-2, 4.5, 1.3, { fill: h.ink, stroke: false }));

const vcard = (g, h) =>
	g.rect(-12.5, -9, 25, 18, 3, { fill: h.paper }) +
	g.circle(-5.5, -2, 3.2, { fill: h.b3 }) +
	g.path('M-10.5 6q0-4.5 5-4.5t5 4.5', { fill: h.b3 }) +
	(h.small ? '' : g.line('M3 -3h6M3 2h5'));

const jar = (g, h) =>
	g.path('M-7 -7h14q3 2.5 3 6.5v10q0 3-3 3h-14q-3 0-3-3v-10q0-4 3-6.5Z', { fill: h.b2 }) +
	g.rect(-8, -12, 16, 5, 1.5, { fill: h.b3 }) +
	g.rect(-5.5, -1, 11, 7, 1.2, { fill: h.paper });

const win = (g, h) =>
	g.rect(-12, -10, 24, 20, 3, { fill: h.paper }) +
	g.path('M-12 -4v-3q0-3 3-3h18q3 0 3 3v3Z', { fill: h.b2 }) +
	(h.small ? g.line('M-4 1l3 3l-3 3') : g.line('M-7 1l3.5 3l-3.5 3M1 7h5'));

// Families of the deb / rpm boxes come from the def; sticker shapes keep them apart.
const debSticker = (g, h) => g.circle(0, 3.5, 3, { fill: h.paper });
const rpmSticker = (g, h) => g.path('M0 -0.5l3.8 4l-3.8 4l-3.8-4Z', { fill: h.paper });
const msiSticker = (g, h) => g.rect(-4, 0, 8, 4.5, 1, { fill: h.paper }) + badge(g, h.paper, g.line(ARROW_DOWN));

export const ICONS = [
	plain(['package-x-generic'], 'Package', 'orange', box((h) => h.b2, (h) => h.b1)),
	plain(['application-x-archive', 'application-zip', 'application-x-tar', 'application-x-compressed-tar', 'application-gzip', 'application-x-7z-compressed', 'application-x-rar', 'application-vnd.rar', 'application-x-xz', 'application-x-bzip'], 'Archive', 'sun', zipper),
	plain(['application-x-deb', 'application-vnd.debian.binary-package'], 'Debian package', 'rose', box((h) => h.b3, (h) => h.b1, debSticker)),
	plain(['application-x-rpm'], 'RPM package', 'peri', box((h) => h.b3, (h) => h.b1, rpmSticker)),
	plain(['application-vnd.flatpak'], 'Flatpak', 'cyan', cube((h) => h.b1, (h) => h.b2, (h) => h.b3)),
	plain(['application-vnd.flatpak.ref'], 'Flatpak ref', 'cyan', (g, h) => cube((h) => h.b1, (h) => h.b2, (h) => h.b3)(g, h) + badge(g, h.paper, g.line(ARROW_UP_RIGHT))),
	plain(['application-vnd.appimage'], 'AppImage', 'mint', hexApp),
	plain(['application-x-iso9660-image', 'application-x-cd-image'], 'Disc image', 'slate', disc),
	plain(['application-x-raw-disk-image'], 'Disk image', 'slate', drive),

	plain(['application-x-executable'], 'Executable', 'slate', gear),
	plain(['application-x-sharedlib'], 'Library', 'cyan', layers),
	plain(['application-x-desktop'], 'Launcher', 'violet', launcher),
	plain(['font-x-generic', 'application-x-font-ttf', 'font-ttf', 'font-otf'], 'Font', 'peri', fontA),
	plain(['application-x-bittorrent'], 'Torrent', 'mint', torrent),
	plain(['text-calendar'], 'Calendar', 'rose', calendar),
	plain(['text-vcard'], 'Contact', 'peri', vcard),
	plain(['application-x-java-archive'], 'Java archive', 'orange', jar),
	plain(['application-x-ms-dos-executable'], 'Windows program', 'cyan', win),
	plain(['application-x-msi'], 'Installer', 'cyan', box((h) => h.b2, (h) => h.b1, msiSticker))
];
