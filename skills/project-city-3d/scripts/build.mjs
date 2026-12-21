#!/usr/bin/env node
// Builds a 3D city page.   node build.mjs <city-dir> [--check]
// Reads <city-dir>/city-data.js, validates it, places every zone and building, writes <city-dir>/city.html.
// The page is one self-contained file (three.js, styles and data inside), so it can be sent and opened on its own.
// --check = validate only. Exit 1 on errors; warnings do not stop the build.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ASSETS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const args = process.argv.slice(2), dir = args.find(a => !a.startsWith('--')), check = args.includes('--check');
if (!dir) { console.error('usage: node build.mjs <city-dir> [--check]'); process.exit(2); }
const read = f => fs.readFileSync(path.join(ASSETS, f), 'utf8');
const src = fs.readFileSync(path.join(dir, 'city-data.js'), 'utf8');
const D = new Function(src + `
;const g=(f,d)=>{try{return f();}catch(e){if(e instanceof ReferenceError)return d;throw e;}};
return {META:g(()=>META,{}),ZONES:g(()=>ZONES,[]),PLOTS:g(()=>PLOTS,[]),NODES:g(()=>NODES,[]),FLOWS:g(()=>FLOWS,[]),INCIDENTS:g(()=>INCIDENTS,[]),ICONS:g(()=>ICONS,{}),ENVS:g(()=>ENVS,[]),BOARD:g(()=>BOARD,[])};`)();
const {META, ZONES, PLOTS, NODES, FLOWS, INCIDENTS, ENVS, BOARD} = D;
const ICON = {...JSON.parse(read('icons.json')), ...D.ICONS};
const engine = read('engine.js');
const builders = engine.slice(engine.indexOf('\nconst B={'), engine.indexOf('\nfunction sign('));
const KINDS = new Set([...builders.matchAll(/^ (\w+)\(n?\)\{/gm)].map(m => m[1]));

// ---------- validation ----------
const err = [], warn = [];
function index(name, list) {
  const m = new Map();
  list.forEach((x, i) => { if (!x.id) err.push(`${name}[${i}] has no id`); else if (m.has(x.id)) err.push(`${name}: duplicate id "${x.id}"`); m.set(x.id, x); });
  return m;
}
const zones = index('ZONES', ZONES), plots = index('PLOTS', PLOTS), nodes = index('NODES', NODES);
index('FLOWS', FLOWS); index('INCIDENTS', INCIDENTS);
const envs = index('ENVS', ENVS); index('BOARD', BOARD);
const arr = v => v === undefined ? undefined : [].concat(v);
const STATES = ['open', 'wip', 'blocked', 'done'];
const envList = (who, v) => (arr(v) || []).forEach(e => { if (!envs.has(e)) err.push(`${who}: "${e}" is not in ENVS`); });
// a support resource (`of`) or a variant (`as`) stands in the zone of the building it belongs to
for (const n of NODES) {
  n.env = arr(n.env); n.seen = arr(n.seen);
  const host = nodes.get(n.of || n.as);
  if (n.of && n.as) err.push(`node ${n.id}: use "of" or "as", not both`);
  if ((n.of || n.as) && !host) err.push(`node ${n.id}: ${n.of ? 'of' : 'as'} "${n.of || n.as}" is not a node`);
  if (!host) continue;
  if (host === n) { err.push(`node ${n.id}: points at itself`); continue; }
  if (n.of && host.of) err.push(`node ${n.id}: of "${n.of}" is itself a support resource; point at the building`);
  if (n.as && host.as) err.push(`node ${n.id}: as "${n.as}" is itself a variant; point at the base node`);
  if (n.as && !n.env) err.push(`node ${n.id}: a variant ("as") needs env`);
  if (n.as && !!n.of !== !!host.of) err.push(`node ${n.id}: a variant of a support resource must be one too`);
  if (n.z && n.z !== host.z) warn.push(`node ${n.id}: z "${n.z}" ignored, it stands with "${host.id}" in "${host.z}"`);
  n.z = host.z; delete n.plot;
}
for (const n of NODES) { const host = n.of && nodes.get(n.of); if (host && !n.env && host.env) n.env = host.env; } // a support resource lives where its building lives
for (const e of ENVS) if (!e.n) e.n = e.id;
for (const z of ZONES) { z.seen = arr(z.seen); envList(`zone ${z.id} seen`, z.seen); }
for (const b of BOARD) {
  if (!b.n) err.push(`board ${b.id}: no name n`);
  for (const r of b.nodes || []) if (!nodes.has(r)) err.push(`board ${b.id}: "${r}" is not a node`);
  for (const [e, v] of Object.entries(b.env || {})) {
    if (!envs.has(e)) err.push(`board ${b.id}: "${e}" is not in ENVS`);
    if (!Array.isArray(v) || !STATES.includes(v[0])) err.push(`board ${b.id}.${e}: needs ['${STATES.join("'|'")}','text']`);
  }
}
if ((BOARD.length || NODES.some(n => n.env || n.seen || n.as)) && !ENVS.length) err.push('env, seen, as and BOARD need ENVS');
if (!ZONES.length) err.push('ZONES is empty');
if (!NODES.length) err.push('NODES is empty');
const LAYERS = [undefined, 'target', 'idea'];
for (const z of ZONES) {
  if (!z.t) err.push(`zone ${z.id}: no title t`);
  if (z.in && !zones.has(z.in)) err.push(`zone ${z.id}: in "${z.in}" is not a zone`);
  for (let p = z, n = 0; p && p.in; p = zones.get(p.in)) if (++n > ZONES.length) { err.push(`zone ${z.id}: "in" goes in a circle`); break; }
  if (!NODES.some(n => n.z === z.id) && !ZONES.some(c => c.in === z.id)) warn.push(`zone ${z.id} is empty`);
}
for (const p of PLOTS) if (!zones.has(p.z)) err.push(`plot ${p.id}: z "${p.z}" is not a zone`);
for (const n of NODES) {
  if (!n.n) err.push(`node ${n.id}: no plain name n`);
  if (!zones.has(n.z)) err.push(`node ${n.id}: z "${n.z}" is not a zone`);
  if (!KINDS.has(n.k)) err.push(`node ${n.id}: unknown kind k "${n.k}" (${[...KINDS].join(', ')})`);
  if (!ICON[n.ic]) err.push(`node ${n.id}: unknown icon ic "${n.ic}" (${Object.keys(ICON).join(', ')})`);
  if (n.plot && (!plots.has(n.plot) || plots.get(n.plot).z !== n.z)) err.push(`node ${n.id}: plot "${n.plot}" is not in zone "${n.z}"`);
  if (!LAYERS.includes(n.layer)) err.push(`node ${n.id}: layer must be 'target', 'idea' or left out`);
  envList(`node ${n.id} env`, n.env); envList(`node ${n.id} seen`, n.seen);
  if (!n.src) warn.push(`node ${n.id} has no src: where was it found?`);
  if (!n.what) warn.push(`node ${n.id} has no what`);
}
for (const f of [...FLOWS, ...INCIDENTS]) {
  if (!f.steps?.length) { err.push(`${f.id}: no steps`); continue; }
  if (!LAYERS.includes(f.layer)) err.push(`${f.id}: layer must be 'target', 'idea' or left out`);
  f.steps.forEach((s, i) => {
    if (!s.t) err.push(`${f.id} step ${i + 1}: no text t`);
    if (s.env && !envs.has(s.env)) err.push(`${f.id} step ${i + 1}: env "${s.env}" is not in ENVS`);
    if (!s.p && !s.nodes?.length) err.push(`${f.id} step ${i + 1}: needs p (path) or nodes`);
    if (s.p && s.p.length < 2) err.push(`${f.id} step ${i + 1}: a path needs two points`);
    for (const r of [...(s.p || []).filter(x => typeof x === 'string'), ...(s.nodes || [])]) {
      if (!nodes.has(r)) err.push(`${f.id} step ${i + 1}: "${r}" is not a node`);
      else if (f.layer !== nodes.get(r).layer && nodes.get(r).layer === 'idea') warn.push(`${f.id} step ${i + 1}: "${r}" is only a proposal, hidden on this flow's layer`);
    }
  });
}
// a gateway, tunnel or firewall must have something before it and after it on some flow
const through = new Set();
for (const f of FLOWS) { const ids = (f.steps || []).flatMap(s => s.p || []).filter((x, i, a) => typeof x === 'string' && x !== a[i - 1]); ids.slice(1, -1).forEach(x => through.add(x)); }
for (const n of NODES) if (['gate', 'tunnel', 'wall'].includes(n.k) && !through.has(n.id)) warn.push(`connector ${n.id}: no flow shows what comes in through it and where it goes`);
// many small things in one zone with nothing to belong to: a heap, not a district
for (const z of ZONES) { const top = NODES.filter(n => n.z === z.id && !n.of && !n.as); if (top.length > 14) warn.push(`zone ${z.id} has ${top.length} buildings of equal weight: split it by purpose, or attach accounts, keys, secrets and subscriptions to their building with "of"`); }
if (/-----BEGIN [A-Z ]*PRIVATE KEY|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_[A-Za-z0-9]{30,}|\beyJ[\w-]{10,}\.eyJ/.test(src)) err.push('city-data.js looks like it holds a secret value; keep names only');
warn.forEach(w => console.log('WARN  ' + w)); err.forEach(e => console.error('ERROR ' + e));
if (err.length) process.exit(1);
if (check) { console.log(`ok: ${ZONES.length} zones, ${NODES.length} nodes, ${FLOWS.length} flows, ${INCIDENTS.length} incidents`); process.exit(0); }

// ---------- layout: blocks packed on shelves, recursively (zone > inner zone or plot > building) ----------
const GAP = 3, HEAD = 6; // HEAD = strip at the front edge for the name on the ground
function pack(blocks, gap, ratio = 2.4) {
  const area = blocks.reduce((s, b) => s + (b.w + gap) * (b.d + gap), 0);
  const max = Math.max(Math.sqrt(area * ratio), ...blocks.map(b => b.w));
  const rows = []; let row = null;
  for (const b of blocks) { if (!row || row.w + gap + b.w > max + .01) rows.push(row = {w: -gap, d: 0, b: []}); row.w += gap + b.w; row.d = Math.max(row.d, b.d); row.b.push(b); }
  const W = Math.max(...rows.map(r => r.w)), H = rows.reduce((s, r) => s + r.d + gap, -gap);
  let z = -H / 2;
  for (const r of rows) { let x = -r.w / 2; for (const b of r.b) { b.x = x + b.w / 2; b.z = z + r.d / 2; x += b.w + gap; } z += r.d + gap; }
  return {w: W, d: H};
}
const WIDE = {hq: 20, wall: 9, construction: 13, factory: 18};
const KID = 4.6; // spacing of support resources, in rows in front of their building
const kidsOf = id => NODES.filter(k => k.of === id && !k.as);
function nodeBlocks(all, small) {
  return all.filter(n => !n.of && !n.as).map(n => {
    const f = n.big ? 1.35 : 1;
    n.sw = n.sw || (n.big ? 20 : small ? 11 : 17); n.s = n.s || '';
    const w = Math.max(small ? 12.5 : 18.5, WIDE[n.k] || 0) * f, d0 = (n.k === 'wall' ? (n.len || 14) + 2 : small ? 12 : 14) * f;
    const same = [n, ...NODES.filter(v => v.as === n.id)]; // the building and its variants on other environments share the place
    const per = Math.max(2, Math.floor(w / KID)), rows = Math.ceil(Math.max(...same.map(g => kidsOf(g.id).length)) / per), extra = rows * KID;
    return {w, d: d0 + extra, place: (x, z) => {
      n.x = x + (n.dx || 0); n.zz = z - extra / 2 + (n.dz || 0);
      for (const g of same) { g.x = n.x; g.zz = n.zz; g.sw = g.sw || n.sw; g.s = g.s || '';
        const kids = kidsOf(g.id);
        kids.forEach((k, i) => { const r = Math.floor(i / per), inRow = Math.min(per, kids.length - r * per);
          k.x = n.x + (i % per - (inRow - 1) / 2) * KID; k.zz = n.zz + d0 / 2 + r * KID - .4; k.sw = k.sw || 8; k.s = k.s || ''; }); }
    }};
  });
}
const PALETTE = [0xa9cdfb, 0xe8c98a, 0x8fdcba, 0xc6b0f2, 0xf2a3ad, 0x9fdcf2, 0xd7e3c8, 0xf0a878];
const COLORS = [0x0f9d77, 0x3b6fd6, 0xd9731f, 0x7a4fd6, 0xc2378a, 0x0891b2];
const plain = PLOTS.map(p => ({p, box: null}));
function zoneBlock(z, i) {
  const mine = NODES.filter(n => n.z === z.id), small = mine.filter(n => !n.of && !n.as).length > 8, blocks = [];
  z.bn = z.bn || z.t; z.s = z.s || ''; z.c = z.c ?? PALETTE[i % PALETTE.length]; if (z.in) z.pad = 1;
  const loose = nodeBlocks(mine.filter(n => !n.plot), small);
  for (const e of plain.filter(e => e.p.z === z.id)) {
    const list = mine.filter(n => n.plot === e.p.id); if (!list.length) continue;
    const inner = nodeBlocks(list, small), size = pack(inner, 1), w = size.w + 2, d = size.d + 4;
    blocks.push({w, d, place: (x, zz) => { e.box = {...e.p, s: e.p.s || '', c: e.p.c ?? 0xfff6d6, x0: x - w / 2, x1: x + w / 2, z0: zz - d / 2, z1: zz + d / 2, y: z.pad ? .56 : .07}; inner.forEach(b => b.place(x + b.x, zz + b.z - 1.5)); }});
  }
  ZONES.forEach((c, j) => { if (c.in === z.id) blocks.push(zoneBlock(c, j)); });
  if (loose.length) { const size = pack(loose, 1); blocks.push({...size, place: (x, zz) => loose.forEach(b => b.place(x + b.x, zz + b.z))}); }
  if (!blocks.length) blocks.push({w: 16, d: 8, place() {}});
  const size = pack(blocks, GAP); z.w = Math.max(24, size.w + 5); z.d = size.d + 5 + HEAD;
  return {w: z.w, d: z.d, place: (x, zz) => { z.x = x; z.z = zz; blocks.forEach(b => b.place(x + b.x, zz + b.z - HEAD / 2)); }};
}
const top = ZONES.map((z, i) => ({z, i})).filter(e => !e.z.in).map(e => ({zone: e.z, ...zoneBlock(e.z, e.i)}));
const land = top.filter(b => !b.zone.sky), sky = top.filter(b => b.zone.sky);
const size = land.length ? pack(land, 9, 2.6) : {w: 0, d: 0};
if (sky.length) { // floating islands: one row behind the land
  const W = sky.reduce((s, b) => s + b.w + 9, -9), D = Math.max(...sky.map(b => b.d)); let x = -W / 2;
  for (const b of sky) { b.zone.y = b.zone.y ?? 20; b.x = x + b.w / 2; b.z = -size.d / 2 - 10 - D / 2; x += b.w + 9; }
}
for (const b of top) b.place(b.zone.x ?? b.x, b.zone.z ?? b.z); // x / z set by hand on a zone win
for (const n of NODES) if (n.as && n.of) { const b = nodes.get(n.as); n.x = b.x; n.zz = b.zz; n.sw = n.sw || b.sw; n.s = n.s || ''; } // a variant of a support resource stands where the base one does
const base = z => z.in ? base(zones.get(z.in)) + (zones.get(z.in).pad ? .5 : 0) : (z.y || 0); // an inner zone stands on its parent
ZONES.filter(z => z.in).forEach(z => { z.y = base(z); });
plain.forEach(e => { if (e.box) e.box.y += zones.get(e.p.z).y || 0; });
FLOWS.forEach((f, i) => { f.c = f.c ?? COLORS[i % COLORS.length]; });
INCIDENTS.forEach(f => { f.c = f.c ?? 0xe5383b; });

// ---------- write ----------
META.title = META.title || 'Project city'; META.lang = META.lang || 'en'; META.built = new Date().toLocaleString(META.lang, {dateStyle: 'medium', timeStyle: 'short'});
const js = (n, v) => `const ${n}=${JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')};`;
const data = [js('META', META), js('ICON', ICON), js('ZONES', ZONES), js('PLOTS', plain.map(e => e.box).filter(Boolean)), js('NODES', NODES), js('FLOWS', FLOWS), js('INCIDENTS', INCIDENTS), js('ENVS', ENVS), js('BOARD', BOARD)].join('\n');
const html = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const parts = {LANG: html(META.lang), TITLE: html(META.title), CSS: read('city.css'), DATA: data, ENGINE: engine,
  VENDOR: `/*\n${read('vendor/LICENSE')}*/\n${read('vendor/three.min.js')}\n${read('vendor/OrbitControls.js')}`};
fs.writeFileSync(path.join(dir, 'city.html'), read('page.html').replace(/\{\{(\w+)\}\}/g, (_, k) => parts[k]));
if (fs.existsSync(path.join(dir, 'vendor', 'three.min.js'))) console.log(`note: ${path.join(dir, 'vendor')} is from an older build and no longer used`);
console.log(`built ${path.join(dir, 'city.html')}: ${ZONES.length} zones, ${NODES.length} nodes, ${FLOWS.length} flows, ${INCIDENTS.length} incidents`);
