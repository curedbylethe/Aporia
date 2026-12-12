#!/usr/bin/env node
/** Smoke harness for the OpenCode adapter: drives the registered
 * execute.after handler with fake completed events (bad file, good file,
 * no file) against the real detector CLI. Run from the repo root:
 *   node adapters/opencode/smoke.mjs        (or: bun adapters/opencode/smoke.mjs)
 * This proves the handler logic only. Live surfacing of a thrown
 * execute.after Error to the model was confirmed on OpenCode v2.5.1
 * (2026-12-13, docs/decisions/016.md).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

if (!fs.existsSync('scripts/ui-detector.mjs')) {
  console.error('SMOKE_FAIL run from the repo root so scripts/ui-detector.mjs resolves');
  process.exit(1);
}

let plugin;
let via = 'direct .ts import';
let fallbackDir;
try {
  plugin = (await import('./aporia-ui-detector.ts')).default;
} catch {
  // Node without type-stripping: the plugin is plain JS, so copy it to .mjs.
  via = 'copied plain-JS plugin to .mjs';
  fallbackDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aporia-opencode-smoke-'));
  const copy = path.join(fallbackDir, 'aporia-ui-detector.mjs');
  fs.copyFileSync('adapters/opencode/aporia-ui-detector.ts', copy);
  plugin = (await import(pathToFileURL(copy).href)).default;
}

const handlers = {};
plugin.setup({ tool: { hook: (name, fn) => { handlers[name] = fn; } } });
const handleAfter = handlers['execute.after'];
if (!handleAfter) { console.error('SMOKE_FAIL plugin did not register execute.after'); process.exit(1); }

const ledgerPath = 'surface-ledger.json';
const priorLedger = fs.existsSync(ledgerPath) ? fs.readFileSync(ledgerPath, 'utf8') : null;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aporia-opencode-smoke-'));
try {
  const bad = path.join(dir, 'bad.html');
  const good = path.join(dir, 'good.html');
  fs.writeFileSync(bad, '<meta name="viewport" content="width=device-width, user-scalable=no">\n<button><svg></svg></button>\n');
  fs.writeFileSync(good, '<meta name="viewport" content="width=device-width">\n<button aria-label="Close"><svg></svg></button>\n');

  let threw = '';
  try { await handleAfter({ tool: 'edit', input: { file_path: bad } }); }
  catch (error) { threw = String(error?.message ?? error); }
  if (!threw.includes('zoom-disabled') || !threw.includes('icon-button-name')) {
    console.error(`SMOKE_FAIL bad file did not throw findings: ${threw || '(no throw)'}`);
    process.exit(1);
  }
  await handleAfter({ tool: 'edit', input: { file_path: good } });
  try { await handleAfter({ tool: 'read', input: { file_path: bad } }); }
  catch { console.error('SMOKE_FAIL read tool triggered the detector'); process.exit(1); }
  console.log(`SMOKE_OK execute.after handler threw findings for bad file, passed good file (via ${via})`);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
  if (fallbackDir) fs.rmSync(fallbackDir, { recursive: true, force: true });
  if (priorLedger === null) fs.rmSync(ledgerPath, { force: true }); else fs.writeFileSync(ledgerPath, priorLedger);
}
