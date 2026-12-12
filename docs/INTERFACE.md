# Interface

Arrange screens around task sequence and frequency. Put the action near its target. Give dense data a stable grid with explicit units and an identifiable row key. Use surfaces for persistent regions, temporary overlays and state changes.

| Pattern | Behavior |
| --- | --- |
| Navigation | Use anchors for destinations and buttons for commands. Keep the active destination marked and named. |
| Search and filters | Name the input, keep the current value visible and describe empty results. Maintain logical focus. |
| Data table | Retain headers, expose sorting state where available and keep overflow local to the table. |
| Dialog | Name the dialog and the decision, put initial focus on the least destructive action, keep the background inert, accept Escape, trap Tab and restore focus on close ([Modes](MODES.md) M6). |
| Selected row | Pair the changed ground with an edge, bracket or a label. Use a separate focus cue. |
| Error | Name what happened and the affected object. Provide a recovery action when one exists. |

## Posture

Posture is a value-free Interface attribute. It states how a surface is
attended to, so the right interaction rules apply. Posture governs
behavior only; an identity package decides how a posture looks and may
not remove the behavior here. Editorial has no posture.

| Posture | Behavior |
| --- | --- |
| Sovereign | The surface is primary workspace. The person works in it directly and attention stays with the task. |
| Transient | The surface appears for one bounded decision or message, then dismisses and returns attention to the prior context. |
| Auxiliary | The surface supports a sovereign surface. It does not own the primary task. |
| Daemonic (background) | A background run proceeds without continuous attention and interacts only through transient interruptions, such as approvals, questions and run reports. It follows transient design rules. |

Daemonic rules:

- Interact only through transient interruptions (S9). Do not require the
  person to watch the run or to keep a sovereign surface open.
- An approval uses gate contents, including the exact target, the parameters and
  what reversibility means in this case ([Agent standards](AGENT-STANDARDS.md)
  S4). Name the decision; do not pre-select approval.
- Keep the run status visible during the run, and name who holds
  authority for each action ([Modes](MODES.md) M11).
- End the run with a summary with evidence at completion: what was
  done and changed, the checks run, side effects, and what remains
  uncertain (S11). A claim of success is not evidence.

The surface brief declares a posture field: `posture`. The field is
required for a whole Interface surface and optional per region of a
hybrid artifact. Declare it in the brief only, never in product markup
([Modes](MODES.md) Declaration).

Use an ink primary action on Paper and the inverse on Ink. Reserve red for marked emphasis and functional states. Keep touch targets at least 44px and respect keyboard and reduced-motion preferences. Check loading, empty, invalid, selected, disabled and completed states where the workflow has them.

The [instrument](../references/interface/instrument/) foregrounds a single operating loop. The [dashboard](../references/interface/dense-dashboard/) foregrounds comparison and inspection.
