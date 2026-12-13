#!/usr/bin/env node
/** Deterministic UI detector: four generic rules over UI source text.
 * House style: plain Node >=20 ESM, regex scans, no dependencies.
 * Rules cite their source; no external detector code is vendored.
 * CLI contract: findings to stderr as `file:line rule-id: fix`, exit 2
 * when findings exist, exit 0 otherwise. Hook modes never fail on a
 * malformed payload (fail-safe: exit 0, silent).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RULES = [
  {
    id: 'raw-value',
    source: 'Aporia RULES: aporia/tokens.json owns every colour and token value',
    fix: 'use a token reference (var(--...)) instead of a raw value',
  },
  {
    id: 'icon-button-name',
    source: 'Vercel web-interface-guidelines (MIT), Accessibility MUST: icon-only buttons have descriptive aria-label; Aporia RULES icon and label rules',
    fix: 'add aria-label to the icon-only button',
  },
  {
    id: 'zoom-disabled',
    source: 'Vercel web-interface-guidelines (MIT), Interaction NEVER: disable browser zoom (user-scalable=no, maximum-scale=1); Aporia COMPOSITION 200% zoom test',
    fix: 'remove user-scalable=no / maximum-scale=1 so zoom stays enabled',
  },
  {
    id: 'reduced-motion',
    source: 'Vercel web-interface-guidelines (MIT), Animation MUST: honor prefers-reduced-motion; Aporia RULES reduced-motion core rule',
    fix: 'add a prefers-reduced-motion variant or disable the animation',
  },
];
const byId = Object.fromEntries(RULES.map(r => [r.id, r]));

export const UI_EXTENSIONS = new Set(['.html', '.css', '.js', '.jsx', '.ts', '.tsx']);
const IGNORED_SEGMENTS = ['node_modules', 'site-output', 'dist'];
export const isUiFile = (p) => UI_EXTENSIONS.has(path.extname(p).toLowerCase());
export const isIgnored = (p) => p.split(/[\\/]/).some(seg => IGNORED_SEGMENTS.includes(seg));

const COLOR_PROPS = /^(?:color|background(?:-color)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|fill|stroke|text-decoration-color|caret-color|column-rule(?:-color)?)$/;
const camelColor = /^(?:backgroundColor|borderColor|color|fill|stroke|outlineColor)$/;
const SPACING_PROPS = /^(?:margin(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?|padding(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?|gap|row-gap|column-gap|inset(?:-(?:block|inline)(?:-(?:start|end))?)?|top|right|bottom|left)$/;
const camelSpacing = /^(?:margin(?:(?:Top|Right|Bottom|Left)|Block|Inline)?|padding(?:(?:Top|Right|Bottom|Left)|Block|Inline)?|gap|rowGap|columnGap|inset(?:Block|Inline)?|top|right|bottom|left)$/;
const RAW_COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^)]*\)/;
const RAW_PX = /-?\d+(?:\.\d+)?px\b/;
// property: value pairs, CSS (`gap: 12px;`, inline style) or JS style objects (`gap: '12px'`)
const PAIR = /([a-zA-Z-]+)\s*:\s*(["']?)([^;,"'}]+)\2/g;

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

export function detect(text, file) {
  const findings = [];
  const seen = new Set();
  const push = (index, rule) => {
    const key = `${index}|${rule}`;
    if (seen.has(key)) return;
    seen.add(key);
    findings.push({
      file, line: lineOf(text, index), rule,
      fix: byId[rule].fix, source: byId[rule].source,
    });
  };
  for (const m of text.matchAll(PAIR)) {
    const [, prop, , value] = m;
    // Strip simple var(--name) references: a raw token beside one still counts.
    const v = value.trim().replace(/var\(\s*--[\w-]+\s*\)/g, ' ');
    if (COLOR_PROPS.test(prop) || camelColor.test(prop)) {
      if (RAW_COLOR.test(v)) push(m.index, 'raw-value');
    } else if (SPACING_PROPS.test(prop) || camelSpacing.test(prop)) {
      if (RAW_PX.test(v)) push(m.index, 'raw-value');
    }
  }
  // Balanced scan: a [^)]* capture stops at rgb()/hsl() inside the fallback.
  // shortcut: parentheses inside comments or strings are counted, so a fallback after such a '(' is missed; upgrade to a comment/string-aware scan if real stylesheets hit it.
  for (const m of text.matchAll(/([a-zA-Z-]+)\s*:\s*var\(\s*--[\w-]+,/g)) {
    const [, prop] = m;
    const start = m.index + m[0].length;
    let depth = 1, end = start;
    while (end < text.length && depth > 0) {
      if (text[end] === '(') depth++;
      else if (text[end] === ')') depth--;
      if (depth > 0) end++;
    }
    if (depth !== 0) continue;
    const fallback = text.slice(start, end);
    if (COLOR_PROPS.test(prop) || camelColor.test(prop)) {
      if (RAW_COLOR.test(fallback)) push(m.index, 'raw-value');
    } else if (SPACING_PROPS.test(prop) || camelSpacing.test(prop)) {
      if (RAW_PX.test(fallback)) push(m.index, 'raw-value');
    }
  }
  // PAIR stops values at commas, so colour functions (rgb(1,2,3)) need their own scan.
  const COLOR_FN = /(?<![\w-])([a-zA-Z-]+)\s*:\s*["']?((?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^)]*\))/g;
  for (const m of text.matchAll(COLOR_FN)) {
    if (COLOR_PROPS.test(m[1]) || camelColor.test(m[1])) push(m.index, 'raw-value');
  }
  for (const m of text.matchAll(/<meta[^>]*name\s*=\s*["']viewport["'][^>]*>/gi)) {
    if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:\.0+)?(?![\d.])/i.test(m[0])) push(m.index, 'zoom-disabled');
  }
  for (const m of text.matchAll(/<button\b((?:=>|[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/button>/gi)) {
    const [, attrs, inner] = m;
    if (/aria-label|aria-labelledby|\btitle\s*=/i.test(attrs)) continue;
    const textContent = inner.replace(/<[^>]*>/g, '').trim();
    const named = /<img[^>]*\balt\s*=\s*\{?\s*["'][^"'\s][^"']*["']/i.test(inner)
      || /<(?:svg|img)[^>]*\b(?:aria-label|aria-labelledby|title)\s*=/i.test(inner)
      || /<svg[^>]*>[\s\S]*?<title>[^<]+<\/title>/i.test(inner);
    if (!textContent && !named) push(m.index, 'icon-button-name');
  }
  const motion = /\b(?:animation|transition)(?:-[\w-]+)?\s*:|@keyframes\b/.exec(text);
  if (motion && !text.includes('prefers-reduced-motion')) push(motion.index, 'reduced-motion');
  return findings.sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
}

export const formatFinding = (f) => `${f.file}:${f.line} ${f.rule}: ${f.fix}`;

// --- surface ledger -------------------------------------------------------
const SCHEMA_PATH = fileURLToPath(new URL('./surface-ledger.schema.json', import.meta.url));
let cachedSchema;
export function ledgerSchema() {
  cachedSchema ??= JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  return cachedSchema;
}

export function validateLedger(ledger) {
  const errors = [];
  const schema = ledgerSchema();
  if (typeof ledger !== 'object' || ledger === null || Array.isArray(ledger) || !Array.isArray(ledger.entries)) {
    return ['ledger must be an object with an entries array'];
  }
  for (const key of Object.keys(ledger)) {
    if (key !== 'entries') errors.push(`unknown top-level field ${key}`);
  }
  const entrySchema = schema.$defs.entry;
  const fields = entrySchema.required;
  const types = entrySchema.properties;
  const findingSchema = types.findings.items;
  ledger.entries.forEach((entry, i) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      errors.push(`entries[${i}] must be an object`);
      return;
    }
    for (const field of fields) {
      if (!(field in entry)) { errors.push(`entries[${i}] missing ${field}`); continue; }
      const value = entry[field];
      if (field === 'findings') continue;
      if (types[field]?.type === 'boolean' && typeof value !== 'boolean') {
        errors.push(`entries[${i}].${field} must be boolean`);
      } else if (types[field]?.type === 'string' && typeof value !== 'string') {
        errors.push(`entries[${i}].${field} must be string`);
      }
    }
    for (const key of Object.keys(entry)) {
      if (!(key in types)) errors.push(`entries[${i}] unknown field ${key}`);
    }
    if ('findings' in entry) {
      if (!Array.isArray(entry.findings)) {
        errors.push(`entries[${i}].findings must be an array`);
      } else {
        entry.findings.forEach((finding, j) => {
          const at = `entries[${i}].findings[${j}]`;
          if (typeof finding !== 'object' || finding === null || Array.isArray(finding)) {
            errors.push(`${at} must be an object`);
            return;
          }
          for (const field of findingSchema.required) {
            if (!(field in finding)) errors.push(`${at} missing ${field}`);
          }
          for (const key of Object.keys(finding)) {
            if (!(key in findingSchema.properties)) errors.push(`${at} unknown field ${key}`);
          }
          if ('file' in finding && typeof finding.file !== 'string') errors.push(`${at}.file must be string`);
          if ('rule' in finding && typeof finding.rule !== 'string') errors.push(`${at}.rule must be string`);
          if ('fix' in finding && typeof finding.fix !== 'string') errors.push(`${at}.fix must be string`);
          if ('line' in finding && (!Number.isInteger(finding.line) || finding.line < 1)) errors.push(`${at}.line must be an integer >= 1`);
        });
      }
    }
  });
  return errors;
}

export function upsertEntry(ledger, entry) {
  const entries = Array.isArray(ledger?.entries) ? ledger.entries.filter(e => e && typeof e === 'object' && !Array.isArray(e)) : [];
  const at = entries.findIndex(e => e.surface === entry.surface);
  if (at >= 0) entries[at] = { ...entries[at], ...entry };
  else entries.push(entry);
  return { entries };
}

export function markEntry(ledger, surface, mark, evidence) {
  // Review-gate marking: created entries start unmarked except the named
  // flag; existing entries keep the other flag, findings, and evidence
  // unless an evidence path is passed.
  if (mark !== 'captured' && mark !== 'reviewed') throw new Error(`unknown ledger mark: ${mark}`);
  const entries = Array.isArray(ledger?.entries) ? ledger.entries.filter(e => e && typeof e === 'object' && !Array.isArray(e)) : [];
  const apply = (existing) => {
    const entry = { ...existing, evidence: evidence ?? (typeof existing.evidence === 'string' ? existing.evidence : surface) };
    entry.captured = mark === 'captured' ? true : existing.captured;
    entry.reviewed = mark === 'reviewed' ? true : existing.reviewed;
    return entry;
  };
  let found = false;
  const marked = entries.map(e => {
    if (e.surface !== surface) return e;
    found = true;
    return apply(e);
  });
  if (!found) marked.push(apply({ surface, captured: false, reviewed: false, evidence: evidence ?? surface }));
  return { entries: marked };
}

const LOCK_WAIT_MS = 5000;
const LOCK_POLL_MS = 10;
const LOCK_STALE_MS = 5000;

export function lockIsStale(lockPath, stat) {
  if (Date.now() - stat.mtimeMs <= LOCK_STALE_MS) return false;
  const pid = Number(fs.readFileSync(lockPath, 'utf8').trim());
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) return true;
  try { process.kill(pid, 0); return false; } catch (error) {
    return error.code === 'ESRCH' || error.code === 'EINVAL';
  }
}

// Move the named lock aside, verify it is still the file the caller
// identified, then unlink the aside name. Renaming first means a successor's
// fresh lock at lockPath can never be unlinked by a stale check or a release
// that identified the previous lock file.
function removeLockFile(lockPath, ino, mtimeMs) {
  const asidePath = `${lockPath}.aside-${process.pid}-${crypto.randomUUID()}`;
  try { fs.renameSync(lockPath, asidePath); } catch { return false; }
  try {
    const aside = fs.lstatSync(asidePath);
    if (aside.ino === ino && (mtimeMs === undefined || aside.mtimeMs === mtimeMs)) {
      fs.unlinkSync(asidePath);
      return true;
    }
  } catch { /* fall through to restore */ }
  try { fs.linkSync(asidePath, lockPath); } catch { /* a new lock took the path */ }
  try { fs.unlinkSync(asidePath); } catch { /* ignore */ }
  return false;
}

function acquireLedgerLock(ledgerPath) {
  const lockPath = `${ledgerPath}.lock`;
  fs.mkdirSync(path.dirname(path.resolve(ledgerPath)), { recursive: true });
  const deadline = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    const tmpPath = `${lockPath}.tmp-${process.pid}-${crypto.randomUUID()}`;
    try {
      const fd = fs.openSync(tmpPath, 'wx');
      try {
        fs.writeSync(fd, `${process.pid}\n`);
        fs.linkSync(tmpPath, lockPath);
      } catch (error) {
        try { fs.closeSync(fd); } catch { /* ignore */ }
        try { fs.unlinkSync(tmpPath); } catch { /* ignore */ }
        throw error;
      }
      try { fs.unlinkSync(tmpPath); } catch { /* ignore */ }
      return { fd, lockPath };
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    let brokeStale = false;
    try {
      const stat = fs.statSync(lockPath);
      if (lockIsStale(lockPath, stat)) {
        const again = fs.statSync(lockPath);
        if (again.ino === stat.ino && again.mtimeMs === stat.mtimeMs) brokeStale = removeLockFile(lockPath, stat.ino, stat.mtimeMs);
      }
    } catch {
      // A dangling symlink can never be a held lock (holders create regular
      // files); break it once aged instead of polling to the deadline.
      try {
        const lst = fs.lstatSync(lockPath);
        if (lst.isSymbolicLink() && Date.now() - lst.mtimeMs > LOCK_STALE_MS) brokeStale = removeLockFile(lockPath, lst.ino, lst.mtimeMs);
      } catch { /* fall through to deadline and poll */ }
    }
    if (brokeStale) continue;
    if (Date.now() > deadline) {
      const error = new Error(`timed out waiting for ledger lock ${lockPath}`);
      error.code = 'LEDGER_LOCK_TIMEOUT';
      throw error;
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, LOCK_POLL_MS);
  }
}

function withLedgerLock(ledgerPath, write) {
  const { fd, lockPath } = acquireLedgerLock(ledgerPath);
  try { return write(); } finally {
    try {
      removeLockFile(lockPath, fs.fstatSync(fd).ino);
    } catch { /* ignore */ }
    try { fs.closeSync(fd); } catch { /* ignore */ }
  }
}

function readLedger(ledgerPath) {
  let ledger;
  try { ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8')); } catch { return { entries: [] }; }
  return { entries: Array.isArray(ledger?.entries) ? ledger.entries.filter(e => e && typeof e === 'object' && !Array.isArray(e)) : [] };
}

function writeLedger(ledgerPath, ledger) {
  fs.mkdirSync(path.dirname(path.resolve(ledgerPath)), { recursive: true });
  fs.writeFileSync(ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
}

function updateLedger(ledgerPath, scanned) {
  // scanned: [{surface, findings}] — hook consumption of the ledger.
  // Best-effort: a ledger write error never changes the hook exit code.
  try {
    withLedgerLock(ledgerPath, () => {
      let ledger = readLedger(ledgerPath);
      for (const { surface, findings } of scanned) {
        const entry = {
          surface, evidence: surface,
          findings: findings.map(({ file, line, rule, fix }) => ({ file, line, rule, fix })),
        };
        // New entries start captured/reviewed false; existing marks are preserved.
        const existing = (Array.isArray(ledger.entries) ? ledger.entries : []).find(e => e.surface === surface);
        Object.assign(entry, { captured: existing?.captured ?? false, reviewed: existing?.reviewed ?? false, evidence: existing?.evidence ?? surface });
        ledger = upsertEntry(ledger, entry);
      }
      writeLedger(ledgerPath, ledger);
    });
  } catch { /* fail-safe: findings are the contract, ledger is best-effort */ }
}

// --- CLI ------------------------------------------------------------------
function scanPaths(paths, ledgerPath) {
  const all = [];
  const scanned = [];
  for (const file of paths) {
    if (!isUiFile(file) || isIgnored(file) || !fs.existsSync(file)) continue;
    const findings = detect(fs.readFileSync(file, 'utf8'), file);
    all.push(...findings);
    if (ledgerPath) scanned.push({ surface: file, findings });
  }
  if (ledgerPath && scanned.length) updateLedger(ledgerPath, scanned);
  return all;
}

function readStdin() {
  try { return JSON.parse(fs.readFileSync(0, 'utf8')); } catch { return null; }
}

function hookPaths(payload, host) {
  if (!payload || typeof payload !== 'object') return [];
  const input = payload.tool_input ?? {};
  if (host === 'codex') {
    const fromField = input.file_path ?? input.path ?? payload.tool_response?.filePath;
    if (typeof fromField === 'string') return [fromField];
    const patch = typeof input.command === 'string' ? input.command : '';
    return [...patch.matchAll(/^\*\*\* (?:Add|Update) File:\s*(.+)$/gm)].map(m => m[1].trim());
  }
  const file = input.file_path ?? input.path ?? payload.tool_response?.filePath;
  return typeof file === 'string' ? [file] : [];
}

function writeMarking(ledgerPath, surface, mark, evidence) {
  // Explicit marking unlike the fail-safe hook path: a ledger that does
  // not validate after marking is a real error and nothing is written.
  try {
    return withLedgerLock(ledgerPath, () => {
      const marked = markEntry(readLedger(ledgerPath), surface, mark, evidence);
      const errors = validateLedger(marked);
      if (errors.length) {
        for (const error of errors) console.error(error);
        return 2;
      }
      writeLedger(ledgerPath, marked);
      return 0;
    });
  } catch (error) {
    if (error.code === 'LEDGER_LOCK_TIMEOUT') console.error(`cannot lock ledger ${ledgerPath}: ${error.message}`);
    else console.error(`cannot write ledger ${ledgerPath}: ${error.message}`);
    return 2;
  }
}

function main(argv) {
  const args = argv.slice(2);
  const flag = (name) => { const at = args.indexOf(name); return at >= 0 ? args[at + 1] : undefined; };
  const ledgerPath = flag('--ledger');
  let findings;
  if (args.includes('--mark')) {
    const mark = flag('--mark');
    const value = (name) => { const v = flag(name); return v && !v.startsWith('--') ? v : undefined; };
    const markLedger = value('--ledger');
    const surface = value('--surface');
    const evidence = flag('--evidence');
    if (!['captured', 'reviewed'].includes(mark) || !markLedger || !surface
      || (args.includes('--evidence') && (evidence === undefined || evidence.startsWith('--')))) {
      console.error('usage: ui-detector.mjs --mark captured|reviewed --ledger <path> --surface <path> [--evidence <path>]');
      return 2;
    }
    return writeMarking(markLedger, surface, mark, value('--evidence'));
  } else if (args.includes('--hook')) {
    findings = scanPaths(hookPaths(readStdin(), flag('--hook')), ledgerPath);
  } else if (args.includes('--files')) {
    findings = scanPaths(args.slice(args.indexOf('--files') + 1).filter(a => !a.startsWith('--')), ledgerPath);
  } else if (args.includes('--list-rules')) {
    for (const r of RULES) console.log(`${r.id} — ${r.source} — fix: ${r.fix}`);
    return 0;
  } else {
    console.error('usage: ui-detector.mjs --files <paths...> | --hook <claude-code|codex> [--ledger <path>] | --mark captured|reviewed --ledger <path> --surface <path> [--evidence <path>]');
    return 0;
  }
  for (const f of findings) console.error(formatFinding(f));
  return findings.length ? 2 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv));
}
