# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. Pay special attention to schema changes: a new column must be written by the code that owns it, not just added to the model, and tests must exercise the write path.
3. Remove anything out of date.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.

Every check added here must be green (`npm run check` exit 0) before the change merges; if a new check flags pre-existing code, the person fixing the code clears it before merge.