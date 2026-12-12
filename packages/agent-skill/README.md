# Install the portable Aporia workflow

From the repository root, run `npm run package:skill`. It writes
the `aporia-design/` folder under `packages/agent-skill/dist/`
with the five stage skills under `skills/`, the license, the
guides, and the generated CSS. Copy each `skills/aporia-*/`
folder into the project's skill directory using the path supported
by the target agent, and keep the shared `docs/` folder beside
them: stage skills load a long reference from it only when their
stage needs it.

| Agent | Typical project directory |
| --- | --- |
| Codex | `.agents/skills/` |
| Claude Code | `.claude/skills/` |
| OpenCode | `.opencode/skills/` |

For any agent that reads Markdown instructions, point it at the
repository's `AGENTS.md` or the portable `DESIGN.md`. Request the
stage skill for the stage the task is in, and include the intended
audience, artifact and task in the prompt.
