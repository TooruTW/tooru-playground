# dola-intake Provenance

**Retired:** 2026-08-04

`dola-intake` was a directly user-invoked skill (`/dola-intake`) aimed at the
PM persona, for turning a vague or cross-domain requirement into a Design
Control Packet before handing it to `/dola`. It was retired by an explicit
maintainer decision, not because it was dead code — `docs/team-onboarding.md`
had documented it as a real PM entry point, and it was one of the 14 skills
in the routing eval case bank (`e2e/eval/routing/`).

## What changed alongside this retirement

- Removed from `.github/skills/` (this `SKILL.md` is kept here as history
  only — it is not an executable skill).
- Removed from `.github/skills/README.md`'s skill index.
- Removed from `docs/team-onboarding.md`'s PM example commands (PMs now use
  the remaining `/dola` example for the same intake need).
- Removed from the routing eval's frozen fixtures
  (`e2e/eval/routing/cases.json`, `answer-key.json`): the `dola-intake` <->
  `openspec-explore` confusable pair (`dola-01`, `dola-02`, `dola-03`,
  `ose-03`) was dropped entirely, since "route to dola-intake" is no longer
  an answerable outcome. `openspec-explore` now has 2 cases instead of 3.
  `baseline.json` was re-graded against the trimmed 38-case key.
- `e2e/eval/routing/runs/round3-juror-output-*.json` (the archived juror
  answers from the run that happened just before this retirement) still
  contain answers for the removed case ids — left as-is, since those files
  are a historical run record, not the live fixture; `grade.mjs` only reads
  ids present in the current `answer-key.json` and ignores the rest.
- `adjudications/A.json` and `B.json` were left untouched: they are
  provenance for how the answer key was originally built and are not
  expected to track later retirements.

## Boundary

- Not an executable skill. Nothing should load or route to this file.
- If ever revisited, treat this as a historical reference for what the
  original input/output contract looked like, not as something to
  resurrect as-is — `dola-lite` has since become the project's actual
  low-cost intake entry point for the *internal* routing flow, and would
  need to be reconciled with this skill's PM-facing framing before
  reintroducing it.
