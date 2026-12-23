# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches spec.md:** the change does what that document and the relevant area files in `docs/specs/` say, with nothing missing and nothing extra.
- **Matches docs/STANDARDS.md:** check the change against `docs/STANDARDS.md` too, and report anything the change does that the standards say should not be done (or fail to do that they require).

Any code that `docs/spec.md` or the area files in `docs/specs/` do not describe is a finding: report it under Bugs or Matches spec.md, whichever fits, and say what the spec leaves out. Unexplained behavior is the thing to catch, not to assume away.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.