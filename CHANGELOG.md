# Changelog

## Unreleased

- Confirmed live on OpenCode v2.5.1 (2026-12-13) that a thrown `execute.after` error surfaces to the model as the tool call's error with the detector findings as the error text; a clean write completes with no error, and the edit lands either way. The OpenCode adapter, its smoke harness header, `adapters/README.md` and DDR-016 now record the confirmed result instead of unverified. No fallback needed.

- Added `--mark` mode to the detector (`--mark captured|reviewed --surface <path> --evidence <path> --ledger <path>`): the implement stage marks a surface captured once rendered evidence is taken, and the review stage marks it reviewed. Invalid marks and missing flags exit non-zero and write nothing. This closes the surface-ledger marking follow-up recorded in DDR-016.

- Added a deterministic UI detector (`scripts/ui-detector.mjs`) with four generic rules (`raw-value`, `icon-button-name`, `zoom-disabled`, `reduced-motion`), each attributed to Aporia `RULES.md` or Vercel web-interface-guidelines (MIT); style-bound anti-patterns stay excluded until devalued. PostToolUse adapters for Claude Code and Codex feed findings back via exit code 2; the OpenCode `execute.after` plugin throws them. The JSON surface ledger is now built (schema `scripts/surface-ledger.schema.json`): the hook upserts entries via `--ledger surface-ledger.json`; marking captured/reviewed is via the detector's `--mark` mode (see above). Recorded DDR-016. OpenCode host surfacing of thrown findings was confirmed live later (see the first entry above).

- Added an artifact-mode classifier to plan-stage guidance (M9 in `docs/MODES.md`, restated in `docs/STAGES.md`, the plan skill and `AGENTS.md` step 2): reading to learn or do versus operating, structured dense work versus a short query, frequency, medium and audience; minimum sufficient interaction breaks ties. The surface brief now requires mode for every surface and posture for a whole Interface surface (optional per region, not applicable to Editorial), declared in the brief only, never in product markup. The classifier stays Editorial/Interface only until eval data exists. Recorded DDR-015. No JSON surface ledger built there; the brief state list stayed Markdown until DDR-016.

- Defined the five-stage model and two-tier design records (`docs/STAGES.md`, DDR-014): research reuse scan, plan surface brief, implement reuse-first with render-and-look, review rubric with deterministic checks and screenshots, learn corrections-become-rules. Tier 1 is `PRODUCT.md`, one identity source pointer (`DESIGN-TBD` when none), and one design-decision record per decision in `docs/design-decisions/`; Tier 2 is the surface brief, rendered evidence, review findings and marked task decisions in the plan. The JSON surface ledger was specified only at that point, to be built when a hook or review gate consumed it (since built, DDR-016). Replaced the single portable skill with five stage-scoped, value-free skills under `packages/agent-skill/skills/`.

- Renamed Paper and Ink modes to editions (Lacuna presentation): prose, decision records, build identifiers and the resolved contrast and exemption keys now say edition, with values unchanged. `data-theme` stays a presentation selector, not a mode declaration. Recorded DDR-013 and updated DDR-008.

- Defined posture as a value-free Interface attribute (`docs/INTERFACE.md`): sovereign, transient, auxiliary and daemonic (background), with daemonic rules for background runs (transient interruptions only, gate contents on approval, visible status, summary with evidence) and a surface-brief posture field required for a whole Interface surface and optional per region.

- Recorded DDR-012: posture values extend DDR-011; Editorial gains no posture and stays unsplit until eval data decides otherwise.

- Added a value-free four-layer mode chapter (`docs/MODES.md`, principles M1 to M11) covering input, blocking, control and artifact modes, with the terminal and dialog rules folded in, the declaration rule (surface brief in the plan, never product markup), and explicit prohibitions on silent transitions, overloaded inputs and instruction-only enforcement.

- Recorded DDR-011: the four-layer mode model extends DDR-002. Mode is declared in the surface brief, region posture is optional, and vocabulary stays provisional until eval data decides otherwise.

- Recorded DDR-010: Lacuna lineage includes Cold War era terminals and early Lenin era propaganda posters alongside the archival documentary sources, and its square geometry and palette styling are intentional. Aligned `docs/PHILOSOPHY.md` with the record.

- Added a generated `DESIGN.md` export from `aporia/tokens.json`, covering the semantic Paper and Ink colors, typography, spacing, shape, and motion with prose rationale. The export is rebuilt on every build and checked for drift with `npm run check:drift`.

- Added a value-free agent standards catalogue (first cut) and agent run state model: containment, risk-proportional gates, ask-versus-assume, interrupt and rollback, and evidence bundles, with content-only artifact contracts.

- Recorded DDR-009: Aporia is the method, Lacuna is the first identity package. Defined the two-axis scope tags (METHOD/EDIT/UI/PLATFORM and IDENTITY/LACUNA) that supersede CORE for new proposals.

## 0.2.0 · 2026-11-28

- Documented the design philosophy, mode selection, composition and accessibility.
- Added a canonical typography ramp and reconciled digital reading, print and host substitutions.
- Applied semantic syntax coloring to the Lacuna comparison using one shared TypeScript fixture.
- Added runnable references, capture provenance, a static design-system site and a portable agent workflow.
- Replaced token-count assertions with schema, parity and role coverage checks.

## 0.1.0

- Introduced the canonical Aporia token pipeline, browser specimens and the Lacuna theme adapters.
