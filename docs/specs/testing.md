### 4.6 How each success criterion is tested

| # | Unit tests | End-to-end test |
|---|---|---|
| 1 | Seed: counts, every status and stage, wins in every period | The app opens on the dashboard with data on every screen |
| 2 | Create, update, delete and unlink rules | Add, search, sort, edit and delete on each table, then refresh. Reset with the seed |
| 3 | Status filter on the contacts list | Filter contacts by status. Linked records show on each record's page |
| 4 | Move: stage, position and probability reset. A probability set by hand survives an edit | Drag to another column and within a column, refresh, and check the totals and the deals table |
| 5 | Timeline merging, including deal entries on the contact | Log an activity and a follow-up, then see them on the deal and the contact |
| 6 | Period edges, week cut-offs, the follow-up range on a Sunday, Won side effects | Mark a deal won, then check the dashboard figures and the contact's status |
| 7, 8 | Formatting helpers | A screenshot of every screen and a console-error check on every page. Then a pass in a real browser, then the person's own |

