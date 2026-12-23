### 3.3 Interactions and messages

- **Drag and drop:** the card moves at once and the totals update. The save happens in the background. If it fails, the card goes back and a message explains why.
- **Won and Lost:** moving a deal to Won shows a message listing what happened: "Acme renewal won. Close date set to 2026-11-19. Jane Park is now a customer." The last sentence appears only if their status actually changed. Lost works the same way, without the customer part.
- **Messages:** small notices at the bottom right that close by themselves after 4 seconds. They are used for stage changes, deletes and errors. Saving a form gives no message, because the change is visible.
- **Delete confirmations**, with the real counts, each ending "This can't be undone." The buttons are Cancel and the matching "Delete organization", "Delete contact" or "Delete deal", in Raspberry.
- **Empty states:** "No follow-ups due by Sunday.", "No deals won in this period yet.", "No activity yet. Log the first one above.", "No contacts match 'xyz'."
- **Loading:** pale placeholder blocks in the shape of the panels.
- **No server:** a banner reading "Can't reach Accountable. Check that `npm run dev` is still running, then refresh."

