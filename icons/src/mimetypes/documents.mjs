// Office documents + media mimetypes.
import { plain, tinted, col } from './_kit.mjs';

// ---- office (tinted pages) ----
const docLines = (g, h) =>
	g.rect(-10, -11.5, 13, 4.5, 1.5, { fill: h.b3 }) +
	(h.small ? g.line('M-10 0h20M-10 7h14') : g.line('M-10 -1h20M-10 4.5h20M-10 10h13'));

const sheet = (g, h) =>
	g.rect(-11.5, -10.5, 23, 21, 2, { fill: h.paper }) +
	g.rect(-11.5, -10.5, 23, 6, 2, { fill: h.b3 }) +
	(h.small ? g.line('M0 -4.5v15') : g.line('M-11.5 0.5h23M-11.5 5.5h23M-4 -4.5v15M3.5 -4.5v15'));

const slide = (g, h) =>
	g.rect(-12, -11, 24, 16, 2, { fill: h.paper }) +
	g.rect(-7.5, -3, 4, 5, 0.8, { fill: h.b3 }) +
	g.rect(-2, -7, 4, 9, 0.8, { fill: h.b2 }) +
	(h.small ? '' : g.rect(3.5, -5, 4, 7, 0.8, { fill: col(h, 'cyan', 1) })) +
	g.line('M0 5v5M-5 11.5l5-2.5l5 2.5');

const drawing = (g, h) =>
	g.circle(-3.5, -3.5, 7.5, { fill: h.b3 }) + g.path('M3.5 -2l8.5 13.5h-17Z', { fill: col(h, 'sun', 0) });

// Text lines over a strong label band.
const pdfMark = (g, h) =>
	g.rect(-12, 3, 24, 9, 2, { fill: h.b3 }) +
	(h.small ? g.line('M-9 -9h18M-9 -3h12') : g.line('M-9 -10h18M-9 -5h18M-9 0h11') + g.line('M-7 7.5h3M-1 7.5h3M5 7.5h3', { stroke: h.paper }));

const book = (g, h) =>
	g.path('M0 -7q-5-4-12-3v17q7-1 12 3q5-4 12-3v-17q-7-1-12 3Z', { fill: h.paper }) +
	g.line('M0 -7v17') +
	(h.small ? '' : g.line('M-8.5 -4.5q3.5 0 5.5 1M-8.5 0q3.5 0 5.5 1M8.5 -4.5q-3.5 0-5.5 1'));

const rtf = (g, h) =>
	g.rect(-11, -2.8, 9, 5.6, 1.5, { fill: col(h, 'sun', 0), stroke: false }) +
	(h.small ? g.line('M-10 -7h20M-10 0h20M-10 7h12') : g.line('M-10 -10h20M-10 -5h14M-10 0h20M-10 5h17M-10 10h11'));

// ---- media (paper pages, colored fold) ----
const picture = (g, h) =>
	g.rect(-12, -10, 24, 20, 2.5, { fill: h.b1 }) +
	g.path('M-12 7.5l7.5-8.5l5.5 6l3.5-3.5l7.5 7v1q0 2.5-2.5 2.5h-19q-2.5 0-2.5-2.5Z', { fill: h.b3 }) +
	g.circle(5, -4.5, 2.7, { fill: col(h, 'sun', 0) });

const gif = (g, h) =>
	g.rect(-8.5, -12, 20.5, 16, 2.5, { fill: h.b1 }) +
	g.rect(-12, -6, 20.5, 16, 2.5, { fill: h.paper }) +
	g.path('M-5.5 -2v8l6.5-4Z', { fill: h.b3 });

const vector = (g, h) =>
	g.line('M-9 7C-6 -9 6 9 9 -7') +
	(h.small ? '' : g.line('M-9 7l-1-9M9 -7l1 9', { sw: g.sw * 0.7 })) +
	g.rect(-12, 4, 6, 6, 1, { fill: h.b3 }) +
	g.rect(6, -10, 6, 6, 1, { fill: h.b3 });

const note = (g, h) =>
	g.line('M-3 7v-16l12-3.5v16') +
	(h.small ? '' : g.line('M-3 -4.5l12-3.5')) +
	g.circle(-6.5, 7, 3.8, { fill: h.b3 }) +
	g.circle(5.5, 3.5, 3.8, { fill: h.b3 });

const wave = (g, h) =>
	h.small
		? g.line('M-9 -3v6M-3 -9v18M3 -5v10M9 -2v4', { sw: g.sw * 1.1 })
		: g.line('M-10 -2v4M-6 -7v14M-2 -11v22M2 -5v10M6 -9v18M10 -3v6', { sw: g.sw * 1.2 });

const film = (g, h) =>
	g.rect(-12, -9, 24, 18, 3, { fill: h.b2 }) +
	(h.small ? '' : g.line('M-7.5 -9v18M7.5 -9v18')) +
	g.path('M-3 -4.5v9l7.5-4.5Z', { fill: h.paper });

export const ICONS = [
	tinted(['x-office-document', 'application-vnd.oasis.opendocument.text', 'application-vnd.openxmlformats-officedocument.wordprocessingml.document', 'application-msword'], 'Document', 'cyan', docLines),
	tinted(['x-office-spreadsheet', 'application-vnd.oasis.opendocument.spreadsheet', 'application-vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application-vnd.ms-excel'], 'Spreadsheet', 'mint', sheet),
	tinted(['x-office-presentation', 'application-vnd.oasis.opendocument.presentation', 'application-vnd.openxmlformats-officedocument.presentationml.presentation', 'application-vnd.ms-powerpoint'], 'Presentation', 'orange', slide),
	tinted(['x-office-drawing'], 'Drawing', 'violet', drawing),
	tinted(['application-pdf'], 'PDF', 'rose', pdfMark),
	tinted(['application-epub+zip'], 'EPUB', 'sun', book),
	tinted(['application-rtf'], 'Rich text', 'slate', rtf),

	plain(['image-x-generic', 'image-png', 'image-jpeg', 'image-webp'], 'Image', 'mint', picture),
	plain(['image-gif'], 'GIF', 'mint', gif),
	plain(['image-svg+xml'], 'SVG', 'mint', vector),
	plain(['audio-x-generic', 'audio-mpeg', 'audio-flac'], 'Audio', 'orange', note),
	plain(['audio-x-wav'], 'WAV', 'orange', wave),
	plain(['video-x-generic', 'video-mp4', 'video-x-matroska', 'video-webm'], 'Video', 'violet', film)
];
