### 2.3 Rules

**Stages and probability**

- Usual probabilities, fixed: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
- A deal can change stage on the board, on its own page or in the edit form. All three do the same:
  1. Set the probability to the new stage's usual one.
  2. Record a stage change, shown as "Moved from Proposal to Negotiation".
  3. If the new stage is Won or Lost, set the close date to today.
  4. If the new stage is Won and the main contact exists and is not a Customer, make them a Customer.
- In the edit form, changing the stage fills in the new stage's probability. The user can still change it before saving, and what they save is kept.
- A probability set by hand is kept through edits and moves within a column, and replaced at the next stage change. When a deal's probability differs from its stage's usual one, it is shown as "Set by hand".
- Moving a card within its column changes only its position.
- A deal created at Won or Lost: close date is today if none is entered; at Won the main contact becomes a Customer if they are not already; creating a deal does not record a stage change.
- Reopening a won or lost deal: the close date stays, the contact stays a Customer, the move is logged, and the probability becomes the new stage's usual one.

**Late deals.** A deal is late when it is open (New to Negotiation) and its close date is before today. It shows "Late" and the number of days in the Deals table, on its board card and on its page. A deal with no close date is never late.

**Timelines** (newest first)

- **A deal's timeline:** its activities and stage changes.
- **A contact's timeline:** their own activities, plus the activities and stage changes of every deal they are the main contact on. Each deal entry is labelled with the deal's name. Activities that belong to a deal the contact is not the main contact on do not appear on their timeline.
- Organizations have no timeline. Their page lists their contacts and deals.

**Follow-ups**

- An activity with a follow-up date that is not done is an open follow-up.
- It is overdue when its date is before today. A follow-up due today counts as upcoming and shows "Today".
- It can be marked done on the dashboard or a timeline, and marked not done again on the timeline.
- Snoozing sets a new follow-up date; the follow-up is not due again until that date.

**Deleting** (links are kept; nothing is deleted with its parent except as shown)

| Deleting | Kept, but unlinked | Deleted with it |
|---|---|---|
| Organization | Its contacts and deals, left with no organization | Nothing else |
| Contact | The deals they are the main contact on, left with no main contact | Their own activities |
| Deal | Its organization and main contact | Its activities and stage changes |
| Activity | Nothing | Nothing else |

A record whose organization or main contact was deleted shows "No organization" / "No contact" rather than being hidden, and its page still loads. The confirmation gives the real counts. A delete cannot be undone.

