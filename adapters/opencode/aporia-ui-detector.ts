// Opt-in OpenCode plugin: after a tool executes, run the deterministic UI
// detector on the edited file and throw its findings as an Error.
// Best-effort surfacing: whether OpenCode shows a thrown execute.after
// error to the model is unverified on current builds (see docs/decisions/016.md).
// The file intentionally uses no TypeScript-only syntax so the smoke
// harness can import it under bun or Node type-stripping.

export function editedFiles(event) {
  const input = event?.input ?? event?.args ?? {};
  const direct = [input?.file_path, input?.path, input?.filePath, event?.file_path, event?.filePath];
  for (const value of direct) {
    if (typeof value === "string" && value) return [value];
  }
  const patch = [input?.patch, input?.command, event?.patch].find(v => typeof v === "string");
  if (patch) {
    return [...patch.matchAll(/^\*\*\* (?:Add|Update) File:\s*(.+)$/gm)].map(m => m[1].trim());
  }
  return [];
}

const WRITE_TOOLS = new Set(["write", "edit", "multiedit", "patch", "apply_patch"]);

export async function handleAfter(event) {
  if (event?.tool && !WRITE_TOOLS.has(String(event.tool).toLowerCase())) return;
  const files = editedFiles(event);
  if (!files.length) return;
  const { spawnSync } = await import("node:child_process");
  const result = spawnSync(
    "node",
    ["scripts/ui-detector.mjs", "--ledger", "surface-ledger.json", "--files", ...files],
    { encoding: "utf8" },
  );
  const findings = (result.stderr ?? "").trim();
  if (result.status === 2 && findings) throw new Error(findings);
}

export default {
  id: "aporia-ui-detector",
  async setup(ctx) {
    ctx.tool.hook("execute.after", async (event) => {
      await handleAfter(event);
    });
  },
};
