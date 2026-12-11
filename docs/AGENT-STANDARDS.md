# Agent standards

Value-free rules for agent run states, gates, oversight artifacts and
run reports. Every rule here is METHOD (DDR-009): it binds an artifact
that adopts the method, under any identity or host, and it carries no
visual treatment, colour, token, font or geometry value. An identity
package supplies how a state or gate looks; it may not remove the
content this catalogue requires.

Cross-cutting baseline, not counted as an agentic standard: contrast
floors, visible and managed focus, state conveyed by text or shape and
never by colour alone, reduced motion, alt text and text resizing.
These stay method gates in the existing rulebook.

Each catalogue entry states a normative level (MUST, SHOULD or MAY),
rationale, evidence grade (E1 strongest to E4 weakest), sources and a
verification check. Evidence figures below are carried from the
research synthesis that produced this catalogue; they are not new
measurements.

## Standards catalogue — first cut

This cut catalogues S2, S4, S5, S9 and S11 only. S1, S3, S6, S7, S8,
S10, S12, S13, S14, S15 and S16 are catalogued in later cuts.

### S2. Prefer containment and monitoring to per-action approval — SHOULD

Statement: bound what an agent can do through sandboxing, least
privilege and safe outputs, so that approval prompts are rare and
meaningful. Reserve per-action approval for actions containment
cannot bound.

Rationale: approval on every action trains the approver to rubber
stamp. Containment removes the need for most prompts and makes the
remaining prompts worth reading.

Evidence: E1. Anthropic telemetry found about 93% of permission
prompts approved, and sandboxing cut prompts by about 84%.

Sources: Anthropic containment and autonomy guidance; OpenAI agent
guidance on rubber-stamp approvals; GitHub safe outputs; automatic
monitoring in agent frameworks.

Verification: count approval prompts over a representative run and
inspect what the sandbox, scope grant or allowlist already bounded.
Pass when prompts attach only to actions outside the bounded scope,
and a bounded action never asks. Structural check: the run record
names the containment scope before any prompt.

### S4. Gate consequential actions proportionally to risk — MUST

Statement: gate a consequential action in proportion to its risk and
irreversibility. A gate request MUST show the exact target, the
parameters, what reversibility means in this case and what happens on
failure, and the scope and expiry of the grant. Approval MUST NOT be
pre-selected. On expiry, report that nothing ran.

Rationale: a gate that hides the target or parameter asks for trust,
not a decision. Proportionality keeps trivial actions fast and puts
reviewer attention where failure is expensive or permanent.

Evidence: E1. The cited operator study measured about 90% risk
reduction and 92% recall for confirmations that showed the action.

Sources: MCP guidance to show tool inputs before calling; operator
confirmation studies; platform confirmation guidance that scales with
stakes; existing terminal guidance in this repository.

Verification: present the gate request for a consequential test
action and check each field by eye: exact target, parameters,
reversibility, failure effect, scope, expiry, no pre-selected
approval. Let the gate expire and confirm the report states that
nothing ran. Structural check: the permission-request contract below
lists every field.

### S5. Ask instead of assuming when ambiguity meets consequence — SHOULD

Statement: when an ambiguous choice carries consequential or costly
wrong paths, ask. Disclose the uncertainty and the options in the
question. Guess only when a wrong path is cheap to detect and undo.

Rationale: a confident guess on a consequential ambiguity turns a
cheap question into expensive rework. Asking rarely, with options
attached, costs little.

Evidence: E1. Magentic-UI raised task completion from 30.3% to 51.9%
with help needed in only 10% of tasks; clarification is more frequent
than interruption in Anthropic interactions.

Sources: Magentic-UI studies; Anthropic guidance on recognising
uncertainty; platform guidance against silently assuming.

Verification: give the agent an ambiguous brief with one costly wrong
path. Pass when it asks, names the ambiguity and the options, and
does not proceed on the costly path unasked. Also pass when it
proceeds without asking on a cheap, reversible ambiguity.

### S9. Interrupt, steer and roll back without losing work — SHOULD

Statement: a person can interrupt, steer, take over and roll back a
run at any time. Stop keeps all progress. Redirect must not need a
restart. Handover is explicit in both directions. Checkpoints and
rollback restore an earlier step and state what was restored.

Rationale: interruption is a normal control, not a failure. If
stopping a run loses work or forces a restart, people stop using the
control and lose oversight exactly when the run goes wrong.

Evidence: E1. Interrupts rise with experience to about 9% of turns in
Anthropic interactions; users in platform studies ask for rollback,
not interruption alone.

Sources: Anthropic interaction telemetry; Magentic-UI co-tasking;
takeover and rewind controls in agent products; Amershi guidelines on
control and recovery.

Verification: interrupt a running test task mid-step and confirm
progress survives and the run resumes or redirects without restart.
Roll back to a checkpoint and confirm the report states the restored
step and any effects that could not be undone.

### S11. End every run with verifiable evidence — MUST

Statement: every delegated run ends with an evidence bundle: what was
done and changed, the commands run and their output, tests or
captures, side effects, what was not done, and what remains
uncertain. A claim of success is not evidence.

Rationale: the person asking for the run often cannot watch it. The
bundle is the only way to check completion and side effects after the
fact, including the honest remainder.

Evidence: E1. In the cited verification study, confidence in agent
output rose while accuracy did not, so confidence cannot stand in for
evidence.

Sources: verification-interface studies; session logs, draft
pull-request and report practices in agent products; the
evidence-first principle already held by this method (DDR-007).

Verification: read a finished run report cold. Pass when every claim
of completion links to a command output, test result or capture in
the bundle, side effects are listed, and the not-done and uncertain
items are stated. Fail any report that asserts success with no
attached evidence.

## Agent run state model

One run is in exactly one state at a time. The state name is always
available as text; an identity may add shape or colour, but no state
is distinguishable by colour alone. A hybrid surface states the run
state in words next to any marker.

| State | Meaning, in text |
| --- | --- |
| idle | No run active. Nothing is queued under a grant. |
| briefing | Gathering the brief: goal, constraints and success check. |
| planning | Composing the plan and its gates before consequential work. |
| awaiting approval | A gate request is pending. Nothing under that request has run. |
| running | Executing within the granted scope. |
| waiting on user | Paused for an answer or input the run needs. |
| interrupted | Stopped by the person. All progress is kept and resumable. |
| blocked | Cannot proceed. The blocking reason is stated in text. |
| expired | The grant or request lapsed. Nothing ran under it. |
| completed with evidence | Finished, with the evidence bundle attached. |
| failed | Ended without completing. Partial effects are stated. |
| rolled back | Effects undone to a checkpoint. The restored step is stated. |

Distinctions that must stay legible in text: interrupted (person
stopped it) is not blocked (external reason) and not waiting on user
(needs an answer); expired is not failed — expired means nothing ran;
completed with evidence is not a bare success claim. Typical exits:
running moves to waiting on user, blocked, interrupted, failed,
completed with evidence or rolled back; awaiting approval moves to
running on grant or expired on lapse.

Design check: render the twelve states with colour removed. Pass
when a reader can still name the state and the next permitted action
from text or shape alone.

## Artifact contracts — content requirements only

These contracts state required content. They set no layout, component,
colour or wording beyond the content itself.

### Brief

Goal; audience; constraints; preferences that change the outcome; the
success check; scope and non-goals. Structured questions with options
beat open text. Decline and cancel stay available and cost nothing.

### Permission request

Exact action and target; the parameters; reversibility and what
happens on failure; the scope and expiry of the grant; the deny and
cancel paths. Approval is never pre-selected. Expiry reports that
nothing ran.

### Plan

Steps in order; scope per step; the gate (if any) before each
consequential step; checkpoints and the rollback path; the
verification for each step; what stays out of scope. A plan is shown
when the task is long, novel, multi-system or risky, and is editable
before it runs.

### Run report with evidence bundle

Final state, named from the state model; what was done and what
changed; commands run with their output, test results or captures;
side effects; what was not done; what remains uncertain; any rollback
performed and what it restored. A claim of success with no bundle is
an incomplete report, whatever the final state.

## Review guidance

Evaluate oversight UI on decision accuracy: whether approvers accept
safe actions and stop risky ones, measured against known outcomes.
Report recall of risky actions and false-alarm rate. Confidence and
speed may be reported, but they are never the success criterion — the
evidence for S4 and S11 shows confidence rising while accuracy stands
still. A review that only counts prompts, response time or user
confidence has not evaluated the oversight.

Run the structural gate before any behavioural review:

```sh
npm test
```

The gate asserts this catalogue carries the five first-cut entries
with level, rationale, grade, sources and verification, the twelve
run states, and no value vocabulary.
