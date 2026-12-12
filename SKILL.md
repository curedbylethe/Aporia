---
name: aporia-design
description: Aporia design method, run as five stage-scoped skills. Start at the stage the task is in.
---

# Aporia design method

Read [AGENTS.md](AGENTS.md) for the repository workflow and
[docs/STAGES.md](docs/STAGES.md) for the stage model and the
two record tiers. The method runs as one short skill per stage in
`packages/agent-skill/skills/`: `aporia-research`, `aporia-plan`,
`aporia-implement`, `aporia-review` and `aporia-learn`. Load the
skill for the current stage only; each skill names the long
references its stage loads.

Stage skills carry no identity values. Values come from the
identity source named in the repository Tier 1 records.

For installation outside the repository, see
[the portable package](packages/agent-skill/).
