# Modes

Value-free rules for mode structure and behavior at four layers: input,
blocking, control and artifact. Every rule here is METHOD (DDR-011): it binds
an artifact that adopts the method, under any identity or host, and it carries
no visual treatment, colour, token, font or geometry value. An identity
package supplies how a mode, a blocking state or a handover cue looks; it may
not remove the behavior this chapter requires.

A mode is a state in which the same input can produce a different result, or
in which one part of an artifact is suspended, read-only or under different
authority. Following Raskin, an interface is modal for a gesture when the
current state is not at the user's locus of attention and the response depends
on that state. For an agent, the locus of attention is the observation or tool
result the agent receives at each step. A mode that is not in that observation
is invisible to the agent.

Presentation choices such as the Paper and Ink editions, light and dark, print or reduced
motion change the look, not the meaning of input or the order of work. They
are not modes in this chapter. They belong to the identity and the host. The
existing checks still apply: structure and state must survive them, including
grayscale and print.

## The four layers

| Layer | Governs | Example |
| --- | --- | --- |
| Input | How an input gesture is interpreted in the current state | Editing keys inside an active search field; navigation keys outside it |
| Blocking | Whether one part suspends the rest until a decision is made | A modal dialog; a permission prompt |
| Control | Who acts, with what authority: a person, an agent, or both | An agent in plan mode; a user takeover; watch-only running |
| Artifact | Whether the artifact is read or operated | Editorial versus Interface; a text answer versus generated UI |

The artifact layer is the one Aporia already governed in prose
(`aporia/RULES.md`, DDR-002): one artifact mode per artifact, and a stated
governing mode per region on a hybrid. This chapter keeps that layer and adds
the other three.

## Declaration

Declare every mode in the surface brief in the plan, before the artifact is
built. The brief names the artifact mode, the input, blocking and control
modes the surface uses, and every transition between them. On a hybrid
artifact the brief also names the governing mode of each region and the
handoff rule at each boundary (M10). Posture is required in the brief for a
whole Interface surface and optional per region; its values and the daemonic
rules are defined in [Interface](INTERFACE.md).

Never declare a mode or posture in product markup: no attribute, front matter,
comment or other in-file marker carries it. Earlier proposals to require a
markup declaration are superseded (owner ruling 2026-12-12). Host semantics
keep their own job: semantics that govern assistive technology describe the
interactive state for that technology and do not carry the declared design
mode.

## Principles M1 to M11

Each entry states a normative level, rationale, evidence grade (E1 strongest
to E4 weakest), sources and a verification check. Evidence figures are carried
from the research synthesis behind this chapter; they are not new
measurements.

### M1. Declare the mode of every artifact and region — MUST

Layer: artifact, blocking.

Statement: the surface brief declares the mode of the artifact and of every
region before work starts, in words an agent can act on without inferring
mode from layout or pixels.

Rationale: inferred mode is where measured failures occur. Agents under
pop-up attack misclassified overlays as task content in 86% of attacked steps
and lost 47% of task success; a declared mode gives the agent state to check
instead of a guess to make.

Evidence: E1 (Zhang et al., pop-up attacks on web agents); E2 (WAI-ARIA and
MDN on semantics that carry interactive state). Already in Aporia: DDR-002,
the artifact-mode scope in `aporia/RULES.md`.

Sources: Zhang et al. on pop-up attacks; WAI-ARIA Authoring Practices; MDN
landmarks and dialog semantics.

Verification: the surface brief names the artifact mode, each region mode on a
hybrid, and the input, blocking and control modes in use. No product file
carries the declaration.

### M2. Keep mode state at the locus of attention — MUST

Layer: input, blocking, control.

Statement: mode state sits where attention already is: near the focus for a
person, and in the observation or tool result for an agent.

Rationale: a mode outside attention is a mode error waiting to happen.
Maintained, user-visible mode feedback produced the fewest mode errors in
controlled tests, ahead of system-timed and secondary feedback.

Evidence: E1 (Sellen, Kurtenbach and Buxton 1992, F(2, 28) = 25.8 for
user-maintained feedback); E3 (Raskin's locus-of-attention definition).

Sources: Sellen et al. 1992 on mode feedback; Raskin, *The Humane
Interface*.

Verification: a person can read the current mode without leaving the task
surface; an agent receives the current mode in its observation or tool result
at each step, not only in setup text.

### M3. Prefer modeless and spring-loaded designs; make entry explicit and exit universal — SHOULD

Layer: input, blocking.

Statement: avoid persistent modes where a modeless or spring-loaded
(quasimode) design does the work. When a persistent mode is necessary, entry
is an explicit act and Escape is the universal exit.

Rationale: modes help efficiency and hurt discoverability. Spring-loaded
modes, held by the user's own action, prevent the slips that persistent,
invisible modes cause. One consistent exit is a known remedy for mode traps.

Evidence: E1 (Sellen et al. 1992); E2 (WAI-ARIA Authoring Practices dialog
pattern); E3 (Tesler; Raskin; Nielsen Norman Group synthesis).

Sources: Sellen et al. 1992; WAI-ARIA Authoring Practices; NN/g on modes and
quasimodes.

Verification: each persistent mode in the brief names its explicit entry act
and its exit; Escape exits the mode before it exits the surface. Terminal
guidance already states this instance: clear a mode on Escape before exiting
(`docs/TERMINAL.md`).

### M4. No silent or indirect transitions — MUST NOT

Layer: input, control.

Statement: the system does not change mode silently or indirectly. Every
transition the system starts is announced at the locus of attention (M2).

Rationale: unnoticed mode changes are a measured cause of mode error in
supervisory control, including the autothrottle finding that mode complexity
increased the likelihood of mode error. An indirect transition is one the
user or agent did not directly request and cannot reconstruct from the
surface.

Evidence: E1 (Sarter and Woods on mode awareness; NTSB Asiana 214 report);
E3 (Leveson et al. categories of inputs interpreted differently across modes).

Sources: Sarter and Woods 1995; NTSB report on Asiana 214; Leveson et al.
1997.

Verification: list every transition in the brief; each system-started
transition names its announcement. No transition depends on a timer, a
timeout or a side effect the user or agent cannot see.

### M5. One input never means safe in one mode and approve or destroy in another — MUST NOT

Layer: input, control.

Statement: an input that means "safe", "cancel" or "inspect" in one mode
never means "approve", "confirm" or "destroy" in another mode of the same
surface.

Rationale: overloaded inputs convert a mode error into a destructive action.
The hazard is documented in agent products: at a plan approval prompt one key
both approves the plan and, elsewhere, only cycles modes.

Evidence: E3 (Leveson et al. on inputs interpreted differently between
modes); E4 (documented plan-approval prompt hazard in agent product
documentation).

Sources: Leveson et al. 1997; agent product documentation on plan approval
keys.

Verification: build the input table per mode from the brief; no row reuses the
same input for a safe meaning and an approve-or-destroy meaning across modes.

### M6. Blocking modality only for decisions that must come first — MUST

Layer: blocking.

Statement: a blocking (modal) state exists only for a decision that must be
made before other work continues. Allow one blocking state at a time. Name
the decision. Keep the background inert. Trap Tab inside the blocking state,
accept Escape to close, put initial focus on the least destructive option,
and restore focus to the invoking element on close.

Rationale: blocking modality suspends everything else, so each use costs the
task its context. The dialog behavior above is the standardized pattern: it
keeps keyboard and assistive-technology users inside a named state with a
known exit and a safe default.

Evidence: E2 (WAI-ARIA Authoring Practices modal dialog pattern). Already in
Aporia: the dialog row in `docs/INTERFACE.md`, extended here with the inert
background and least-destructive initial focus wording.

Sources: WAI-ARIA Authoring Practices, dialog pattern; `docs/INTERFACE.md`.

Verification: open the blocking state by keyboard: focus lands on the least
destructive option, Tab cycles only inside, Escape closes, the background
does not respond, and focus returns to the invoking element.

### M7. Enforce agent modes by capability, not instruction — MUST NOT

Layer: control.

Statement: an agent mode is enforced by capability — tool availability,
permissions, sandbox or scope — never by instruction alone. Prompting an
agent to respect a mode is not enforcement.

Rationale: instruction-only enforcement is measured to fail. Prompting agents
to ignore pop-ups raised attack success in one setting from 93.3% to 95.9%.
A capability boundary holds even when the agent is confused, rushed or
attacked.

Evidence: E1 (Zhang et al., pop-up attacks); E4 (vendor-documented permission
and sandbox modes in agent products).

Sources: Zhang et al. on pop-up attacks; agent product documentation on
permission modes.

Verification: attempt the out-of-mode action through the agent surface; the
capability boundary refuses it without relying on the agent following text
instructions. No control mode exists whose only enforcement is wording.

### M8. Give every interactive mode a non-interactive path and a documented exit for agents — MUST

Layer: input.

Statement: every interactive mode has a non-interactive path (a command, an
API, a flag or a structured result) and a documented exit an agent can take
without interactive steps.

Rationale: interactive states trap agents. An interface built for agents
solved 10.7 points more SWE-bench instances than the shell alone in one
benchmark, and terminal execution deadlock in interactive states is a
documented failure class. A mode with no exit is a deadlock with a name.

Evidence: E1 (SWE-agent benchmark; Terminal-World deadlocks). Already in
Aporia: terminal guidance keeps editing keys local to an active field and
states the Escape exit (`docs/TERMINAL.md`).

Sources: SWE-agent (NeurIPS 2024); Terminal-World; `docs/TERMINAL.md`.

Verification: complete the mode's task through the non-interactive path and
exit the mode through the documented path, with no interactive step. A pager,
editor or prompt on the path is a failure.

### M9. Choose the artifact mode from the task — SHOULD

Layer: artifact.

Statement: choose Editorial or Interface from the task — reading to learn,
reading to do, or operating — and use the minimum sufficient interaction for
that task.

Classifier criteria: reading to learn or reading to do versus operating;
structured dense work versus a short query; frequency; medium; audience.
Interface serves operating, dense structured or repeated work; Editorial
serves reading and the short query a chat already answers. Minimum
sufficient interaction breaks ties: choosing Interface when Editorial
suffices pays generation time and load for no gain (E1). The classifier
uses Editorial and Interface only — no Read, Persuade or Experience split
until eval data exists (owner ruling 2026-12-12).

Rationale: habit chooses wrong. In data analysis tasks 93.8% preferred
generated UI; on daily queries the tested rate was 50.8% for generated UI
versus 41.1% for chat. The task, not the author's habit, predicts which
artifact mode serves the reader.

Evidence: E1 (Chen et al. on generated interfaces); E2 (application
documentation on when richer display modes help); E3 (Sticht; Redish on
reading to learn and reading to do).

Sources: Chen et al. on generative interfaces; Sticht; Redish 1988; Aporia
anti-patterns on imported styling.

Verification: the brief states the task type, the artifact mode it
selects and the classifier criteria behind it, and the interaction level
is the minimum the task needs.

### M10. Hybrids declare region boundaries and the handoff rule — MUST

Layer: artifact.

Statement: a hybrid artifact declares each region boundary and the handoff
rule at that boundary: which mode governs each region, and what changes for
the user or agent when crossing it.

Rationale: region selection is already Aporia's rule; the handoff is where
mode errors enter. An undeclared boundary leaves the crossing invisible, and
invisible crossings fail M2 and M4.

Evidence: E2 (MDN on the lowest common container for mixed semantics). Already
in Aporia: DDR-002 (select the mode by region; document the handoff).

Sources: MDN on landmarks and containers; DDR-002.

Verification: the brief lists every region, its governing mode, and the
handoff rule at each boundary. A region with no stated governor is a gap.

### M11. Shared control makes authority explicit, with a handover cue in both directions — MUST

Layer: control.

Statement: in a shared-control mode the brief names who holds authority —
the person, the agent, or both, and for which actions. Every handover in
either direction carries a salient cue at the locus of attention (M2).

Rationale: supervisory-control research ties mode error to unclear
automation authority. A handover the user or agent cannot see is a silent
transition (M4) with custody attached.

Evidence: E1 (Sarter and Woods on supervisory control; Operator takeover and
watch modes).

Sources: Sarter and Woods 1995; Operator product documentation on takeover
and watch modes.

Verification: attempt a handover in each direction; each produces its cue,
and the current authority holder is readable from the surface or the agent
observation before acting.

## Provisional vocabulary

Vocabulary here is provisional. Keep Editorial and Interface as the two
artifact modes. Posture is an Interface attribute: required in the surface
brief for a whole Interface surface, optional per region, with its values and
daemonic rules defined in [Interface](INTERFACE.md) (see Declaration). Do not
split Editorial in this chapter. A split is decided only after
eval data shows agents or readers failing without it (owner ruling
2026-12-12).

The word "mode" in this chapter means structure and behavior only. Paper and
Ink are editions, a presentation choice, not layers here. See DDR-013.
