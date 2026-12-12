# UI detector adapters

Thin host adapters for the deterministic UI detector
(`scripts/ui-detector.mjs`). Each adapter runs the same CLI after a file
edit and feeds findings back through the host's post-tool channel:
Claude Code and Codex get exit code 2 with one `file:line rule: fix`
line per finding on stderr; the OpenCode plugin throws the same lines
as an `Error`. Output never needs interaction. No external detector code is vendored;
only Node builtins and the repo's own script run.

## Install

All adapters assume they run from the adopting repo root and that
`scripts/ui-detector.mjs` plus `scripts/surface-ledger.schema.json` sit
at that root. Copy or symlink both files there first.

- Claude Code: merge `claude-code/aporia-ui-detector.json` into
  `.claude/settings.json` (the snippet is a `hooks` object with a
  `PostToolUse` entry).
- Codex: merge `codex/aporia-ui-detector.json` into `hooks.json`.
  Codex reports edits as `apply_patch` patch text without a file path,
  so the detector parses the patch file headers and scans those files
  on disk.
- OpenCode: copy `opencode/aporia-ui-detector.ts` into your plugin
  directory (for example `.opencode/plugin/`). It registers an
  `execute.after` handler, extracts the edited file defensively from
  known input field names, runs the same CLI, and throws the findings
  as an `Error`. Confirmed live on OpenCode v2.5.1 (2026-12-13): a
  thrown `execute.after` error surfaces to the model as the tool
  call's error, with the findings as the error text; the file edit
  itself still lands. The handler logic is also exercised by
  `opencode/smoke.mjs`
  (`node adapters/opencode/smoke.mjs` from the repo root).

## Rules and attribution

The seed set is the minimum generic set: four rules, each traceable to
its source. Run `node scripts/ui-detector.mjs --list-rules` for the
same table from the CLI.

| Rule | Source | Fix |
| --- | --- | --- |
| `raw-value` | Aporia `aporia/RULES.md`: `aporia/tokens.json` owns every colour and token value (no Vercel rule covers raw values) | use a token reference (`var(--...)`) instead of a raw value |
| `icon-button-name` | Vercel web-interface-guidelines (MIT), Accessibility MUST: icon-only buttons have descriptive `aria-label`; Aporia `aporia/RULES.md` icon and label rules | add `aria-label` to the icon-only button |
| `zoom-disabled` | Vercel web-interface-guidelines (MIT), Interaction NEVER: disable browser zoom (`user-scalable=no`, `maximum-scale=1`); Aporia `docs/COMPOSITION.md` 200% zoom test | remove `user-scalable=no` / `maximum-scale=1` so zoom stays enabled |
| `reduced-motion` | Vercel web-interface-guidelines (MIT), Animation MUST: honor `prefers-reduced-motion`; Aporia `aporia/RULES.md` reduced-motion core rule | add a `prefers-reduced-motion` variant or disable the animation |

The raw-value rule is property-scoped: colour properties flag raw
colour values, spacing properties flag raw `px` values, and
`var(--...)` references always pass. Bare `px` outside spacing
properties (for example a 44px touch target) is not flagged.

## Excluded style-bound anti-patterns

Style-bound anti-patterns are excluded until devalued by the standards
and mode work. The excluded rows from `docs/ANTI-PATTERNS.md` are the
gradient/pill/shadow importance signals, uppercase mono paragraphs,
decorative numerals, and red fill. The four seeded rules above are
generic accessibility and token-discipline rules, not style rules.

## Surface ledger

Every hook invocation passes `--ledger surface-ledger.json`, so the
hook is a live consumer of the surface ledger
(`scripts/surface-ledger.schema.json`, see the ledger section in
`docs/STAGES.md`). After each edit the hook upserts one entry per
scanned surface: `surface`, `captured`, `reviewed`, `evidence`, and the
`findings` for that scan. The hook only records findings
(new entries start `captured`/`reviewed` false and existing marks
are preserved); marking is done by the stages through the same CLI:
`--mark captured` at evidence capture and `--mark reviewed` at
review, each with `--evidence <path>`. A ledger
write error never changes the hook exit code.
