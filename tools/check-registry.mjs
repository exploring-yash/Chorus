#!/usr/bin/env node
// Chorus CI gate: registry schema validation.
// Dependency-free. Reuses the strict-subset YAML parser from update-plan.mjs.
// Exit codes: 0 ok · 1 invalid registry · 2 parse failure
import { readFileSync } from 'node:fs';
import { parseYamlSubset } from './update-plan.mjs';

const STATUSES = ['verified', 'reference-only', 'rejected', 'unverified', 're-vet'];
const errors = [];
const E = (m) => errors.push(m);

let text;
try {
  text = readFileSync('skills/registry.yaml', 'utf8');
} catch (e) {
  console.error(`check-registry: cannot read skills/registry.yaml: ${e.message}`);
  process.exit(2);
}
const { data, errors: parseErrors } = parseYamlSubset(text, 'skills/registry.yaml');
if (parseErrors.length) {
  for (const e of parseErrors) console.error(e);
  process.exit(2);
}
if (!data || !Array.isArray(data.entries)) {
  E('top-level `entries` list missing');
} else {
  const ids = new Set();
  for (const e of data.entries) {
    if (!e.id) { E('entry missing id'); continue; }
    if (ids.has(e.id)) E(`duplicate id ${e.id}`);
    ids.add(e.id);
    if (!e.name) E(`${e.id}: missing name`);
    if (!e.source_url || typeof e.source_url !== 'string') E(`${e.id}: missing source_url`);
    if (!e.license) E(`${e.id}: missing license`);
    if (!e.maturity) E(`${e.id}: missing maturity`);
    if (!STATUSES.includes(e.status)) E(`${e.id}: status '${e.status}' outside ${STATUSES.join('|')}`);
    if (!e.owner_agent) E(`${e.id}: missing owner_agent`);
    if (!e.verified_by) E(`${e.id}: missing verified_by`);
    if (!Array.isArray(e.citations) || e.citations.length === 0) E(`${e.id}: citations must be a non-empty list`);
    else {
      for (const c of e.citations) {
        if (!c || !c.url || !c.quote) E(`${e.id}: citation entry needs url+quote: ${JSON.stringify(c).slice(0, 80)}`);
      }
    }
    if (!e.review_by) E(`${e.id}: missing review_by (quarterly re-vet date)`);
    if (e.status === 're-vet' && !e.license_note) E(`${e.id}: re-vet entries must carry a license_note explaining the trigger`);
  }
}
if (errors.length) {
  for (const e of errors) console.error(`ERROR ${e}`);
  console.error(`check-registry: ${errors.length} error(s)`);
  process.exit(1);
}
console.log(`registry OK: ${data.entries.length} entries`);
