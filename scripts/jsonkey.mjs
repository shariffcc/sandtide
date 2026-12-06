#!/usr/bin/env node
// Edit TOP-LEVEL keys of a JSONC file (VS Code settings.json) as text, so comments,
// order and formatting stay exactly as they are. Used by install.sh / uninstall.sh.
//
//   node scripts/jsonkey.mjs get     <file> <key>          print the raw value, __absent__, __empty__ or __nofile__
//   node scripts/jsonkey.mjs set     <file> <key> <json>   replace the value, or insert the key after "{"
//   node scripts/jsonkey.mjs restore <file> <key> <old>    put <old> back; __absent__ removes the key,
//                                                          __empty__ also turns an emptied object back into {},
//                                                          __nofile__ also deletes the file if it is empty
//
// Removing a key we inserted is the exact byte-inverse of inserting it. The file is only
// written when both the input and the result parse as JSONC (comments + trailing commas).

import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';

const ABSENT = '__absent__';
const NOFILE = '__nofile__';
const EMPTY = '__empty__'; // key absent and the file was exactly "{}" (no members, nothing between the braces)
const die = (msg, code = 2) => {
	console.error(`jsonkey: ${msg}`);
	process.exit(code);
};

// Tokens: punctuation, strings and literals; whitespace and comments are skipped.
function lex(src) {
	const toks = [];
	const n = src.length;
	let i = 0;
	while (i < n) {
		const c = src[i];
		if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '﻿') i++;
		else if (c === '/' && src[i + 1] === '/') while (i < n && src[i] !== '\n') i++;
		else if (c === '/' && src[i + 1] === '*') {
			const e = src.indexOf('*/', i + 2);
			if (e < 0) throw new Error('unterminated /* comment');
			i = e + 2;
		} else if ('{}[]:,'.includes(c)) toks.push({ t: c, s: i, e: ++i });
		else if (c === '"') {
			let j = i + 1;
			while (j < n && src[j] !== '"') {
				if (src[j] === '\n') throw new Error('newline in string');
				j += src[j] === '\\' ? 2 : 1;
			}
			if (j >= n) throw new Error('unterminated string');
			toks.push({ t: 'str', s: i, e: j + 1 });
			i = j + 1;
		} else {
			let j = i;
			while (j < n && /[A-Za-z0-9.+\-]/.test(src[j])) j++;
			if (j === i) throw new Error(`unexpected character ${JSON.stringify(c)} at ${i}`);
			toks.push({ t: 'lit', s: i, e: j });
			i = j;
		}
	}
	return toks;
}

// Strict JSON from the tokens (comments and trailing commas dropped), then JSON.parse.
function parseJsonc(src) {
	const toks = lex(src);
	const out = [];
	toks.forEach((tk, k) => {
		if (tk.t === ',' && toks[k + 1] && (toks[k + 1].t === '}' || toks[k + 1].t === ']')) return;
		out.push(src.slice(tk.s, tk.e));
	});
	return JSON.parse(out.join(' ') || 'null');
}

// The top-level object: its braces and members with their key/value/comma positions.
function top(src) {
	const toks = lex(src);
	if (!toks.length || toks[0].t !== '{') throw new Error('top level is not an object');
	const members = [];
	let k = 1;
	while (toks[k] && toks[k].t !== '}') {
		const key = toks[k];
		if (key.t !== 'str' || !toks[k + 1] || toks[k + 1].t !== ':') throw new Error(`bad member at ${key.s}`);
		const vs = k + 2;
		let ve = vs;
		if (!toks[vs]) throw new Error('missing value');
		if (toks[vs].t === '{' || toks[vs].t === '[') {
			let depth = 0;
			for (ve = vs; ve < toks.length; ve++) {
				if (toks[ve].t === '{' || toks[ve].t === '[') depth++;
				else if (toks[ve].t === '}' || toks[ve].t === ']') depth--;
				if (depth === 0) break;
			}
			if (ve >= toks.length) throw new Error('unbalanced brackets');
		}
		k = ve + 1;
		let comma = null;
		if (toks[k] && toks[k].t === ',') comma = toks[k++];
		members.push({
			name: JSON.parse(src.slice(key.s, key.e)),
			keyStart: key.s,
			valStart: toks[vs].s,
			valEnd: toks[ve].e,
			comma
		});
	}
	if (!toks[k]) throw new Error('missing closing }');
	if (k !== toks.length - 1) throw new Error('text after the top-level object');
	return { open: toks[0], close: toks[k], members };
}

const find = (t, key) => t.members.filter((m) => m.name === key).pop(); // last one wins in VS Code
const lineStart = (src, i) => src.lastIndexOf('\n', i - 1) + 1;

function insert(src, t, key, value) {
	const nl = src.includes('\r\n') ? '\r\n' : '\n';
	let indent = '    ';
	const first = t.members[0];
	if (first) {
		const lead = src.slice(lineStart(src, first.keyStart), first.keyStart);
		if (/^[ \t]+$/.test(lead)) indent = lead;
	}
	const body = src.slice(t.open.e, t.close.s);
	const member = `${nl}${indent}${JSON.stringify(key)}: ${value}`;
	if (!t.members.length && body === '') return src.slice(0, t.open.e) + member + nl + src.slice(t.close.s);
	// Insert at the end of the "{" line when the rest of it is blank or a // comment, so a
	// comment there stays on the "{" line; otherwise directly after "{".
	let at = t.open.e;
	const eol = src.indexOf('\n', at);
	if (eol >= 0 && eol < t.close.s && /^[ \t]*(\/\/.*)?\r?$/.test(src.slice(at, eol))) at = src[eol - 1] === '\r' ? eol - 1 : eol;
	return src.slice(0, at) + member + (t.members.length ? ',' : '') + src.slice(at);
}

function remove(src, t, m) {
	let s = m.keyStart;
	while (s > 0 && (src[s - 1] === ' ' || src[s - 1] === '\t')) s--;
	if (src[s - 1] === '\n') s -= src[s - 2] === '\r' ? 2 : 1;
	let e = m.valEnd;
	let out;
	if (m.comma) {
		e = m.comma.e;
		out = src.slice(0, s) + src.slice(e);
	} else {
		out = src.slice(0, s) + src.slice(e);
		const idx = t.members.indexOf(m);
		const prev = t.members[idx - 1];
		// last member without a comma: drop the previous member's comma instead
		if (prev && prev.comma) out = out.slice(0, prev.comma.s) + out.slice(prev.comma.e);
	}
	return out;
}

function replaceValue(src, m, value) {
	return src.slice(0, m.valStart) + value + src.slice(m.valEnd);
}

function oneLine(raw) {
	return raw.includes('\n') ? JSON.stringify(parseJsonc(raw)) : raw;
}

function save(file, before, after) {
	if (after === before) return;
	try {
		parseJsonc(after);
	} catch (e) {
		die(`refusing to write ${file}: result would not parse (${e.message})`);
	}
	writeFileSync(file, after); // in place: keeps owner, mode and symlinks
}

function load(file) {
	const src = readFileSync(file, 'utf8');
	try {
		parseJsonc(src);
		return { src, t: top(src) };
	} catch (e) {
		die(`${file} is not valid JSONC (${e.message}); left untouched`);
	}
}

const [cmd, file, key, value] = process.argv.slice(2);
if (!cmd || !file || !key) die('usage: jsonkey.mjs get|set|restore <file> <key> [value]');

if (cmd === 'get') {
	if (!existsSync(file)) console.log(NOFILE);
	else {
		const { src, t } = load(file);
		const m = find(t, key);
		const empty = !t.members.length && t.close.s === t.open.e;
		console.log(m ? oneLine(src.slice(m.valStart, m.valEnd)) : empty ? EMPTY : ABSENT);
	}
} else if (cmd === 'set') {
	if (value === undefined) die('set needs a JSON value');
	try {
		JSON.parse(value);
	} catch {
		die(`not a JSON value: ${value}`);
	}
	if (!existsSync(file)) writeFileSync(file, '{}\n');
	const { src, t } = load(file);
	const m = find(t, key);
	save(file, src, m ? replaceValue(src, m, value) : insert(src, t, key, value));
} else if (cmd === 'restore') {
	if (value === undefined) die('restore needs the old value');
	if (!existsSync(file)) process.exit(0);
	const { src, t } = load(file);
	const m = find(t, key);
	if (value === ABSENT || value === NOFILE || value === EMPTY) {
		let out = m ? remove(src, t, m) : src;
		if (value === EMPTY) {
			const r = top(out);
			if (!r.members.length && /^\s*$/.test(out.slice(r.open.e, r.close.s))) out = out.slice(0, r.open.e) + out.slice(r.close.s);
		}
		save(file, src, out);
		// we created the file: delete it if nothing but an empty object is left
		if (value === NOFILE && /^﻿?\s*\{\s*\}\s*$/.test(out)) unlinkSync(file);
	} else {
		try {
			parseJsonc(value);
		} catch {
			die(`old value for ${key} is not JSON: ${value}`);
		}
		save(file, src, m ? replaceValue(src, m, value) : insert(src, t, key, value));
	}
} else die(`unknown command: ${cmd}`);
