#!/usr/bin/env node
// Generate the VS Code color theme extension (light + dark) from src/tokens.json and pack it
// as a .vsix (python3 zipfile, no vsce). Output goes to themes/vscode/ (build output).
//
//   node scripts/gen-vscode.mjs [--accent cyan]
//
// Workbench colors follow the GTK roles in src/gtk/_roles.scss. Syntax colors use the SAME
// named colors and role mapping as scripts/gen-editor.mjs (Text Editor / gedit schemes), so
// the editors match; a drift check compares them with apps/gtksourceview/<accent>/<mode>.xml.

import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { contrast, hexToRgb, rgbToHex } from './lib/color.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const T = JSON.parse(readFileSync(join(ROOT, 'src/tokens.json'), 'utf8'));
const NAME = readFileSync(join(ROOT, 'theme.conf'), 'utf8').match(/^NAME=(\w+)/m)[1];
const NAME_LC = NAME.toLowerCase();
const VERSION = '0.1.1';
const ENGINE = '^1.80.0';
const MODES = ['light', 'dark'];
const Cap = (m) => m[0].toUpperCase() + m.slice(1);
const OUT = join(ROOT, 'themes/vscode');

const argv = process.argv.slice(2);
const ai = argv.findIndex((a) => a === '--accent' || a.startsWith('--accent='));
const accent = ai < 0 ? 'cyan' : argv[ai].includes('=') ? argv[ai].split('=')[1] : argv[ai + 1];
if (!T.accents[accent]) {
	console.error(`unknown accent '${accent}' (choose: ${Object.keys(T.accents).join(' ')})`);
	process.exit(1);
}

const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
// A token with an alpha channel appended (VS Code needs translucency for some overlays).
const alpha = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
// Composite a #rrggbbaa over an opaque background, for contrast checks.
function flat(hex, bg) {
	if (hex.length === 7) return hex;
	const a = parseInt(hex.slice(7), 16) / 255;
	const f = hexToRgb(hex.slice(0, 7));
	const b = hexToRgb(bg);
	return rgbToHex(f.map((v, i) => v * a + b[i] * (1 - a)));
}
// Opaque mix like GTK's mix($fg, $bg, w): w of a into b (the GTK theme's button hover uses 8%).
const mix = (a, b, w) => flat(alpha(a, w), b);
const ratio = (fg, bg) => +contrast(flat(fg, bg), bg).toFixed(2); // bg must be opaque
// Button hover: GTK's 8% text mix when it keeps 4.5:1, else shift the fill away from the text.
function hover(fg, bg, t) {
	const gtk = mix(fg, bg, 0.08);
	if (ratio(fg, gtk) >= 4.5) return gtk;
	const away = contrast(t.ink, fg) > contrast(t.paper, fg) ? t.ink : t.paper;
	return mix(away, bg, 0.12);
}

function palette(mode) {
	const t = T[mode];
	const a = T.accents[accent][mode].colors;
	const ansi = T.ansi[mode].colors.map((c) => c.hex);
	// Editor colors: MIRRORS `colors` in scripts/gen-editor.mjs (checked against its output below).
	const ed = {
		bg: t.sheet,
		line_bg: t.paper,
		fg: t.ink,
		fg2: t.ink2,
		muted: t.muted,
		rule: t.line,
		sel: a.c1,
		cursor: a.focus,
		accent: a.cdeep,
		mark: t.sun,
		onmark: t.edge,
		red: ansi[1],
		green: ansi[2],
		yellow: ansi[3],
		blue: ansi[4],
		magenta: ansi[5],
		cyan: ansi[6]
	};
	// UI roles: MIRRORS src/gtk/_roles.scss.
	const dark = mode === 'dark';
	const ui = {
		window: t.paper,
		view: t.sheet,
		sidebar: t.card,
		popover: t.sheet,
		fg: t.ink,
		fg2: t.ink2,
		dim: t.muted,
		outline: dark ? t.muted : t.edge,
		rule: t.line,
		pop: dark ? t.line : t.pop,
		accent: a.cdeep,
		onaccent: a.onaccent,
		selection: a.c1,
		onselection: t.ink,
		focus: a.focus,
		error: ansi[1],
		success: ansi[2],
		warning: ansi[3],
		info: ansi[4],
		onstatus: t.paper,
		mint: t.mint,
		rose: t.rose,
		peri: t.peri,
		sun: t.sun,
		// code blocks: a sunken well, so they stand apart from the sidebar/chat they sit in
		well: dark ? t.paper : t.facel
	};
	ui.accentHover = hover(ui.onaccent, ui.accent, t);
	return { t, a, ansi, ed, ui, term: T.ansi[mode] };
}

// Drift check: the mirrored editor colors must equal the gtksourceview scheme's named colors.
function driftCheck(mode, ed) {
	const xml = readFileSync(join(ROOT, `apps/gtksourceview/${accent}/${mode}.xml`), 'utf8');
	const got = Object.fromEntries([...xml.matchAll(/<color\s+name="(\w+)"\s+value="([^"]+)"/g)].map((m) => [m[1], m[2]]));
	const diff = Object.keys({ ...got, ...ed }).filter((k) => got[k] !== ed[k]);
	if (diff.length) {
		console.error(`editor colors drifted from apps/gtksourceview/${accent}/${mode}.xml: ${diff.join(', ')}`);
		console.error('update the mirrored map in scripts/gen-vscode.mjs (or rerun scripts/gen-editor.mjs)');
		process.exit(1);
	}
}

// TextMate scopes for each gtksourceview def:* style of gen-editor.mjs.
// [scopes, color role, fontStyle]
const TM = [
	// def:identifier
	[['variable', 'variable.other', 'variable.parameter', 'meta.definition.variable', 'entity.name.variable'], 'fg2'],
	[['punctuation', 'keyword.operator', 'meta.brace', 'source'], 'fg'],
	// def:comment, def:shebang, def:doc-comment-element
	[['comment', 'punctuation.definition.comment'], 'muted', 'italic'],
	[['comment.line.shebang', 'punctuation.definition.comment.shebang'], 'muted', 'bold'],
	[['comment.block.documentation', 'storage.type.class.jsdoc', 'entity.name.type.instance.jsdoc', 'variable.other.jsdoc', 'keyword.other.phpdoc', 'comment.block.documentation keyword'], 'fg2', 'italic'],
	// def:constant, def:number, def:boolean, def:special-constant
	[['constant', 'constant.numeric', 'constant.language', 'constant.other', 'support.constant', 'variable.other.constant', 'variable.other.enummember', 'entity.name.constant', 'keyword.other.unit'], 'yellow'],
	// def:string
	[['string', 'string.quoted', 'string.template', 'string.unquoted', 'punctuation.definition.string', 'markup.inline.raw.string'], 'green'],
	// def:special-char
	[['constant.character.escape', 'constant.character', 'string.regexp', 'constant.other.placeholder', 'punctuation.definition.template-expression', 'punctuation.section.embedded'], 'red'],
	// def:statement, def:keyword
	[['keyword', 'keyword.control', 'keyword.other', 'keyword.operator.new', 'keyword.operator.expression', 'keyword.operator.logical.python', 'keyword.operator.word', 'storage', 'storage.type', 'storage.modifier'], 'magenta', 'bold'],
	// def:type
	[['entity.name.type', 'entity.name.class', 'entity.name.namespace', 'entity.other.inherited-class', 'support.type', 'support.class', 'storage.type.primitive', 'storage.type.built-in', 'entity.name.type.parameter'], 'blue', 'bold'],
	// def:function
	[['entity.name.function', 'support.function', 'meta.function-call entity.name.function', 'variable.function', 'meta.function-call.generic'], 'accent'],
	// def:builtin, python:builtin-function
	[['support.function.builtin', 'support.type.builtin', 'support.function.builtin.python', 'variable.language', 'support.variable', 'entity.name.function.decorator', 'meta.decorator', 'punctuation.decorator'], 'cyan'],
	// def:preprocessor
	[['meta.preprocessor', 'keyword.control.directive', 'keyword.control.import', 'keyword.control.export', 'keyword.control.from', 'entity.name.function.preprocessor', 'punctuation.definition.directive', 'keyword.control.preprocessor'], 'red'],
	// def:heading
	[['markup.heading', 'entity.name.section', 'markup.heading entity.name', 'punctuation.definition.heading'], 'accent', 'bold'],
	// def:emphasis / strong / underlined / deletion
	[['markup.italic', 'emphasis'], null, 'italic'],
	[['markup.bold', 'strong'], null, 'bold'],
	[['markup.underline'], null, 'underline'],
	[['markup.strikethrough'], null, 'strikethrough'],
	// def:inline-code, def:preformatted-section
	[['markup.inline.raw', 'markup.fenced_code', 'markup.raw', 'markup.fenced_code.block.markdown'], 'cyan'],
	// def:list-marker
	[['punctuation.definition.list.begin.markdown', 'punctuation.definition.list', 'beginning.punctuation.definition.list.markdown', 'markup.list.numbered punctuation', 'markup.quote punctuation.definition.quote'], 'accent', 'bold'],
	// def:link-text, def:link-destination, def:net-address
	[['string.other.link', 'markup.underline.link.image', 'meta.link.reference', 'entity.name.label'], 'accent'],
	[['markup.underline.link', 'meta.link.inline.markdown markup.underline.link'], 'muted', 'italic underline'],
	[['constant.other.reference.link', 'meta.link.email', 'string.other.link.description.markdown'], 'accent', 'underline'],
	// def:note
	[['markup.quote'], 'fg2', 'italic'],
	// def:error, def:warning
	[['invalid', 'invalid.illegal'], 'red', 'underline'],
	[['invalid.deprecated'], 'yellow', 'strikethrough'],
	// diff:*
	[['markup.inserted', 'meta.diff.header.to-file', 'punctuation.definition.inserted'], 'green'],
	[['markup.deleted', 'meta.diff.header.from-file', 'punctuation.definition.deleted'], 'red'],
	[['markup.changed', 'punctuation.definition.changed'], 'yellow'],
	[['meta.diff.range', 'meta.diff.index', 'meta.separator.diff'], 'blue'],
	[['meta.diff.header', 'meta.diff.header.git'], 'magenta', 'bold'],
	// xml:attribute-name, xml:element-name, css:property-name
	[['entity.other.attribute-name', 'entity.other.attribute-name.id', 'entity.other.attribute-name.class'], 'blue'],
	[['entity.name.tag', 'meta.tag.sgml.doctype', 'punctuation.definition.tag'], 'magenta'],
	[['support.type.property-name', 'support.type.property-name.css', 'support.type.property-name.json', 'meta.object-literal.key', 'support.type.vendored.property-name'], 'blue'],
	[['support.type.property-name.json string', 'meta.structure.dictionary.key.python'], 'blue'],
	[['support.constant.property-value.css', 'support.constant.color', 'constant.other.color'], 'yellow'],
	[['entity.other.attribute-name.pseudo-class', 'entity.other.attribute-name.pseudo-element'], 'cyan'],
	// YAML / TOML / INI keys read like property names
	[['entity.name.tag.yaml', 'support.type.property-name.toml', 'keyword.other.definition.ini', 'entity.name.tag.toml'], 'blue']
];

// Semantic tokens, same roles. [selector, role, {bold, italic, strikethrough}]
const SEM = [
	['namespace', 'blue'],
	['type', 'blue', { bold: true }],
	['class', 'blue', { bold: true }],
	['interface', 'blue', { bold: true }],
	['enum', 'blue', { bold: true }],
	['struct', 'blue', { bold: true }],
	['typeParameter', 'blue'],
	['type.defaultLibrary', 'cyan'],
	['class.defaultLibrary', 'cyan'],
	['function', 'accent'],
	['method', 'accent'],
	['function.defaultLibrary', 'cyan'],
	['method.defaultLibrary', 'cyan'],
	['macro', 'red'],
	['decorator', 'cyan'],
	['variable', 'fg2'],
	['parameter', 'fg2'],
	['property', 'fg2'],
	['variable.readonly', 'yellow'],
	['variable.defaultLibrary', 'cyan'],
	['property.readonly', 'yellow'],
	['enumMember', 'yellow'],
	['event', 'accent'],
	['label', 'fg2'],
	['keyword', 'magenta', { bold: true }],
	['modifier', 'magenta', { bold: true }],
	['comment', 'muted', { italic: true }],
	['string', 'green'],
	['number', 'yellow'],
	['regexp', 'red'],
	['operator', 'fg'],
	['selfParameter', 'cyan'],
	['*.deprecated', null, { strikethrough: true }]
];

function workbench({ ed, ui, term, a, t }) {
	const ansiNames = ['Black', 'Red', 'Green', 'Yellow', 'Blue', 'Magenta', 'Cyan', 'White'];
	const termColors = Object.fromEntries(
		term.colors.map((c, i) => [`terminal.ansi${i < 8 ? '' : 'Bright'}${ansiNames[i % 8]}`, c.hex])
	);
	const scroll = (base, k) => ({
		[`${base}.background`]: alpha(ui.dim, 0.28),
		[`${base}.hoverBackground`]: alpha(ui.dim, 0.45),
		[`${base}.activeBackground`]: alpha(ui.dim, 0.6),
		...k
	});
	return {
		// base
		foreground: ui.fg,
		descriptionForeground: ui.dim,
		disabledForeground: alpha(ui.dim, 0.75),
		errorForeground: ui.error,
		focusBorder: ui.focus,
		'icon.foreground': ui.fg2,
		'selection.background': ui.selection,
		'widget.border': ui.outline,
		'widget.shadow': alpha(ui.pop, 0.3),
		'sash.hoverBorder': ui.focus,
		'textLink.foreground': ui.accent,
		'textLink.activeForeground': ui.accent,
		'textBlockQuote.background': ui.sidebar,
		'textBlockQuote.border': ui.accent,
		'textCodeBlock.background': ui.well,
		'textPreformat.foreground': ui.accent,
		'textPreformat.background': ui.well,
		'textSeparator.foreground': ui.rule,
		'progressBar.background': ui.accent,
		'toolbar.hoverBackground': alpha(ui.rule, 0.8),
		'toolbar.activeBackground': ui.rule,
		'keybindingLabel.background': ui.sidebar,
		'keybindingLabel.foreground': ui.fg,
		'keybindingLabel.border': ui.outline,
		'keybindingLabel.bottomBorder': ui.outline,

		// title bar + command center
		'titleBar.activeBackground': ui.window,
		'titleBar.activeForeground': ui.fg,
		'titleBar.inactiveBackground': ui.window,
		'titleBar.inactiveForeground': ui.dim,
		'titleBar.border': ui.rule,
		'menubar.selectionBackground': ui.rule,
		'menubar.selectionForeground': ui.fg,
		'commandCenter.background': ui.view,
		'commandCenter.foreground': ui.fg,
		'commandCenter.activeBackground': ui.sidebar,
		'commandCenter.activeForeground': ui.fg,
		'commandCenter.border': ui.outline,
		'commandCenter.activeBorder': ui.outline,
		'commandCenter.inactiveForeground': ui.dim,
		'commandCenter.inactiveBorder': ui.rule,
		'commandCenter.debuggingBackground': alpha(ui.warning, 0.25),

		// menus
		'menu.background': ui.popover,
		'menu.foreground': ui.fg,
		'menu.selectionBackground': ui.selection,
		'menu.selectionForeground': ui.onselection,
		'menu.separatorBackground': ui.rule,
		'menu.border': ui.outline,

		// activity bar
		'activityBar.background': ui.window,
		'activityBar.foreground': ui.fg,
		'activityBar.inactiveForeground': ui.dim,
		'activityBar.border': ui.rule,
		'activityBar.activeBorder': ui.accent,
		'activityBar.activeBackground': alpha(ui.selection, 0.5),
		'activityBar.activeFocusBorder': ui.focus,
		'activityBarBadge.background': ui.accent,
		'activityBarBadge.foreground': ui.onaccent,
		'activityBarTop.foreground': ui.fg,
		'activityBarTop.inactiveForeground': ui.dim,
		'activityBarTop.activeBorder': ui.accent,

		// side bar
		'sideBar.background': ui.sidebar,
		'sideBar.foreground': ui.fg,
		'sideBar.border': ui.rule,
		'sideBar.dropBackground': alpha(ui.selection, 0.4),
		'sideBarTitle.foreground': ui.fg,
		'sideBarSectionHeader.background': ui.sidebar,
		'sideBarSectionHeader.foreground': ui.fg,
		'sideBarSectionHeader.border': ui.rule,
		'sideBarStickyScroll.background': ui.sidebar,
		'sideBarStickyScroll.shadow': alpha(ui.pop, 0.25),

		// lists and trees
		'list.activeSelectionBackground': ui.selection,
		'list.activeSelectionForeground': ui.onselection,
		'list.activeSelectionIconForeground': ui.onselection,
		'list.inactiveSelectionBackground': ui.rule,
		'list.inactiveSelectionForeground': ui.fg,
		'list.focusBackground': ui.selection,
		'list.focusForeground': ui.onselection,
		'list.focusOutline': ui.focus,
		'list.inactiveFocusOutline': ui.rule,
		'list.hoverBackground': alpha(ui.rule, 0.55),
		'list.hoverForeground': ui.fg,
		'list.dropBackground': alpha(ui.selection, 0.5),
		'list.highlightForeground': ui.accent,
		'list.focusHighlightForeground': ui.onselection,
		'list.errorForeground': ui.error,
		'list.warningForeground': ui.warning,
		'list.invalidItemForeground': ui.error,
		'list.deemphasizedForeground': ui.dim,
		'list.filterMatchBackground': alpha(ui.sun, 0.6),
		'list.filterMatchBorder': ui.warning,
		'listFilterWidget.background': ui.popover,
		'listFilterWidget.outline': ui.focus,
		'listFilterWidget.noMatchesOutline': ui.error,
		'tree.indentGuidesStroke': ui.rule,
		'tree.inactiveIndentGuidesStroke': alpha(ui.rule, 0.6),
		'tree.tableColumnsBorder': ui.rule,
		'tree.tableOddRowsBackground': alpha(ui.rule, 0.25),

		// inputs, dropdowns, checkboxes
		'input.background': ui.view,
		'input.foreground': ui.fg,
		'input.border': ui.outline,
		'input.placeholderForeground': ui.dim,
		'inputOption.activeBackground': alpha(ui.selection, 0.6),
		'inputOption.activeBorder': ui.focus,
		'inputOption.activeForeground': ui.fg,
		'inputOption.hoverBackground': alpha(ui.rule, 0.8),
		'inputValidation.errorBackground': ui.rose,
		'inputValidation.errorForeground': ui.fg,
		'inputValidation.errorBorder': ui.error,
		'inputValidation.warningBackground': ui.sun,
		'inputValidation.warningForeground': ui.fg,
		'inputValidation.warningBorder': ui.warning,
		'inputValidation.infoBackground': ui.peri,
		'inputValidation.infoForeground': ui.fg,
		'inputValidation.infoBorder': ui.info,
		'dropdown.background': ui.view,
		'dropdown.foreground': ui.fg,
		'dropdown.border': ui.outline,
		'dropdown.listBackground': ui.popover,
		'checkbox.background': ui.view,
		'checkbox.foreground': ui.fg,
		'checkbox.border': ui.outline,
		'checkbox.selectBackground': ui.popover,
		'checkbox.selectBorder': ui.focus,
		'radio.activeBackground': alpha(ui.selection, 0.6),
		'radio.activeForeground': ui.fg,
		'radio.activeBorder': ui.focus,
		'radio.inactiveBorder': ui.outline,

		// buttons and badges
		'button.background': ui.accent,
		'button.foreground': ui.onaccent,
		'button.hoverBackground': ui.accentHover,
		'button.border': ui.outline,
		'button.separator': alpha(ui.onaccent, 0.4),
		'button.secondaryBackground': ui.sidebar,
		'button.secondaryForeground': ui.fg,
		'button.secondaryHoverBackground': ui.rule,
		'extensionButton.background': ui.accent,
		'extensionButton.foreground': ui.onaccent,
		'extensionButton.hoverBackground': ui.accentHover,
		'extensionButton.separator': alpha(ui.onaccent, 0.4),
		'extensionButton.prominentBackground': ui.accent,
		'extensionButton.prominentForeground': ui.onaccent,
		'extensionButton.prominentHoverBackground': ui.accentHover,
		'extensionBadge.remoteBackground': ui.accent,
		'extensionBadge.remoteForeground': ui.onaccent,
		'extensionIcon.starForeground': ui.warning,
		'extensionIcon.verifiedForeground': ui.accent,
		'badge.background': ui.accent,
		'badge.foreground': ui.onaccent,

		// scrollbars and minimap
		'scrollbar.shadow': alpha(ui.pop, 0.2),
		...scroll('scrollbarSlider'),
		...scroll('minimapSlider'),
		'minimap.background': ui.view,
		'minimap.selectionHighlight': ui.selection,
		'minimap.selectionOccurrenceHighlight': alpha(ui.selection, 0.7),
		'minimap.findMatchHighlight': ui.sun,
		'minimap.errorHighlight': ui.error,
		'minimap.warningHighlight': ui.warning,
		'minimap.infoHighlight': ui.info,
		'minimapGutter.addedBackground': ed.green,
		'minimapGutter.modifiedBackground': ed.yellow,
		'minimapGutter.deletedBackground': ed.red,

		// editor
		'editor.background': ed.bg,
		'editor.foreground': ed.fg,
		'editorCursor.foreground': ed.cursor,
		'editorCursor.background': ed.bg,
		'editor.lineHighlightBackground': ed.line_bg,
		'editor.lineHighlightBorder': ed.line_bg,
		'editorLineNumber.foreground': ed.muted,
		'editorLineNumber.activeForeground': ed.fg2,
		'editorLineNumber.dimmedForeground': alpha(ed.muted, 0.6),
		'editor.selectionBackground': ed.sel,
		'editor.selectionForeground': ed.fg,
		'editor.inactiveSelectionBackground': alpha(ed.sel, 0.6),
		'editor.selectionHighlightBackground': alpha(ed.sel, 0.45),
		'editor.selectionHighlightBorder': alpha(ui.focus, 0.6),
		'editor.wordHighlightBackground': alpha(ed.rule, 0.6),
		'editor.wordHighlightStrongBackground': alpha(ed.sel, 0.45),
		'editor.wordHighlightTextBackground': alpha(ed.rule, 0.6),
		'editor.findMatchBackground': ed.mark,
		'editor.findMatchForeground': ed.onmark,
		'editor.findMatchBorder': ed.yellow,
		'editor.findMatchHighlightBackground': alpha(ed.mark, 0.6),
		'editor.findMatchHighlightBorder': alpha(ed.yellow, 0.5),
		'editor.findRangeHighlightBackground': alpha(ed.rule, 0.4),
		'editor.hoverHighlightBackground': alpha(ed.sel, 0.35),
		'editor.rangeHighlightBackground': alpha(ed.rule, 0.45),
		'editor.symbolHighlightBackground': alpha(ed.mark, 0.6),
		'editor.linkedEditingBackground': alpha(ed.sel, 0.35),
		'editor.foldBackground': alpha(ed.rule, 0.35),
		'editor.foldPlaceholderForeground': ed.muted,
		'editor.snippetTabstopHighlightBackground': alpha(ed.sel, 0.4),
		'editor.snippetFinalTabstopHighlightBorder': ed.accent,
		'editorLink.activeForeground': ed.accent,
		'editorWhitespace.foreground': ed.rule,
		'editorIndentGuide.background1': ed.rule,
		'editorIndentGuide.activeBackground1': ed.muted,
		'editorRuler.foreground': ed.rule,
		'editorCodeLens.foreground': ed.muted,
		'editorInlayHint.foreground': ed.muted,
		'editorInlayHint.background': ui.sidebar,
		'editorInlayHint.typeForeground': ed.muted,
		'editorInlayHint.parameterForeground': ed.muted,
		'editorLightBulb.foreground': ed.yellow,
		'editorLightBulbAutoFix.foreground': ed.accent,
		'editorBracketMatch.background': alpha(ed.sel, 0.6),
		'editorBracketMatch.border': ui.focus,
		'editorBracketHighlight.foreground1': ed.accent,
		'editorBracketHighlight.foreground2': ed.magenta,
		'editorBracketHighlight.foreground3': ed.blue,
		'editorBracketHighlight.foreground4': ed.green,
		'editorBracketHighlight.foreground5': ed.yellow,
		'editorBracketHighlight.foreground6': ed.cyan,
		'editorBracketHighlight.unexpectedBracket.foreground': ed.red,
		'editorBracketPairGuide.activeBackground1': ed.accent,
		'editorUnicodeHighlight.border': ed.yellow,
		'editorError.foreground': ui.error,
		'editorWarning.foreground': ui.warning,
		'editorInfo.foreground': ui.info,
		'editorHint.foreground': ed.muted,
		'editorUnnecessaryCode.opacity': alpha(ed.fg, 0.63), // only the alpha is used
		'editorGhostText.foreground': ed.muted,
		'editorStickyScroll.background': ed.bg,
		'editorStickyScroll.border': ed.rule,
		'editorStickyScroll.shadow': alpha(ui.pop, 0.25),
		'editorStickyScrollHover.background': ed.line_bg,
		'editorGutter.background': ed.bg,
		'editorGutter.addedBackground': ed.green,
		'editorGutter.modifiedBackground': ed.yellow,
		'editorGutter.deletedBackground': ed.red,
		'editorGutter.foldingControlForeground': ed.muted,
		'editorGutter.commentRangeForeground': ed.muted,
		'editorOverviewRuler.border': ed.rule,
		'editorOverviewRuler.background': ed.bg,
		'editorOverviewRuler.errorForeground': ui.error,
		'editorOverviewRuler.warningForeground': ui.warning,
		'editorOverviewRuler.infoForeground': ui.info,
		'editorOverviewRuler.findMatchForeground': ed.yellow,
		'editorOverviewRuler.selectionHighlightForeground': ed.sel,
		'editorOverviewRuler.addedForeground': ed.green,
		'editorOverviewRuler.modifiedForeground': ed.yellow,
		'editorOverviewRuler.deletedForeground': ed.red,
		'editorOverviewRuler.bracketMatchForeground': ed.muted,

		// editor groups and tabs
		'editorGroup.border': ui.rule,
		'editorGroup.dropBackground': alpha(ui.selection, 0.4),
		'editorGroup.emptyBackground': ui.window,
		'editorGroupHeader.tabsBackground': ui.window,
		'editorGroupHeader.tabsBorder': ui.rule,
		'editorGroupHeader.noTabsBackground': ed.bg,
		'editorGroupHeader.border': ui.rule,
		'tab.activeBackground': ed.bg,
		'tab.activeForeground': ui.fg,
		'tab.activeBorder': ed.bg,
		'tab.activeBorderTop': ui.accent,
		'tab.unfocusedActiveBackground': ed.bg,
		'tab.unfocusedActiveForeground': ui.fg2,
		'tab.unfocusedActiveBorderTop': ui.dim,
		'tab.inactiveBackground': ui.window,
		'tab.inactiveForeground': ui.dim,
		'tab.unfocusedInactiveForeground': ui.dim,
		'tab.hoverBackground': ui.sidebar,
		'tab.hoverForeground': ui.fg,
		'tab.unfocusedHoverBackground': ui.sidebar,
		'tab.border': ui.rule,
		'tab.lastPinnedBorder': ui.dim,
		'tab.activeModifiedBorder': ui.accent,
		'tab.inactiveModifiedBorder': ui.dim,
		'tab.dragAndDropBorder': ui.focus,
		'tab.selectedBackground': ed.bg,
		'tab.selectedForeground': ui.fg,
		'tab.selectedBorderTop': ui.accent,

		// breadcrumbs
		'breadcrumb.background': ed.bg,
		'breadcrumb.foreground': ui.dim,
		'breadcrumb.focusForeground': ui.fg,
		'breadcrumb.activeSelectionForeground': ui.fg,
		'breadcrumbPicker.background': ui.popover,

		// editor widgets: find, suggest, hover, peek
		'editorWidget.background': ui.popover,
		'editorWidget.foreground': ui.fg,
		'editorWidget.border': ui.outline,
		'editorWidget.resizeBorder': ui.focus,
		'editorSuggestWidget.background': ui.popover,
		'editorSuggestWidget.foreground': ui.fg,
		'editorSuggestWidget.border': ui.outline,
		'editorSuggestWidget.selectedBackground': ui.selection,
		'editorSuggestWidget.selectedForeground': ui.onselection,
		'editorSuggestWidget.selectedIconForeground': ui.onselection,
		'editorSuggestWidget.highlightForeground': ui.accent,
		'editorSuggestWidget.focusHighlightForeground': ui.onselection,
		'editorSuggestWidgetStatus.foreground': ui.dim,
		'editorHoverWidget.background': ui.popover,
		'editorHoverWidget.foreground': ui.fg,
		'editorHoverWidget.border': ui.outline,
		'editorHoverWidget.highlightForeground': ui.accent,
		'editorHoverWidget.statusBarBackground': ui.sidebar,
		'editorMarkerNavigation.background': ui.popover,
		'editorMarkerNavigationError.background': ui.error,
		'editorMarkerNavigationWarning.background': ui.warning,
		'editorMarkerNavigationInfo.background': ui.info,
		'peekView.border': ui.focus,
		'peekViewTitle.background': ui.window,
		'peekViewTitleLabel.foreground': ui.fg,
		'peekViewTitleDescription.foreground': ui.dim,
		'peekViewEditor.background': ui.sidebar,
		'peekViewEditorGutter.background': ui.sidebar,
		'peekViewEditor.matchHighlightBackground': alpha(ed.mark, 0.7),
		'peekViewEditor.matchHighlightBorder': ed.yellow,
		'peekViewEditorStickyScroll.background': ui.sidebar,
		'peekViewResult.background': ui.window,
		'peekViewResult.fileForeground': ui.fg,
		'peekViewResult.lineForeground': ui.fg2,
		'peekViewResult.matchHighlightBackground': alpha(ed.mark, 0.7),
		'peekViewResult.selectionBackground': ui.selection,
		'peekViewResult.selectionForeground': ui.onselection,

		// diff + merge
		'diffEditor.insertedTextBackground': alpha(ed.green, 0.22),
		'diffEditor.removedTextBackground': alpha(ed.red, 0.22),
		'diffEditor.insertedLineBackground': alpha(ui.mint, 0.75),
		'diffEditor.removedLineBackground': alpha(ui.rose, 0.75),
		'diffEditorGutter.insertedLineBackground': alpha(ui.mint, 0.9),
		'diffEditorGutter.removedLineBackground': alpha(ui.rose, 0.9),
		'diffEditorOverview.insertedForeground': ed.green,
		'diffEditorOverview.removedForeground': ed.red,
		'diffEditor.border': ui.rule,
		'diffEditor.diagonalFill': alpha(ui.rule, 0.8),
		'diffEditor.unchangedRegionBackground': ui.window,
		'diffEditor.unchangedRegionForeground': ui.dim,
		'diffEditor.move.border': ui.dim,
		'merge.currentHeaderBackground': alpha(ui.mint, 0.9),
		'merge.currentContentBackground': alpha(ui.mint, 0.45),
		'merge.incomingHeaderBackground': alpha(ui.peri, 0.9),
		'merge.incomingContentBackground': alpha(ui.peri, 0.45),
		'merge.commonHeaderBackground': alpha(ui.rule, 0.9),
		'merge.commonContentBackground': alpha(ui.rule, 0.45),
		'merge.border': ui.rule,
		'editorOverviewRuler.currentContentForeground': ed.green,
		'editorOverviewRuler.incomingContentForeground': ed.blue,
		'mergeEditor.change.background': alpha(ui.mint, 0.5),
		'mergeEditor.change.word.background': alpha(ed.green, 0.22),
		'mergeEditor.conflict.unhandledFocused.border': ed.yellow,
		'mergeEditor.conflict.handledFocused.border': ed.green,

		// git decorations (sidebar text)
		'gitDecoration.addedResourceForeground': ed.green,
		'gitDecoration.untrackedResourceForeground': ed.green,
		'gitDecoration.modifiedResourceForeground': ed.yellow,
		'gitDecoration.stageModifiedResourceForeground': ed.yellow,
		'gitDecoration.renamedResourceForeground': ed.cyan,
		'gitDecoration.deletedResourceForeground': ed.red,
		'gitDecoration.stageDeletedResourceForeground': ed.red,
		'gitDecoration.conflictingResourceForeground': ed.magenta,
		'gitDecoration.submoduleResourceForeground': ed.blue,
		'gitDecoration.ignoredResourceForeground': ed.muted,
		'scmGraph.historyItemHoverAdditionsForeground': ed.green,
		'scmGraph.historyItemHoverDeletionsForeground': ed.red,

		// panel + terminal (same surfaces as the Ghostty theme)
		'panel.background': term.background,
		'panel.border': ui.rule,
		'panel.dropBorder': ui.focus,
		'panelTitle.activeForeground': ui.fg,
		'panelTitle.activeBorder': ui.accent,
		'panelTitle.inactiveForeground': ui.dim,
		'panelInput.border': ui.outline,
		'panelSection.border': ui.rule,
		'panelSectionHeader.background': ui.window,
		'panelSectionHeader.foreground': ui.fg,
		'panelStickyScroll.background': term.background,
		'outputView.background': term.background,
		'terminal.background': term.background,
		'terminal.foreground': term.foreground,
		'terminalCursor.foreground': a.brand,
		'terminalCursor.background': t['brand-ink'],
		'terminal.selectionBackground': a.c1,
		'terminal.selectionForeground': t.ink,
		'terminal.inactiveSelectionBackground': alpha(a.c1, 0.6),
		'terminal.border': ui.rule,
		'terminal.tab.activeBorder': ui.accent,
		'terminal.findMatchBackground': ui.sun,
		'terminal.findMatchBorder': ed.yellow,
		'terminal.findMatchHighlightBackground': alpha(ui.sun, 0.6),
		'terminal.dropBackground': alpha(ui.selection, 0.4),
		'terminal.hoverHighlightBackground': alpha(ui.selection, 0.3),
		'terminalCommandDecoration.defaultBackground': ui.dim,
		'terminalCommandDecoration.successBackground': ed.green,
		'terminalCommandDecoration.errorBackground': ed.red,
		'terminalOverviewRuler.cursorForeground': ui.focus,
		'terminalOverviewRuler.findMatchForeground': ed.yellow,
		'terminalStickyScroll.background': term.background,
		...termColors,

		// status bar
		'statusBar.background': ui.window,
		'statusBar.foreground': ui.fg,
		'statusBar.border': ui.rule,
		'statusBar.focusBorder': ui.focus,
		'statusBar.noFolderBackground': ui.window,
		'statusBar.noFolderForeground': ui.fg,
		'statusBar.noFolderBorder': ui.rule,
		'statusBar.debuggingBackground': ui.accent,
		'statusBar.debuggingForeground': ui.onaccent,
		'statusBar.debuggingBorder': ui.accent,
		'statusBarItem.hoverBackground': ui.rule,
		'statusBarItem.hoverForeground': ui.fg,
		'statusBarItem.activeBackground': alpha(ui.selection, 0.8),
		'statusBarItem.focusBorder': ui.focus,
		'statusBarItem.prominentBackground': ui.selection,
		'statusBarItem.prominentForeground': ui.onselection,
		'statusBarItem.prominentHoverBackground': alpha(ui.selection, 0.8),
		'statusBarItem.remoteBackground': ui.accent,
		'statusBarItem.remoteForeground': ui.onaccent,
		'statusBarItem.remoteHoverBackground': ui.accentHover,
		'statusBarItem.remoteHoverForeground': ui.onaccent,
		'statusBarItem.offlineBackground': ui.warning,
		'statusBarItem.offlineForeground': ui.onstatus,
		'statusBarItem.errorBackground': ui.error,
		'statusBarItem.errorForeground': ui.onstatus,
		'statusBarItem.errorHoverBackground': alpha(ui.error, 0.9),
		'statusBarItem.errorHoverForeground': ui.onstatus,
		'statusBarItem.warningBackground': ui.warning,
		'statusBarItem.warningForeground': ui.onstatus,
		'statusBarItem.warningHoverBackground': alpha(ui.warning, 0.9),
		'statusBarItem.warningHoverForeground': ui.onstatus,
		'statusBarItem.compactHoverBackground': ui.rule,

		// notifications
		'notifications.background': ui.popover,
		'notifications.foreground': ui.fg,
		'notifications.border': ui.rule,
		'notificationCenter.border': ui.outline,
		'notificationCenterHeader.background': ui.window,
		'notificationCenterHeader.foreground': ui.fg,
		'notificationToast.border': ui.outline,
		'notificationLink.foreground': ui.accent,
		'notificationsErrorIcon.foreground': ui.error,
		'notificationsWarningIcon.foreground': ui.warning,
		'notificationsInfoIcon.foreground': ui.info,

		// quick input / command palette
		'quickInput.background': ui.popover,
		'quickInput.foreground': ui.fg,
		'quickInputTitle.background': ui.window,
		'quickInputList.focusBackground': ui.selection,
		'quickInputList.focusForeground': ui.onselection,
		'quickInputList.focusIconForeground': ui.onselection,
		'pickerGroup.foreground': ui.accent,
		'pickerGroup.border': ui.rule,

		// debug
		'debugToolBar.background': ui.popover,
		'debugToolBar.border': ui.outline,
		'debugIcon.breakpointForeground': ed.red,
		'debugIcon.breakpointDisabledForeground': ed.muted,
		'debugIcon.breakpointUnverifiedForeground': ed.muted,
		'debugIcon.breakpointCurrentStackframeForeground': ed.yellow,
		'debugIcon.breakpointStackframeForeground': ed.green,
		'debugIcon.startForeground': ed.green,
		'debugIcon.pauseForeground': ed.blue,
		'debugIcon.stopForeground': ed.red,
		'debugIcon.disconnectForeground': ed.red,
		'debugIcon.restartForeground': ed.green,
		'debugIcon.stepOverForeground': ed.blue,
		'debugIcon.stepIntoForeground': ed.blue,
		'debugIcon.stepOutForeground': ed.blue,
		'debugIcon.continueForeground': ed.blue,
		'debugIcon.stepBackForeground': ed.blue,
		'debugConsole.infoForeground': ed.blue,
		'debugConsole.warningForeground': ed.yellow,
		'debugConsole.errorForeground': ed.red,
		'debugConsole.sourceForeground': ed.fg2,
		'debugConsoleInputIcon.foreground': ed.accent,
		'debugExceptionWidget.background': ui.rose,
		'debugExceptionWidget.border': ed.red,
		'debugTokenExpression.name': ed.magenta,
		'debugTokenExpression.value': ed.fg2,
		'debugTokenExpression.string': ed.green,
		'debugTokenExpression.number': ed.yellow,
		'debugTokenExpression.boolean': ed.yellow,
		'debugTokenExpression.error': ed.red,
		'debugView.stateLabelBackground': ui.rule,
		'debugView.stateLabelForeground': ui.fg,
		'debugView.valueChangedHighlight': ui.accent,
		'editor.stackFrameHighlightBackground': alpha(ui.sun, 0.6),
		'editor.focusedStackFrameHighlightBackground': alpha(ui.mint, 0.8),

		// settings, welcome, misc
		'settings.headerForeground': ui.fg,
		'settings.modifiedItemIndicator': ui.accent,
		'settings.focusedRowBackground': alpha(ui.rule, 0.4),
		'settings.focusedRowBorder': ui.focus,
		'settings.rowHoverBackground': alpha(ui.rule, 0.3),
		'settings.headerBorder': ui.rule,
		'settings.sashBorder': ui.rule,
		'settings.dropdownBackground': ui.view,
		'settings.dropdownBorder': ui.outline,
		'settings.textInputBackground': ui.view,
		'settings.textInputBorder': ui.outline,
		'settings.numberInputBackground': ui.view,
		'settings.numberInputBorder': ui.outline,
		'settings.checkboxBackground': ui.view,
		'settings.checkboxBorder': ui.outline,
		'welcomePage.background': ed.bg,
		'welcomePage.tileBackground': ui.sidebar,
		'welcomePage.tileHoverBackground': ui.window,
		'welcomePage.tileBorder': ui.rule,
		'welcomePage.progress.foreground': ui.accent,
		'walkThrough.embeddedEditorBackground': ui.sidebar,
		'walkthrough.stepTitle.foreground': ui.fg,
		'banner.background': ui.selection,
		'banner.foreground': ui.onselection,
		'banner.iconForeground': ui.onselection,
		'chat.requestBackground': ui.sidebar,
		'chat.requestBorder': ui.rule,
		'chat.slashCommandBackground': ui.selection,
		'chat.slashCommandForeground': ui.onselection,
		'inlineChat.background': ui.popover,
		'inlineChat.border': ui.outline,
		'charts.foreground': ui.fg,
		'charts.lines': ui.dim,
		'charts.red': ed.red,
		'charts.green': ed.green,
		'charts.yellow': ed.yellow,
		'charts.blue': ed.blue,
		'charts.purple': ed.magenta,
		'charts.orange': ed.yellow,
		'symbolIcon.classForeground': ed.blue,
		'symbolIcon.interfaceForeground': ed.blue,
		'symbolIcon.structForeground': ed.blue,
		'symbolIcon.enumeratorForeground': ed.blue,
		'symbolIcon.typeParameterForeground': ed.blue,
		'symbolIcon.functionForeground': ed.accent,
		'symbolIcon.methodForeground': ed.accent,
		'symbolIcon.constructorForeground': ed.accent,
		'symbolIcon.eventForeground': ed.accent,
		'symbolIcon.variableForeground': ed.fg2,
		'symbolIcon.fieldForeground': ed.fg2,
		'symbolIcon.propertyForeground': ed.fg2,
		'symbolIcon.constantForeground': ed.yellow,
		'symbolIcon.enumeratorMemberForeground': ed.yellow,
		'symbolIcon.numberForeground': ed.yellow,
		'symbolIcon.booleanForeground': ed.yellow,
		'symbolIcon.stringForeground': ed.green,
		'symbolIcon.keywordForeground': ed.magenta,
		'symbolIcon.moduleForeground': ed.blue,
		'symbolIcon.namespaceForeground': ed.blue,
		'symbolIcon.packageForeground': ed.blue,
		'symbolIcon.snippetForeground': ed.cyan,
		'symbolIcon.textForeground': ed.fg2,
		'symbolIcon.fileForeground': ed.fg2,
		'symbolIcon.folderForeground': ed.fg2,
		'symbolIcon.colorForeground': ed.red,
		'symbolIcon.referenceForeground': ed.cyan,
		'symbolIcon.operatorForeground': ed.fg2,
		'symbolIcon.unitForeground': ed.yellow,
		'symbolIcon.keyForeground': ed.blue,
		'symbolIcon.nullForeground': ed.yellow,
		'symbolIcon.objectForeground': ed.blue,
		'symbolIcon.arrayForeground': ed.blue
	};
}

function theme(mode) {
	const p = palette(mode);
	driftCheck(mode, p.ed);
	const colors = workbench(p);
	const bad = Object.entries(colors).filter(([, v]) => typeof v !== 'string' || !HEX.test(v));
	if (bad.length) {
		console.error(`${mode}: non-hex color values:`, bad);
		process.exit(1);
	}
	const style = (fs) => (fs === undefined ? {} : { fontStyle: fs });
	const tokenColors = TM.map(([scope, role, fs]) => ({
		scope,
		settings: { ...(role ? { foreground: p.ed[role] } : {}), ...style(fs) }
	}));
	const semanticTokenColors = Object.fromEntries(
		SEM.map(([sel, role, st]) => [sel, role && !st ? p.ed[role] : { ...(role ? { foreground: p.ed[role] } : {}), ...st }])
	);
	return {
		p,
		json: {
			$schema: 'vscode://schemas/color-theme',
			name: `${NAME} ${Cap(mode)}`,
			type: mode,
			semanticHighlighting: true,
			colors,
			tokenColors,
			semanticTokenColors
		}
	};
}

// ---------- contrast tables ----------
const fails = [];
const SYNTAX = ['fg', 'fg2', 'muted', 'accent', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan'];
function syntaxTable(themes) {
	console.log(`Syntax contrast (${accent}) vs editor background | current line   light | dark   (min 4.5)`);
	for (const role of SYNTAX) {
		const cells = MODES.map((m) => {
			const { ed } = themes[m].p;
			const bg = ratio(ed[role], ed.bg);
			const line = ratio(ed[role], ed.line_bg);
			if (bg < 4.5) fails.push(`${m} syntax ${role} on editor ${bg}`);
			if (line < 4.5) fails.push(`${m} syntax ${role} on current line ${line}`);
			return `${ed[role]} ${bg.toFixed(2).padStart(5)} | ${line.toFixed(2).padStart(5)}`;
		});
		console.log(`  ${role.padEnd(8)} ${cells.join('    ')}`);
	}
}

// [label, fg key, bg key, min]
const UI_PAIRS = [
	['editor fg/bg', 'editor.foreground', 'editor.background', 4.5],
	['editor fg/selection', 'editor.foreground', 'editor.selectionBackground', 4.5],
	['editor fg/find match', 'editor.findMatchForeground', 'editor.findMatchBackground', 4.5],
	['line number', 'editorLineNumber.foreground', 'editor.background', 4.5],
	['cursor', 'editorCursor.foreground', 'editor.background', 3],
	['sidebar fg/bg', 'sideBar.foreground', 'sideBar.background', 4.5],
	['sidebar description', 'descriptionForeground', 'sideBar.background', 4.5],
	['inline code', 'textPreformat.foreground', 'textPreformat.background', 4.5],
	['code block text', 'foreground', 'textCodeBlock.background', 4.5],
	['list highlight', 'list.highlightForeground', 'sideBar.background', 4.5],
	['list selection', 'list.activeSelectionForeground', 'list.activeSelectionBackground', 4.5],
	['list inactive sel', 'list.inactiveSelectionForeground', 'list.inactiveSelectionBackground', 4.5],
	['list hover', 'list.hoverForeground', 'list.hoverBackground', 4.5, 'sideBar.background'],
	['activity inactive', 'activityBar.inactiveForeground', 'activityBar.background', 4.5],
	['statusBar fg/bg', 'statusBar.foreground', 'statusBar.background', 4.5],
	['statusBar debugging', 'statusBar.debuggingForeground', 'statusBar.debuggingBackground', 4.5],
	['statusBar remote', 'statusBarItem.remoteForeground', 'statusBarItem.remoteBackground', 4.5],
	['statusBar error', 'statusBarItem.errorForeground', 'statusBarItem.errorBackground', 4.5],
	['statusBar warning', 'statusBarItem.warningForeground', 'statusBarItem.warningBackground', 4.5],
	['tab active', 'tab.activeForeground', 'tab.activeBackground', 4.5],
	['tab inactive', 'tab.inactiveForeground', 'tab.inactiveBackground', 4.5],
	['titleBar', 'titleBar.activeForeground', 'titleBar.activeBackground', 4.5],
	['button', 'button.foreground', 'button.background', 4.5],
	['button hover', 'button.foreground', 'button.hoverBackground', 4.5],
	['button secondary', 'button.secondaryForeground', 'button.secondaryBackground', 4.5],
	['badge', 'badge.foreground', 'badge.background', 4.5],
	['input', 'input.foreground', 'input.background', 4.5],
	['input placeholder', 'input.placeholderForeground', 'input.background', 4.5],
	['input border', 'input.border', 'input.background', 3],
	['focus border', 'focusBorder', 'sideBar.background', 3],
	['menu selection', 'menu.selectionForeground', 'menu.selectionBackground', 4.5],
	['quick input focus', 'quickInputList.focusForeground', 'quickInputList.focusBackground', 4.5],
	['suggest selected', 'editorSuggestWidget.selectedForeground', 'editorSuggestWidget.selectedBackground', 4.5],
	['suggest highlight', 'editorSuggestWidget.highlightForeground', 'editorSuggestWidget.background', 4.5],
	['panel title', 'panelTitle.activeForeground', 'panel.background', 4.5],
	['panel inactive', 'panelTitle.inactiveForeground', 'panel.background', 4.5],
	['terminal fg/bg', 'terminal.foreground', 'terminal.background', 4.5],
	['terminal selection', 'terminal.selectionForeground', 'terminal.selectionBackground', 4.5],
	['breadcrumb', 'breadcrumb.foreground', 'breadcrumb.background', 4.5],
	['notification', 'notifications.foreground', 'notifications.background', 4.5],
	['link', 'textLink.foreground', 'editor.background', 4.5],
	['peek result sel', 'peekViewResult.selectionForeground', 'peekViewResult.selectionBackground', 4.5],
	['input error', 'inputValidation.errorForeground', 'inputValidation.errorBackground', 4.5],
	['banner', 'banner.foreground', 'banner.background', 4.5],
	['git modified', 'gitDecoration.modifiedResourceForeground', 'sideBar.background', 4.5],
	['git added', 'gitDecoration.addedResourceForeground', 'sideBar.background', 4.5],
	['git deleted', 'gitDecoration.deletedResourceForeground', 'sideBar.background', 4.5]
];
function uiTable(themes) {
	console.log(`UI contrast (${accent})                     light | dark`);
	for (const [label, fk, bk, min, under] of UI_PAIRS) {
		const cells = MODES.map((m) => {
			const c = themes[m].json.colors;
			let bg = c[bk];
			if (bg.length === 9) bg = flat(bg, c[under]);
			const r = ratio(c[fk], bg);
			if (r < min) fails.push(`${m} ${label} ${r} < ${min}`);
			return r.toFixed(2).padStart(5);
		});
		console.log(`  ${label.padEnd(22)} ${cells.join(' | ')}${min < 4.5 ? '   (non-text, min 3)' : ''}`);
	}
}

// ---------- write the extension + vsix ----------
const STAGE = join(OUT, 'vsix');
const EXT = join(STAGE, 'extension');
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(EXT, 'themes'), { recursive: true });
const writeJson = (p, o) => writeFileSync(p, JSON.stringify(o, null, '\t') + '\n');

const themes = {};
for (const mode of MODES) {
	themes[mode] = theme(mode);
	writeJson(join(EXT, 'themes', `${NAME_LC}-${mode}-color-theme.json`), themes[mode].json);
}
syntaxTable(themes);
uiTable(themes);

const description = `Warm paper light and dark themes with ink text and pastel accents (${accent} accent).`;
const pkg = {
	name: `${NAME_LC}-theme`,
	displayName: NAME,
	description,
	version: VERSION,
	publisher: NAME_LC,
	license: 'GPL-3.0-or-later',
	engines: { vscode: ENGINE },
	categories: ['Themes'],
	keywords: ['theme', 'color-theme', 'light', 'dark', 'paper', NAME_LC],
	contributes: {
		themes: MODES.map((m) => ({
			label: `${NAME} ${Cap(m)}`,
			uiTheme: m === 'light' ? 'vs' : 'vs-dark',
			path: `./themes/${NAME_LC}-${m}-color-theme.json`
		}))
	}
};
writeJson(join(EXT, 'package.json'), pkg);
copyFileSync(join(ROOT, 'LICENSE'), join(EXT, 'LICENSE'));
writeFileSync(
	join(EXT, 'README.md'),
	readFileSync(join(ROOT, 'apps/vscode/README.md'), 'utf8')
		.replaceAll('@NAME_LC@', NAME_LC)
		.replaceAll('@NAME@', NAME)
		.replaceAll('@ACCENT@', accent)
		.replaceAll('@VERSION@', VERSION)
);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
writeFileSync(
	join(STAGE, '[Content_Types].xml'),
	`<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension=".json" ContentType="application/json"/>
  <Default Extension=".md" ContentType="text/markdown"/>
  <Default Extension=".vsixmanifest" ContentType="text/xml"/>
  <Default Extension=".xml" ContentType="text/xml"/>
  <Override PartName="/extension/LICENSE" ContentType="text/plain"/>
</Types>
`
);
writeFileSync(
	join(STAGE, 'extension.vsixmanifest'),
	`<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="${esc(pkg.name)}" Version="${VERSION}" Publisher="${esc(pkg.publisher)}"/>
    <DisplayName>${esc(NAME)}</DisplayName>
    <Description xml:space="preserve">${esc(description)}</Description>
    <Tags>${esc(pkg.keywords.join(','))}</Tags>
    <Categories>Themes</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="${esc(ENGINE)}"/>
      <Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value=""/>
      <Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value=""/>
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="ui,workspace"/>
      <Property Id="Microsoft.VisualStudio.Code.LocalizedLanguages" Value=""/>
      <Property Id="Microsoft.VisualStudio.Services.GitHubFlavoredMarkdown" Value="true"/>
      <Property Id="Microsoft.VisualStudio.Services.Content.Pricing" Value="Free"/>
    </Properties>
    <License>extension/LICENSE</License>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code"/>
  </Installation>
  <Dependencies/>
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE" Addressable="true"/>
  </Assets>
</PackageManifest>
`
);

// Zip it (deterministic order + timestamps), then read it back and validate every entry.
const PACK = `
import json, os, sys, zipfile, xml.etree.ElementTree as ET
src, out = sys.argv[1], sys.argv[2]
first = ['[Content_Types].xml', 'extension.vsixmanifest']
files = []
for root, dirs, names in os.walk(src):
    dirs.sort()
    for n in sorted(names):
        files.append(os.path.relpath(os.path.join(root, n), src).replace(os.sep, '/'))
files = first + [f for f in files if f not in first]
tmp = out + '.tmp'
with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as z:
    for rel in files:
        zi = zipfile.ZipInfo(rel, (1980, 1, 1, 0, 0, 0))
        zi.compress_type = zipfile.ZIP_DEFLATED
        zi.external_attr = 0o644 << 16
        with open(os.path.join(src, rel), 'rb') as f:
            z.writestr(zi, f.read())
os.replace(tmp, out)
with zipfile.ZipFile(out) as z:
    assert z.testzip() is None, 'corrupt entry'
    for n in z.namelist():
        data = z.read(n)
        if n.endswith('.json'):
            json.loads(data)
        elif n.endswith('.xml') or n.endswith('.vsixmanifest'):
            ET.fromstring(data)
    m = ET.fromstring(z.read('extension.vsixmanifest'))
    ns = {'v': 'http://schemas.microsoft.com/developer/vsx-schema/2011'}
    ident = m.find('v:Metadata/v:Identity', ns).attrib
    pkg = json.loads(z.read('extension/package.json'))
    assert ident['Id'] == pkg['name'] and ident['Publisher'] == pkg['publisher'] and ident['Version'] == pkg['version'], 'identity mismatch'
    for t in pkg['contributes']['themes']:
        assert 'extension/' + t['path'][2:] in z.namelist(), 'missing ' + t['path']
    print('vsix ok: %d entries, %s.%s %s' % (len(z.namelist()), ident['Publisher'], ident['Id'], ident['Version']))
`;
const vsix = join(OUT, `${pkg.name}-${VERSION}.vsix`);
execFileSync('python3', ['-I', '-c', PACK, STAGE, vsix], { stdio: 'inherit' });
console.log(`wrote ${vsix.replace(ROOT + '/', '')} (${Object.keys(themes.light.json.colors).length} workbench colors, ${TM.length} token rules)`);

if (fails.length) {
	console.error('Contrast failures:\n  ' + fails.join('\n  '));
	process.exit(1);
}
