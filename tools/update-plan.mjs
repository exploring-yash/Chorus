#!/usr/bin/env node
// Chorus planning system — single source of truth: docs/plan/tasks.yaml
// Renders: docs/plan/MASTER-PLAN.md, docs/plan/PRIORITY-TODO.md,
//          docs/agents/todos/<agent>.md, docs/status.md (marked region).
// Dependency-free (Node >= 22). Deterministic: identical input => identical bytes.
//
// Usage:
//   node tools/update-plan.mjs               # regenerate all outputs
//   node tools/update-plan.mjs --check       # byte-compare vs committed files
//   node tools/update-plan.mjs --strict      # warnings become errors
//   node tools/update-plan.mjs --dry-run     # print changed files, write nothing
//   node tools/update-plan.mjs --check-skills  # also validate skill ids vs registry
//   node tools/update-plan.mjs --input <path> --wip <n> --next-n <n>  # experiments
// Exit codes: 0 ok · 1 stale docs (--check) · 2 validation error · 3 usage · 4 I/O

import { readFileSync, writeFileSync, mkdirSync, renameSync, existsSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const VERSION = '1.0.0';
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

let INPUT = 'docs/plan/tasks.yaml';
let CHECK = false;
let STRICT = false;
let DRY = false;
let CHECK_SKILLS = false;
let wipOverride = null;
let nextNOverride = null;

if (isMain) {
// ───────────────────────────── CLI ─────────────────────────────
const args = process.argv.slice(2);
function has(a) { return args.includes(a); }
function opt(a, dflt) {
  const i = args.indexOf(a);
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt;
}
if (has('--help')) {
  console.log('usage: node tools/update-plan.mjs [--check] [--strict] [--dry-run] [--check-skills] [--input P] [--wip N] [--next-n N]');
  process.exit(0);
}
INPUT = opt('--input', 'docs/plan/tasks.yaml');
CHECK = has('--check');
STRICT = has('--strict');
DRY = has('--dry-run');
CHECK_SKILLS = has('--check-skills');
wipOverride = has('--wip') ? parseInt(opt('--wip', ''), 10) : null;
nextNOverride = has('--next-n') ? parseInt(opt('--next-n', ''), 10) : null;
if (CHECK && (wipOverride !== null || nextNOverride !== null)) {
  console.error('--wip/--next-n overrides cannot be combined with --check');
  process.exit(3);
}
}

// ─────────────────────── strict-subset YAML parser ───────────────────────
// Supported: block mappings, block sequences ("- key: value" items),
// plain/single/double-quoted scalars, inline flow sequences [a, b],
// full-line comments, null/true/false/integers. No anchors, aliases, tags,
// flow maps, block scalars, or multi-line strings.
function parseYamlSubset(text, filePath) {
  const rawLines = text.replace(/\r\n/g, '\n').split('\n');
  const lines = [];
  for (let idx = 0; idx < rawLines.length; idx++) {
    const t = rawLines[idx].trim();
    if (t === '' || t.startsWith('#')) continue;
    lines.push({ text: rawLines[idx], num: idx + 1 });
  }
  const errors = [];
  let pos = 0;
  const fail = (msg, num) => errors.push(`${filePath}:${num}: ${msg}`);
  const peek = () => lines[pos];
  const next = () => lines[pos++];

  function scalar(raw, num) {
    const s = raw.trim();
    if (s === 'null' || s === '~') return null;
    if (s === 'true') return true;
    if (s === 'false') return false;
    if (s === '[]') return [];
    if (s.startsWith('[') && s.endsWith(']')) {
      const inner = s.slice(1, -1).trim();
      if (inner === '') return [];
      return inner.split(',').map((x) => scalar(x, num));
    }
    if (/^-?\d+$/.test(s)) return parseInt(s, 10);
    if (s.startsWith('"')) {
      if (s.length < 2 || !s.endsWith('"')) fail('unterminated double-quoted scalar', num);
      return s.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    }
    if (s.startsWith("'")) {
      if (s.length < 2 || !s.endsWith("'")) fail("unterminated single-quoted scalar", num);
      return s.slice(1, -1).replace(/''/g, "'");
    }
    return s;
  }

  function indentOf(t) { return t.match(/^( *)/)[1].length; }

  function parseBlock(indent) {
    const cur = peek();
    if (!cur) return null;
    const t = cur.text;
    if (new RegExp(`^ {${indent}}-\\s`).test(t)) return parseSequence(indent);
    if (new RegExp(`^ {${indent}}[A-Za-z_][A-Za-z0-9_-]*:`).test(t)) return parseMapping(indent);
    fail(`expected block content at indent ${indent}`, cur.num);
    next();
    return null;
  }

  function parseMapping(indent) {
    const out = {};
    while (peek()) {
      const cur = peek();
      const m = cur.text.match(new RegExp(`^ {${indent}}([A-Za-z_][A-Za-z0-9_-]*):\\s*(.*)$`));
      if (!m) break;
      next();
      const key = m[1];
      const rest = m[2];
      if (rest !== '') {
        if (rest === '|' || rest === '>') fail('block scalars are not supported in subset YAML', cur.num);
        out[key] = scalar(rest, cur.num);
      } else {
        const nxt = peek();
        if (!nxt) { out[key] = null; break; }
        const nIndent = indentOf(nxt.text);
        if (nIndent <= indent) out[key] = null;
        else out[key] = parseBlock(nIndent);
      }
    }
    return out;
  }

  function parseSequence(indent) {
    const out = [];
    while (peek()) {
      const cur = peek();
      const m = cur.text.match(new RegExp(`^ {${indent}}-\\s*(.*)$`));
      if (!m) break;
      next();
      const rest = m[1];
      if (rest === '') {
        const nxt = peek();
        if (!nxt) { out.push(null); break; }
        const nIndent = indentOf(nxt.text);
        if (nIndent <= indent) out.push(null);
        else out.push(parseBlock(nIndent));
        continue;
      }
      const km = rest.match(/^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/);
      if (km) {
        const item = {};
        let k = km[1];
        let r = km[2];
        if (r !== '') {
          if (r === '|' || r === '>') fail('block scalars are not supported in subset YAML', cur.num);
          item[k] = scalar(r, cur.num);
        } else {
          const nxt = peek();
          if (!nxt) item[k] = null;
          else {
            const nIndent = indentOf(nxt.text);
            if (nIndent <= indent) item[k] = null;
            else item[k] = parseBlock(nIndent);
          }
        }
        const itemIndent = indent + 2;
        while (peek()) {
          const c2 = peek();
          const m2 = c2.text.match(new RegExp(`^ {${itemIndent}}([A-Za-z_][A-Za-z0-9_-]*):\\s*(.*)$`));
          if (!m2) break;
          next();
          const k2 = m2[1];
          const r2 = m2[2];
          if (r2 !== '') {
            if (r2 === '|' || r2 === '>') fail('block scalars are not supported in subset YAML', c2.num);
            item[k2] = scalar(r2, c2.num);
          } else {
            const nxt = peek();
            if (!nxt) item[k2] = null;
            else {
              const nIndent = indentOf(nxt.text);
              if (nIndent <= itemIndent) item[k2] = null;
              else item[k2] = parseBlock(nIndent);
            }
          }
        }
        out.push(item);
      } else {
        out.push(scalar(rest, cur.num));
      }
    }
    return out;
  }

  const data = parseBlock(0);
  if (pos < lines.length) fail(`unparsed trailing content`, lines[pos].num);
  return { data, errors };
}

// ─────────────────────────── validation ───────────────────────────
function validate(doc, strict) {
  const errors = [];
  const warnings = [];
  const agents = doc.agents || [];
  const settings = doc.settings || {};
  const tasks = doc.tasks || [];
  const E = (m) => errors.push(m);
  const W = (m) => warnings.push(m);

  // E7: agents roster
  const agentNames = new Set();
  for (const a of agents) {
    if (!a.name) E('E7: agent entry missing name');
    if (agentNames.has(a.name)) E(`E7: duplicate agent name '${a.name}'`);
    agentNames.add(a.name);
    if (typeof a.wip !== 'number') a.wip = settings.wip_per_agent ?? 2;
  }

  const byId = new Map();
  for (const t of tasks) {
    if (!t.id) { E('E1/E2: task entry missing id'); continue; }
    if (byId.has(t.id)) E(`E1: duplicate task id '${t.id}'`);
    byId.set(t.id, t);
    if (!/^T-[a-z][a-z0-9-]*-\d{3}$/.test(t.id)) E(`E2: id '${t.id}' does not match ^T-[a-z][a-z0-9-]*-\\d{3}$`);
    if (!agentNames.has(t.owner)) E(`E7: task ${t.id} owner '${t.owner}' not in agents roster`);
    else {
      const a = agents.find((x) => x.name === t.owner);
      if (a && a.pod !== t.pod) E(`E7: task ${t.id} pod ${t.pod} != owner pod ${a.pod}`);
    }
    if (!['P0', 'P1', 'P2', 'P3', 'P4', 'U'].includes(t.phase)) E(`E6: task ${t.id} phase '${t.phase}' outside P0-P4|U`);
    if (!['P0', 'P1', 'P2', 'P3'].includes(t.priority_class)) E(`E6: task ${t.id} priority_class '${t.priority_class}' outside P0-P3`);
    if (!['backlog', 'ready', 'in_progress', 'review', 'blocked', 'done', 'escalated'].includes(t.status)) E(`E6: task ${t.id} status '${t.status}' outside vocabulary`);
    if (!t.spec_ref || typeof t.spec_ref !== 'string') E(`E13: task ${t.id} missing spec_ref`);
    if (t.hot === true && settings.hot_allowed === false) E(`E8: task ${t.id} hot:true but settings.hot_allowed=false`);
    if (t.status === 'blocked' && !t.block_reason) E(`E11: task ${t.id} blocked but block_reason empty`);
    if (t.status === 'escalated' && !t.escalation) E(`E12: task ${t.id} escalated but escalation empty`);
    if (t.status === 'done' && !t.completed_at) E(`E10: task ${t.id} done but completed_at missing`);
    if (typeof t.rank !== 'number' || t.rank < 1) t.rank = parseInt(String(t.id).split('-').pop(), 10) || 0;
  }

  // E3/E4/E5: dependency graph
  for (const t of tasks) {
    if (!t.id) continue;
    for (const d of (t.depends_on || [])) {
      if (!byId.has(d)) E(`E3: task ${t.id} depends on unknown '${d}'`);
      else if (d === t.id) E(`E4: task ${t.id} depends on itself`);
    }
    if (t.blocked_by_task && !byId.has(t.blocked_by_task)) E(`E3: task ${t.id} blocked_by_task unknown '${t.blocked_by_task}'`);
    if (Array.isArray(t.blocks) && t.blocks.length > 0) {
      const depSet = new Set(t.depends_on || []);
      const blkSet = new Set(t.blocks);
      const invOk = depSet.size === blkSet.size && [...blkSet].every((x) => depSet.has(x));
      if (!invOk) E(`E14: task ${t.id} blocks must be the exact inverse of depends_on (prefer empty; computed)`);
    }
  }
  // cycle detection (3-color DFS)
  const color = new Map();
  function dfs(id, path) {
    color.set(id, 1);
    const t = byId.get(id);
    for (const d of (t && t.depends_on) || []) {
      const c = color.get(d) || 0;
      if (c === 1) E(`E5: dependency cycle: ${path.concat(d).join(' -> ')}`);
      else if (c === 0) dfs(d, path.concat(d));
    }
    color.set(id, 2);
  }
  for (const id of byId.keys()) if ((color.get(id) || 0) === 0) dfs(id, [id]);

  // E9/E10: status vs deps
  for (const t of tasks) {
    if (!t.id) continue;
    const deps = (t.depends_on || []);
    const depsDone = deps.every((d) => { const u = byId.get(d); return u && u.status === 'done'; });
    if (['ready', 'in_progress', 'review'].includes(t.status) && !depsDone) E(`E9: task ${t.id} is ${t.status} but deps not all done: ${deps.filter((d) => { const u = byId.get(d); return !(u && u.status === 'done'); }).join(', ')}`);
    if (t.status === 'done' && !depsDone) E(`E10: task ${t.id} is done but deps not all done`);
  }

  // E15: timestamps
  const tsRe = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
  for (const t of tasks) {
    if (!t.id) continue;
    for (const k of ['created_at', 'last_updated', 'completed_at']) {
      const v = t[k];
      if (v != null && !tsRe.test(String(v))) E(`E15: task ${t.id} ${k} '${v}' not ISO-8601 UTC`);
    }
  }

  // E13: spec/adr files exist
  for (const t of tasks) {
    if (!t.id) continue;
    if (t.spec_ref && !existsSync(resolve(t.spec_ref))) E(`E13: task ${t.id} spec_ref '${t.spec_ref}' does not exist`);
    for (const a of (t.adr_ref || [])) if (!existsSync(resolve(a))) E(`E13: task ${t.id} adr_ref '${a}' does not exist`);
  }

  // E17: unplanned triage SLA
  const now = Date.parse('2026-12-09T00:00:00Z');
  for (const t of tasks) {
    if (t.phase === 'U' && t.created_at) {
      const ageDays = (now - Date.parse(t.created_at)) / 86400000;
      if (ageDays > (settings.unplanned_triage_days ?? 7)) E(`E17: task ${t.id} in phase U un-triaged for ${ageDays.toFixed(0)} days (> ${settings.unplanned_triage_days ?? 7})`);
    }
  }

  // W1: agent task depends on USER task
  for (const t of tasks) {
    if (t.owner === 'USER' || !t.id) continue;
    for (const d of (t.depends_on || [])) {
      const u = byId.get(d);
      if (u && u.owner === 'USER') W(`W1: agent task ${t.id} depends on USER task ${d} (human tasks must not block the graph)`);
    }
  }
  // W4: four_point incomplete (only for tasks that still need review)
  for (const t of tasks) {
    if (!t.id || t.status === 'done') continue;
    const fp = t.four_point || {};
    if (!fp.pro_gap || !fp.raw_material || !fp.method_improvement || !fp.verifier) W(`W4: task ${t.id} four_point incomplete`);
  }
  // W3: unknown skill ids (only with --check-skills)
  if (CHECK_SKILLS && doc.skillRegistry) {
    const known = new Set((doc.skillRegistry.entries || []).map((e) => e.id));
    for (const t of tasks) for (const s of (t.skills_required || [])) if (!known.has(s)) W(`W3: task ${t.id} skill '${s}' not in skills/registry.yaml`);
  }

  return { errors, warnings: strict ? errors.concat(warnings) : warnings, strictErrors: warnings };
}

// ─────────────────────────── derivation ───────────────────────────
function derive(doc, settings) {
  const agents = doc.agents || [];
  const tasks = doc.tasks || [];
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const PHASE_IDX = { P0: 0, P1: 1, P2: 2, P3: 3, P4: 4, U: 99 };
  const CLASS_IDX = { P0: 0, P1: 1, P2: 2, P3: 3 };

  const depsDone = (t) => (t.depends_on || []).every((d) => { const u = byId.get(d); return u && u.status === 'done'; });
  const unmetDeps = (t) => (t.depends_on || []).filter((d) => { const u = byId.get(d); return !(u && u.status === 'done'); });
  const blocksCount = (t) => tasks.filter((u) => (u.depends_on || []).includes(t.id) && u.status !== 'done').length;
  const activeCount = (a) => tasks.filter((t) => t.owner === a.name && ['in_progress', 'review'].includes(t.status)).length;
  const podActive = (p) => tasks.filter((t) => t.pod === p && ['in_progress', 'review'].includes(t.status)).length;

  const rows = tasks.filter((t) => t.id).map((t) => {
    const wipPerAgent = (agents.find((a) => a.name === t.owner) || {}).wip ?? settings.wip_per_agent ?? 2;
    const wipOk = activeCount(agents.find((a) => a.name === t.owner) || { name: t.owner }) < wipPerAgent &&
      ((settings.wip_per_pod ?? null) === null || podActive(t.pod) < settings.wip_per_pod);
    const fourOk = !settings.require_four_point ||
      (t.four_point && t.four_point.pro_gap && t.four_point.raw_material && t.four_point.method_improvement && t.four_point.verifier);
    const queue = t.status === 'ready' || (t.status === 'blocked' && depsDone(t));
    const pullable = queue && t.status === 'ready' && wipOk && fourOk;
    const key = [
      t.hot ? 0 : 1,
      PHASE_IDX[t.phase] ?? 99,
      CLASS_IDX[t.priority_class] ?? 9,
      -blocksCount(t),
      t.rank,
      t.id,
    ];
    return { t, depsDone: depsDone(t), unmet: unmetDeps(t), blocks: blocksCount(t), wipOk, fourOk, queue, pullable, key };
  });

  const cmp = (a, b) => {
    for (let i = 0; i < a.key.length; i++) {
      if (a.key[i] < b.key[i]) return -1;
      if (a.key[i] > b.key[i]) return 1;
    }
    return 0;
  };
  const queue = rows.filter((r) => r.queue).sort(cmp);
  const backlog = rows.filter((r) => !r.queue && r.t.status === 'backlog').sort(cmp);
  const blockedDeps = rows.filter((r) => r.t.status === 'blocked' && !r.depsDone);
  blockedDeps.sort((a, b) => {
    const ka = [PHASE_IDX[a.t.phase], CLASS_IDX[a.t.priority_class], -a.unmet.length, a.t.rank, a.t.id];
    const kb = [PHASE_IDX[b.t.phase], CLASS_IDX[b.t.priority_class], -b.unmet.length, b.t.rank, b.t.id];
    for (let i = 0; i < ka.length; i++) { if (ka[i] < kb[i]) return -1; if (ka[i] > kb[i]) return 1; }
    return 0;
  });
  const reviewRows = rows.filter((r) => r.t.status === 'review').sort(cmp);
  const escalatedRows = rows.filter((r) => r.t.status === 'escalated').sort(cmp);
  const humanRows = rows.filter((r) => r.t.owner === 'USER');
  const doneRows = rows.filter((r) => r.t.status === 'done');

  // topological order (Kahn)
  const indeg = new Map(tasks.filter((t) => t.id).map((t) => [t.id, (t.depends_on || []).length]));
  const adj = new Map();
  for (const t of tasks) {
    if (!t.id) continue;
    for (const d of (t.depends_on || [])) {
      if (!adj.has(d)) adj.set(d, []);
      adj.get(d).push(t.id);
    }
  }
  const topo = [];
  const q = [...indeg.entries()].filter(([, v]) => v === 0).map(([k]) => k).sort();
  const topoById = new Map(tasks.filter((t) => t.id).map((t) => [t.id, t]));
  while (q.length) {
    const n = q.shift();
    topo.push(n);
    const outs = (adj.get(n) || []).slice().sort();
    for (const m of outs) {
      indeg.set(m, indeg.get(m) - 1);
      if (indeg.get(m) === 0) {
        q.push(m);
        q.sort();
      }
    }
  }
  if (topo.length !== indeg.size) topo.push('…cycle…');

  // burndown
  const weeks = {};
  const completedEpochs = doneRows.map((r) => Date.parse(r.t.completed_at)).filter((x) => !isNaN(x));
  if (completedEpochs.length) {
    const min = Math.min(...completedEpochs);
    for (const e of completedEpochs) {
      const w = Math.floor((e - min) / (7 * 86400000));
      weeks[w] = (weeks[w] || 0) + 1;
    }
  }

  return { agents, rows, queue, backlog, blockedDeps, reviewRows, escalatedRows, humanRows, doneRows, byId, topo, adj, weeks, cmp, settings };
}

// ─────────────────────────── rendering ───────────────────────────
const PHASE_ORDER = ['P0', 'P1', 'P2', 'P3', 'P4', 'U'];
const STATUS_ICON = { done: '✅', ready: '🟢', in_progress: '🔵', review: '🟣', blocked: '🔴', escalated: '🟠', backlog: '⚪' };
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|');

function frontmatter(id, title, sourceSha) {
  return `---
id: ${id}
title: "${title}"
class: generated
status: generated
signature: generated-by-tools/update-plan.mjs
---
<!-- GENERATED by tools/update-plan.mjs v${VERSION} from docs/plan/tasks.yaml (sha256: ${sourceSha}).
     DO NOT EDIT — edit docs/plan/tasks.yaml, then run: node tools/update-plan.mjs -->`;
}

function renderMasterPlan(d, sourceSha) {
  const L = [];
  L.push(frontmatter('docs.plan.master-plan', 'Chorus Master Plan', sourceSha));
  L.push('');
  L.push('# Chorus Master Plan');
  L.push('');
  L.push('Generated from `docs/plan/tasks.yaml` — the single source of truth for');
  L.push('planning. Phase exit criteria live in [docs/spec/roadmap.md](../../docs/spec/roadmap.md).');
  L.push('');

  // 1. phase gate status
  L.push('## 1. Phase gate status');
  L.push('');
  L.push('| Phase | done/total | active | blocked | queue head (top 3 by key) |');
  L.push('| --- | --- | --- | --- | --- |');
  for (const p of PHASE_ORDER) {
    const inPhase = d.rows.filter((r) => r.t.phase === p);
    if (!inPhase.length) continue;
    const done = inPhase.filter((r) => r.t.status === 'done').length;
    const active = inPhase.filter((r) => ['in_progress', 'review'].includes(r.t.status)).length;
    const blocked = inPhase.filter((r) => r.t.status === 'blocked').length;
    const head = d.queue.filter((r) => r.t.phase === p).slice(0, 3).map((r) => r.t.id).join(', ') || '—';
    L.push(`| ${p} | ${done}/${inPhase.length} | ${active} | ${blocked} | ${head} |`);
  }
  L.push('');

  // 2. decision ledger
  L.push('## 2. Decision ledger (tasks with ADR links)');
  L.push('');
  const withAdr = d.rows.filter((r) => (r.t.adr_ref || []).length > 0);
  withAdr.sort((a, b) => {
    const ka = a.t.completed_at || a.t.created_at || '';
    const kb = b.t.completed_at || b.t.created_at || '';
    return ka < kb ? -1 : ka > kb ? 1 : (a.t.id < b.t.id ? -1 : 1);
  });
  if (!withAdr.length) L.push('*No ADR-linked tasks yet.*');
  else {
    L.push('| Task | Status | ADRs |');
    L.push('| --- | --- | --- |');
    for (const r of withAdr) {
      const adrs = r.t.adr_ref.map((a) => `[${a.split('/').pop()}](../../${a})`).join(', ');
      L.push(`| ${r.t.id} | ${STATUS_ICON[r.t.status] || ''} ${r.t.status} | ${adrs} |`);
    }
  }
  L.push('');

  // 3. task register
  L.push('## 3. Task register');
  L.push('');
  const sorted = [...d.rows].sort(d.cmp);
  let lastPhase = null;
  for (const r of sorted) {
    if (r.t.phase !== lastPhase) {
      lastPhase = r.t.phase;
      L.push(`### Phase ${r.t.phase}`);
      L.push('');
    }
    L.push(`#### ${r.t.id} — ${esc(r.t.title)}`);
    L.push('');
    L.push(`- owner: **${r.t.owner}** (pod ${r.t.pod}) · phase ${r.t.phase} · class ${r.t.priority_class} · status ${STATUS_ICON[r.t.status] || ''} **${r.t.status}**${r.t.hot ? ' · 🔥 HOT' : ''}`);
    const deps = (r.t.depends_on || []).map((id) => {
      const u = d.byId.get(id);
      return `${id} (${u ? u.status : '?'})`;
    });
    L.push(`- depends_on: ${deps.length ? deps.join(', ') : 'none'} · blocks ${r.blocks} unfinished task(s)`);
    L.push(`- spec: [${r.t.spec_ref}](../../${r.t.spec_ref}) · created ${r.t.created_at} · updated ${r.t.last_updated}${r.t.completed_at ? ` · completed ${r.t.completed_at}` : ''}`);
    if ((r.t.exit_criteria || []).length) {
      L.push('- exit criteria:');
      for (const e of r.t.exit_criteria) L.push(`  - ${esc(e)}`);
    }
    const fp = r.t.four_point;
    if (fp && (fp.pro_gap || fp.raw_material || fp.method_improvement || fp.verifier)) {
      L.push('- four_point:');
      if (fp.pro_gap) L.push(`  - pro_gap: ${esc(fp.pro_gap)}`);
      if (fp.raw_material) L.push(`  - raw_material: ${esc(fp.raw_material)}`);
      if (fp.method_improvement) L.push(`  - method_improvement: ${esc(fp.method_improvement)}`);
      if (fp.verifier) L.push(`  - verifier: ${esc(fp.verifier)}`);
    }
    if (r.t.block_reason) L.push(`- block_reason: ${esc(r.t.block_reason)}${r.t.blocked_by_task ? ` (unblocked by ${r.t.blocked_by_task})` : ''}`);
    if (r.t.notes) L.push(`- notes: ${esc(r.t.notes)}`);
    L.push('');
  }

  // 4. dependency graph
  L.push('## 4. Dependency graph');
  L.push('');
  L.push('```mermaid');
  L.push('flowchart LR');
  const edges = [];
  for (const t of d.rows.map((r) => r.t)) for (const dep of (t.depends_on || [])) edges.push([dep, t.id]);
  edges.sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? -1 : 1));
  for (const [a, b] of edges) L.push(`  ${a} --> ${b}`);
  L.push('```');
  L.push('');
  L.push('Topological order: ' + d.topo.join(' → '));
  L.push('');

  // 5. blocked registry
  L.push('## 5. Blocked registry');
  L.push('');
  if (!d.rows.filter((r) => r.t.status === 'blocked').length) L.push('*No blocked tasks.*');
  for (const r of d.rows.filter((r) => r.t.status === 'blocked')) {
    const unmet = r.unmet.map((id) => `${id} (${(d.byId.get(id) || {}).owner || '?'})`);
    L.push(`- **${r.t.id}** ${esc(r.t.title)} — ${esc(r.t.block_reason || 'no reason')}`);
    if (unmet.length) L.push(`  - unmet deps: ${unmet.join(', ')}`);
    if (r.t.blocked_by_task) L.push(`  - unblocker: ${(d.byId.get(r.t.blocked_by_task) || {}).owner || '?'} (task ${r.t.blocked_by_task})`);
  }
  L.push('');

  // 6. burndown
  L.push('## 6. Burndown');
  L.push('');
  for (const p of PHASE_ORDER) {
    const inPhase = d.rows.filter((r) => r.t.phase === p);
    if (!inPhase.length) continue;
    const done = inPhase.filter((r) => r.t.status === 'done').length;
    L.push(`- **${p}**: ${done}/${inPhase.length} done (${((100 * done) / inPhase.length).toFixed(0)}%)`);
  }
  const wk = Object.keys(d.weeks).map(Number).sort((a, b) => a - b);
  if (wk.length) {
    L.push('');
    L.push('Completions by week (week 0 = first completion in the dataset):');
    L.push('');
    L.push('| week | completions |');
    L.push('| --- | --- |');
    for (const w of wk) L.push(`| ${w} | ${d.weeks[w]} |`);
  }
  L.push('');

  // 7. escape-hatch register
  L.push('## 7. Escape-hatch register');
  L.push('');
  const hot = d.rows.filter((r) => r.t.hot);
  const unplanned = d.rows.filter((r) => r.t.phase === 'U');
  if (!hot.length && !unplanned.length) L.push('*No hot or unplanned tasks.*');
  if (hot.length) {
    L.push('Hot tasks:');
    L.push('');
    for (const r of hot) L.push(`- 🔥 ${r.t.id} — ${esc(r.t.title)}`);
  }
  if (unplanned.length) {
    L.push('Unplanned (phase U, must be triaged within settings.unplanned_triage_days):');
    L.push('');
    for (const r of unplanned) L.push(`- ${r.t.id} — ${esc(r.t.title)} (created ${r.t.created_at})`);
  }
  L.push('');
  return L.join('\n');
}

function renderPriorityTodo(d, sourceSha, nextN) {
  const L = [];
  L.push(frontmatter('docs.plan.priority-todo', 'Chorus Priority Todo', sourceSha));
  L.push('');
  L.push('# Chorus Priority Todo');
  L.push('');
  L.push('**How to read:** pull only from your own per-agent section; never pull a');
  L.push('blocked row; WIP limit is 2 active tasks per agent; a row is pullable only');
  L.push('when deps are done, your WIP lane is free, and the four_point review is');
  L.push('complete (see `settings.require_four_point`). Regenerate with');
  L.push('`node tools/update-plan.mjs`.');
  L.push('');

  L.push('## NEXT ' + nextN);
  L.push('');
  L.push('| # | id | title | phase | class | blocks | owner | pullable? | why-not |');
  L.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  d.queue.slice(0, nextN).forEach((r, i) => {
    let why = '';
    if (!r.pullable) {
      if (r.t.status !== 'ready') why = 'blocked-elsewhere';
      else if (!r.wipOk) why = 'owner at WIP';
      else why = 'four_point pending';
    }
    L.push(`| ${i + 1} | ${r.t.id} | ${esc(r.t.title)} | ${r.t.phase} | ${r.t.priority_class} | ${r.blocks} | ${r.t.owner} | ${r.pullable ? 'yes' : 'no'} | ${why} |`);
  });
  L.push('');

  L.push('## Per-agent pull lists');
  L.push('');
  for (const a of d.agents) {
    if (a.name === 'USER') continue;
    const wip = a.wip ?? d.settings.wip_per_agent ?? 2;
    const active = d.rows.filter((r) => r.t.owner === a.name && ['in_progress', 'review'].includes(r.t.status)).sort(d.cmp);
    const mine = d.queue.filter((r) => r.t.owner === a.name && r.pullable).sort(d.cmp);
    const slots = Math.max(0, wip - active.length);
    L.push(`### ${a.name} (pod ${a.pod} — ${a.role})`);
    L.push('');
    if (active.length) {
      L.push('Active:');
      L.push('');
      for (const r of active) L.push(`- ${STATUS_ICON[r.t.status] || ''} ${r.t.id} — ${esc(r.t.title)}`);
      L.push('');
    }
    if (!slots || !mine.length) L.push('Pull list: *(no pullable tasks — WIP full or queue empty)*');
    else {
      L.push('Pull list (max ' + slots + '):');
      L.push('');
      for (const r of mine.slice(0, slots)) L.push(`- ${r.t.id} — ${esc(r.t.title)}`);
    }
    L.push('');
  }

  L.push('## Blocked (on dependencies)');
  L.push('');
  if (!d.blockedDeps.length) L.push('*None.*');
  for (const r of d.blockedDeps) {
    const unmet = r.unmet.map((id) => `${id} (${(d.byId.get(id) || {}).owner || '?'})`);
    L.push(`- **${r.t.id}** ${esc(r.t.title)} — waiting on: ${unmet.join(', ')}`);
  }
  L.push('');

  L.push('## Blocked (elsewhere)');
  L.push('');
  const blockedElsewhere = d.queue.filter((r) => r.t.status === 'blocked');
  if (!blockedElsewhere.length) L.push('*None.*');
  for (const r of blockedElsewhere) {
    L.push(`- **${r.t.id}** ${esc(r.t.title)} — ${esc(r.t.block_reason || 'no reason')}${r.t.blocked_by_task ? `; unblocker: ${(d.byId.get(r.t.blocked_by_task) || {}).owner || '?'} (${r.t.blocked_by_task})` : ''}`);
  }
  L.push('');

  L.push('## Review (awaiting Verifier)');
  L.push('');
  if (!d.reviewRows.length) L.push('*None.*');
  for (const r of d.reviewRows) L.push(`- ${r.t.id} — ${esc(r.t.title)} → [reviews/${r.t.id}.md](../../reviews/${r.t.id}.md)`);
  L.push('');

  L.push('## Escalated');
  L.push('');
  if (!d.escalatedRows.length) L.push('*None.*');
  for (const r of d.escalatedRows) L.push(`- ${r.t.id} — ${esc(r.t.title)}: ${esc(r.t.escalation || '')}`);
  L.push('');

  L.push('## Human tasks (USER)');
  L.push('');
  if (!d.humanRows.length) L.push('*None.*');
  for (const r of d.humanRows.sort(d.cmp)) L.push(`- ${r.t.id} — ${esc(r.t.title)} (${r.t.status})`);
  L.push('');

  L.push('## Backlog');
  L.push('');
  const counts = {};
  for (const r of d.backlog) counts[r.t.phase] = (counts[r.t.phase] || 0) + 1;
  L.push('Counts: ' + Object.entries(counts).map(([p, n]) => `${p}:${n}`).join(' · ') || 'none');
  L.push('');
  L.push('| id | title | phase | class | owner |');
  L.push('| --- | --- | --- | --- | --- |');
  for (const r of d.backlog.slice(0, 20)) L.push(`| ${r.t.id} | ${esc(r.t.title)} | ${r.t.phase} | ${r.t.priority_class} | ${r.t.owner} |`);
  L.push('');
  return L.join('\n');
}

function renderAgentTodo(a, d) {
  const L = [];
  L.push(frontmatter('docs.agents.todos.' + a.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), a.name + ' — todo', d.sourceSha));
  L.push('');
  L.push(`# ${a.name} — todo`);
  L.push('');
  L.push(`- role: ${a.role} · pod ${a.pod} · WIP ${a.wip ?? d.settings.wip_per_agent ?? 2}`);
  L.push('');
  const mine = d.rows.filter((r) => r.t.owner === a.name).sort(d.cmp);
  const active = mine.filter((r) => ['in_progress', 'review'].includes(r.t.status));
  const pullable = d.queue.filter((r) => r.t.owner === a.name && r.pullable);
  const wip = a.wip ?? d.settings.wip_per_agent ?? 2;
  const slots = Math.max(0, wip - active.length);
  L.push('## Active');
  L.push('');
  if (!active.length) L.push('*None.*');
  for (const r of active) L.push(`- ${STATUS_ICON[r.t.status] || ''} ${r.t.id} — ${esc(r.t.title)}`);
  L.push('');
  L.push(`## Pull list (max ${slots})`);
  L.push('');
  if (!slots || !pullable.length) L.push('*No pullable tasks — WIP full or queue empty.*');
  for (const r of pullable.slice(0, slots)) L.push(`- ${r.t.id} — ${esc(r.t.title)}`);
  L.push('');
  L.push('## Blocked / waiting');
  L.push('');
  const blocked = mine.filter((r) => r.t.status === 'blocked' || (r.t.status !== 'done' && !r.depsDone && r.t.status !== 'backlog'));
  if (!blocked.length) L.push('*None.*');
  for (const r of blocked) {
    const why = r.t.block_reason || `deps: ${r.unmet.join(', ')}`;
    L.push(`- ${r.t.id} — ${esc(why)}`);
  }
  L.push('');
  const done = mine.filter((r) => r.t.status === 'done');
  L.push(`## Done (${done.length})`);
  L.push('');
  if (!done.length) L.push('*None.*');
  for (const r of done) L.push(`- ${r.t.id} — ${esc(r.t.title)}`);
  L.push('');
  return L.join('\n');
}

function renderStatusRegion(d) {
  const L = [];
  L.push('<!-- BEGIN plan-generated -->');
  L.push('');
  L.push('| Phase | done/total | active | blocked | queue head |');
  L.push('| --- | --- | --- | --- | --- |');
  for (const p of PHASE_ORDER) {
    const inPhase = d.rows.filter((r) => r.t.phase === p);
    if (!inPhase.length) continue;
    const done = inPhase.filter((r) => r.t.status === 'done').length;
    const active = inPhase.filter((r) => ['in_progress', 'review'].includes(r.t.status)).length;
    const blocked = inPhase.filter((r) => r.t.status === 'blocked').length;
    const head = d.queue.filter((r) => r.t.phase === p).slice(0, 3).map((r) => r.t.id).join(', ') || '—';
    L.push(`| ${p} | ${done}/${inPhase.length} | ${active} | ${blocked} | ${head} |`);
  }
  const all = d.rows.length;
  const nonDone = all - d.doneRows.length;
  const escRate = nonDone ? ((d.escalatedRows.length / nonDone) * 100).toFixed(0) : 0;
  const fpMissing = d.rows.filter((r) => !(r.t.four_point && r.t.four_point.pro_gap)).length;
  L.push('');
  L.push(`| Metric | Value |`);
  L.push('| --- | --- |');
  L.push(`| total tasks | ${all} |`);
  L.push(`| done | ${d.doneRows.length} |`);
  L.push(`| blocked | ${d.rows.filter((r) => r.t.status === 'blocked').length} |`);
  L.push(`| escalation rate | ${escRate}% |`);
  L.push(`| tasks missing four_point.pro_gap | ${fpMissing} |`);
  L.push(`| queue length | ${d.queue.length} |`);
  L.push('');
  L.push('<!-- END plan-generated -->');
  return L.join('\n');
}

// ─────────────────────────── main ───────────────────────────
if (isMain) {
let inputText;
try {
  inputText = readFileSync(INPUT, 'utf8');
} catch (e) {
  console.error(`update-plan: cannot read ${INPUT}: ${e.message}`);
  process.exit(4);
}
const sourceSha = createHash('sha256').update(inputText).digest('hex');
const { data, errors: parseErrors } = parseYamlSubset(inputText, INPUT);
if (parseErrors.length) {
  for (const e of parseErrors) console.error(e);
  console.error('update-plan: YAML parse failed (subset grammar — see tools/update-plan.mjs header).');
  process.exit(2);
}
if (!data || data.schema !== 1) {
  console.error('update-plan: docs/plan/tasks.yaml must declare `schema: 1` at the top.');
  process.exit(2);
}

if (CHECK_SKILLS) {
  try {
    const regText = readFileSync('skills/registry.yaml', 'utf8');
    const reg = parseYamlSubset(regText, 'skills/registry.yaml');
    if (reg.errors.length) {
      for (const e of reg.errors) console.error(e);
      console.error('update-plan: skills registry failed to parse.');
      process.exit(2);
    }
    data.skillRegistry = reg.data;
  } catch (e) {
    console.error(`update-plan: --check-skills: cannot read skills/registry.yaml: ${e.message}`);
    process.exit(4);
  }
}

const settings = data.settings || {};
if (wipOverride !== null) settings.wip_per_agent = wipOverride;
if (nextNOverride !== null) settings.next_n = nextNOverride;
const nextN = settings.next_n ?? 10;

const { errors, warnings } = validate(data, STRICT);
if (errors.length) {
  for (const e of errors) console.error(`ERROR ${e}`);
  console.error(`update-plan: ${errors.length} validation error(s) — fix docs/plan/tasks.yaml.`);
  process.exit(2);
}
if (warnings.length) {
  for (const w of warnings) console.error(`WARN  ${w}`);
  if (STRICT) {
    console.error('update-plan: warnings are fatal under --strict.');
    process.exit(2);
  }
}

const d = derive(data, settings);
d.sourceSha = sourceSha;

const outputs = new Map();
outputs.set('docs/plan/MASTER-PLAN.md', renderMasterPlan(d, sourceSha));
outputs.set('docs/plan/PRIORITY-TODO.md', renderPriorityTodo(d, sourceSha, nextN));
for (const a of d.agents) {
  if (!a.todo_file) continue;
  outputs.set(a.todo_file, renderAgentTodo(a, d));
}
// status.md marked region
let statusText = '';
try {
  statusText = readFileSync('docs/status.md', 'utf8');
} catch (e) { /* status.md may not exist yet; skip region update */ }
if (statusText) {
  const region = renderStatusRegion(d);
  const begin = '<!-- BEGIN plan-generated -->';
  const end = '<!-- END plan-generated -->';
  if (statusText.includes(begin) && statusText.includes(end)) {
    const before = statusText.slice(0, statusText.indexOf(begin));
    const after = statusText.slice(statusText.indexOf(end) + end.length);
    outputs.set('docs/status.md', before + region + after);
  } else {
    console.error('WARN  docs/status.md lacks BEGIN/END plan-generated markers — skipping region update (add the markers).');
  }
}

if (DRY) {
  let changed = 0;
  for (const [path, text] of outputs) {
    let cur = '';
    try { cur = readFileSync(path, 'utf8'); } catch (e) { /* missing = will be created */ }
    if (cur !== text) { changed++; console.log(`would write ${path}`); }
  }
  console.log(`dry-run: ${changed} file(s) would change`);
  process.exit(0);
}

let stale = [];
for (const [path, text] of outputs) {
  let cur = null;
  try { cur = readFileSync(path, 'utf8'); } catch (e) { /* missing */ }
  if (cur !== text) stale.push(path);
}
if (CHECK) {
  if (stale.length) {
    for (const p of stale) console.error(`STALE ${p} — run: node tools/update-plan.mjs`);
    process.exit(1);
  }
  console.log('plan docs up to date');
  process.exit(0);
}

for (const [path, text] of outputs) {
  mkdirSync(dirname(resolve(path)), { recursive: true });
  const tmp = resolve(path) + '.tmp';
  writeFileSync(tmp, text);
  renameSync(tmp, resolve(path));
}
console.log(`updated ${outputs.size} file(s)`);
if (stale.length) console.log(`changed: ${stale.join(', ')}`);
else console.log('(no changes)');
}

export { parseYamlSubset };
