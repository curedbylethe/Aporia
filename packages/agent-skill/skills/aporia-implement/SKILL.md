---
name: aporia-implement
description: Implement stage for Aporia. Reuse first, build, then render the artifact and look at the rendered result.
---

# Aporia implement stage

Job: build from the brief, reusing first, then look at the result.

Read first:

- The surface brief for the surface being built.
- The identity source the Tier 1 pointer names. When it is
  `DESIGN-TBD`, state that the look is undecided; invent no values.

Do:

1. Reuse the existing surface, pattern or record the research scan
   named. Change it only where the brief requires.
2. Build in reading or operating order. Keep evidence near its
   claim and controls near their object.
3. Render the artifact and look at the rendered output, in every
   state the brief names. Fix what the look shows before review.
4. Record any host substitution the build forced, with its reason.

Write: rendered evidence per state in the plan, with path and how
each capture was made. Mark each captured surface in the ledger, by the
surface path as recorded by the hook:
`node scripts/ui-detector.mjs --mark captured --surface <surface>
--evidence <path> --ledger surface-ledger.json`. Update the brief
state list to match.

Load only when needed: the guide for the artifact mode in the
brief, and one reference with the same task. Load the identity
source only for values the brief needs.

Done when: every brief state is rendered, looked at, and captured.
