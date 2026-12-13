---
name: aporia-review
description: Review stage for Aporia. Rubric review with deterministic checks and rendered evidence compared against the surface brief.
---

# Aporia review stage

Job: check the artifact against its brief, with evidence.

Read first:

- The surface brief and its state list.
- The rendered evidence captured in the implement stage.

Do:

1. Compare each rendered state against the brief: task order,
   declared modes and posture, states covered.
2. Run the deterministic checks the repository provides. Record
   the exact command and result per check.
3. Apply the rubric: focus visible, state named in text not colour
   alone, narrow layout, long labels, reduced motion where the
   host supports it.
4. Mark each surface reviewed in the ledger, by the surface path as
   recorded by the hook:
   `node scripts/ui-detector.mjs --mark reviewed --surface <surface>
   --evidence <path> --ledger surface-ledger.json`, with the
   evidence path a finding refers to.

Write: review findings in the plan. One finding per line: rubric
item, surface, evidence path, required change. Blockers first.

Load only when needed: `docs/ANTI-PATTERNS.md` when a finding
needs a named failure, the review guidance in
`docs/AGENT-STANDARDS.md` for run evidence, `docs/QA.md` for host
checks.

Done when: every surface is reviewed against evidence, and every
finding names the change it requires.
