# Stages and design records

Aporia runs as five stages. Each stage has one short skill; long
references load only when the stage needs them. Stage skills carry no
identity values: an identity package supplies the look, and the method
supplies the job, the records and the checks.

## Stage model

| Stage | Job | Writes |
| --- | --- | --- |
| Research | Reuse scan: read the Tier 1 records, inventory existing surfaces and identity sources, and name what can be reused before anything new is designed. | Reuse scan in the plan research record |
| Plan | Surface brief for each surface: audience, primary task, artifact mode classified from the task — reading to learn or do versus operating; dense structured work versus short query; frequency; medium; audience (M9 in `docs/MODES.md`; mode required for every surface, posture required for a whole Interface surface and optional per region), identity pointer, states and evidence to capture. | Surface brief (Tier 2) |
| Implement | Reuse first, then build, then render the artifact and look at the rendered result. | Rendered evidence (Tier 2) |
| Review | Rubric: deterministic checks, the anti-pattern catalogue, and comparison of rendered evidence against the surface brief. | Review findings (Tier 2) |
| Learn | Corrections become rules: promote a recurring correction to a Tier 1 record; a one-off correction stays in the task record. | Tier 1 decision record or `PRODUCT.md` update |

The stage skills live in `packages/agent-skill/skills/`:
`aporia-research`, `aporia-plan`, `aporia-implement`, `aporia-review`
and `aporia-learn`. Each skill names the long references that stage
loads, and no other stage loads them by default.

## Tier 1 — durable records in the repository

Tier 1 records persist across tasks. A stage reads them before it
acts and writes them only through the stage that owns them.

### `PRODUCT.md`

Product truth, read and written in place, with these fields:

- Users: who uses the product and what each group is trying to do.
- Purpose: what the product is for, in one statement.
- Positioning: what the product is against, and what it must not become.
- Operating context: where and how it is used.
- Constraints: hard limits from platform, brand, law or resources.
- Brand commitments: promises the product must keep in every surface.
- Principles: standing rules that resolve trade-offs.
- Accessibility: the accessibility commitment and its level.

### Identity source pointer

`PRODUCT.md` names exactly one identity source pointer:

`DESIGN.md` (per project), a token source, a component registry,
Lacuna, or none. None is recorded as `DESIGN-TBD` until an identity
is chosen. While the pointer is `DESIGN-TBD`, stage skills state
that the look is undecided and invent no identity values.

### Durable design decisions

One record per decision in `docs/design-decisions/`. Each record
states status, context, decision and consequences. A superseded
record is amended by a new record that names the one it replaces;
history is never rewritten. Aporia's own method decisions are the
DDR records in `docs/decisions/`; adopting projects keep their
product decisions in `docs/design-decisions/`.

## Tier 2 — per task records in the plan

Tier 2 records belong to one task and die with it, unless the learn
stage promotes them to Tier 1.

- Surface brief: one per surface. Fields: surface, audience, primary task,
  artifact mode with the classifier criteria behind it (required for every surface;
  see M9 in [Modes](MODES.md)), posture (required for a whole Interface surface,
  optional per region of a hybrid, not applicable to Editorial; see the posture
  field in [Interface](INTERFACE.md)), identity pointer, states to cover, evidence
  to capture. Declared in the brief only, never in product markup.
- Rendered evidence: the captured output for a state, with its path
  and how it was captured. Evidence supports a claim in review; a
  claim alone is not evidence.
- Review findings: rubric result per item, with the finding and the
  surface it belongs to.
- Task decisions: the plan decision record entries for this task.
  Design entries carry a `design` marker so the learn stage can find
  the ones to promote.

## Surface ledger

One entry per surface, with fields: surface, captured, reviewed and
evidence path, plus the findings of the last detector scan. The ledger
format is JSON, schema validated against
`scripts/surface-ledger.schema.json`.

The ledger is built. The PostToolUse hook consumes it first: every
hook run passes `--ledger surface-ledger.json` and the hook upserts one
entry per scanned surface with that scan's findings. The hook itself
only records findings. Marking is the stages' job, through the
detector's `--mark` mode: the implement stage marks a surface captured
once rendered evidence is taken, and the review gate marks it reviewed
once reviewed, each with its evidence path. Until a surface has a
ledger entry, the surface brief carries its Markdown state list
(surface, captured, reviewed, evidence path) as the projection of the
ledger, not the record.

## Value-free boundary

Stage model text states jobs and records only. It names no colours,
typefaces, sizes, spacing, role names or theme values. A skill that
needs a value loads the identity source the Tier 1 pointer names, or
records `DESIGN-TBD` when there is none.
