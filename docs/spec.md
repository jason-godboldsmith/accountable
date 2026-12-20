# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design that the build can follow. If the two disagree, `intent.md` wins, except where a concern below has been decided otherwise.

## Concerns

These are points where `intent.md` is silent or leaves a choice, with the decision and why. The rest of the spec follows them.

1. **Deleting keeps links, so unlinked records show a placeholder.** `intent.md` says deleting keeps links but not how the UI shows a record whose organization or main contact is gone.
   - **Decision:** show "No organization" on a deal and "No contact" on a deal's main contact. A deal that lost its organization still appears in the Deals table and on the board; its row shows the placeholder rather than being hidden.
   - **Why:** the intent explicitly says deleting an organization never removes its deals, so hiding them would break that. A placeholder keeps them findable.
2. **A deal's activities follow the deal, not the contact.** The intent says activities live on deals and may also link a contact, but a contact's timeline must show "everything that has happened with them".
   - **Decision:** a contact's timeline shows their own activities, plus every activity on a deal where they are the main contact. A deal's timeline shows its activities and stage changes. Changing a deal's main contact does not move existing activities between timelines.
   - **Why:** it keeps the data as it is (activities belong to deals) while making the contact page useful, and it avoids a surprising history jump when a contact changes.
3. **Opening a deal or contact whose linked record was deleted.** The intent does not cover a bookmark or link to a record that lost its organization or contact.
   - **Decision:** the page still loads, with "No organization" / "No contact" in the facts, and the edit form asks for it again. The record is never blocked by a broken link.
4. **Won or Lost deals on the board.** The intent does not say whether closed deals sit on the board.
   - **Decision:** all deals appear on the board, in the Won and Lost columns. Won and Lost are a little narrower than the open stages and their column headers say "This quarter" next to their totals, so the board is usable. The board's own summary counts open deals only.
   - **Why:** the intent says the board shows the deals as cards on a board, one column per stage, with Won and Lost among the stages. Filtering closed deals out would hide records from the salesperson without asking.
5. **Won and Lost side effects.** The intent sets close date to today and probability to 100% or 0% when a deal moves to Won or Lost, but not what happens to the main contact.
   - **Decision:** a main contact on a deal that moves to Won becomes a Customer. Moving to Lost leaves the contact's status alone.
   - **Why:** a won deal normally means the contact is a customer, and it is one consistent rule in the one place a stage changes. It is stated so the salesperson is not surprised.
6. **Reopening a won or lost deal.** The intent does not say what happens when a closed deal moves back to an open stage.
   - **Decision:** the close date stays and can be edited; the contact stays a Customer; the move is logged like any other; the probability becomes the new stage's usual one.
   - **Why:** the intent says a probability set by hand is kept until the stage changes, so a move must reset it. Clearing the close date would lose information the salesperson may still want.
7. **Timezone.** The intent says the server decides today and the UK timezone is used, but not how dates are stored or compared.
   - **Decision:** dates are stored as plain `YYYY-MM-DD` and compared as dates; times are stored in UTC and displayed in the UK timezone. "Today" is computed on the server in Europe/London, and tests can set it.
   - **Why:** storing local times in SQLite loses the offset and shifts days; plain date strings avoid a day shifting by one, which is the usual bug with date-only fields.
8. **Money in the API.** The intent says pound sterling, but not whether the API sends pounds or pence.
   - **Decision:** values are sent as whole pounds (integers) and formatted with `£` and a thousands separator on the client. Chart axes may shorten to `£150k`.
   - **Why:** whole units avoid decimal rounding and keep the "whole pounds" rule simple.
9. **Fonts offline.** The brand names Google Fonts, but the app must work with no internet connection.
   - **Decision:** the same three fonts are installed as npm packages (Fontsource) and served with the app, so the brand look holds offline.
   - **Why:** the constraint is no internet to use the app; loading fonts from Google would break that.
10. **Color contrast for small text.** The brand gives Sea Green `#06D6A0` and Marigold `#FFC145` with Midnight text, and Cerulean/Raspberry with white text.
    - **Decision:** Sea Green and Marigold are used with Midnight text as given, and are darkened to `sea-green-text` `#05775A` / `marigold-text` `#8A5D00` when used as text or links. Cerulean and Raspberry are used for fills behind 16px bold white text or larger, and darker shades (`cerulean-text` `#0B6E8F`, `raspberry-text` `#C42850`) for text and small buttons.
    - **Why:** the brand already darkens Sea Green and Marigold for small text; the same rule is applied to the other two so small text meets contrast. Accessibility (keyboard and contrast) is a must per the answers.
11. **No bulk actions, but multi-row tables.** The answers say no bulk actions; this does not conflict with normal tables.
    - **Decision:** tables show all rows on one page, with per-row edit and delete only. No selection checkboxes, no bulk delete.
    - **Why:** the answers exclude bulk actions, and one-page tables keep the MVP simple at the intended size (about 10 records).
12. **Chart and funnel definitions.** The intent leaves which figures each chart shows to the designer, but the answers fix the 12-month window and £/UK timezone.
    - **Decision:** Dashboard won charts cover a chosen period (Quarter to date default, Year to date, Last quarter, Last year). The funnel shows each open stage's value, count and expected revenue. Revenue won is by close date in the period; open pipeline and expected revenue are always today.
    - **Why:** it makes the dashboard checkable and consistent with the Pipeline totals.
13. **Test environment.** The tech stack says tests use their own database and start the app themselves.
    - **Decision:** end-to-end tests start their own backend and frontend on separate ports with a temporary database and a fixed "today", and never touch `data/accountable.db`.
    - **Why:** the intent requires the app to keep changes across restarts, so tests must not run against the developer's data.

---

## 1. Requirements

### 1.1 Who and where

- **User:** one salesperson, using the app on their own computer every day. The rest of the sales team joins later.
- **Screens:** laptop and desktop, light mode only. Designed for a wide screen (about 1440px) and usable down to about 1280px.
- **Runs locally:** one documented command, no internet needed, no sign-in. Data lives in a local SQLite file.
- **Saving:** every change saves as it is made, with no Save-all button. Changes survive a refresh and a restart.
- **Reset:** one documented command reseeds the sample data, and recreates the database if the file is missing. Starting the app does the same when the database is missing.

### 1.2 Records

**Organization**

| Field | Type | Rules |
|---|---|---|
| Name | text | Required |
| Website | text | Optional. Shown as a link; `https://` added if missing |
| Industry | text | Optional |
| Notes | long text | Optional |

**Contact**

| Field | Type | Rules |
|---|---|---|
| Name | text | Required. One field for the full name |
| Email | text | Optional. Must look like an email address |
| Phone | text | Optional. Any format |
| Job title | text | Optional |
| Organization | link | Optional |
| Status | Lead, Qualified or Customer | Required. New contacts start as Lead |

**Deal**

| Field | Type | Rules |
|---|---|---|
| Name | text | Required |
| Organization | link | Required, but may be empty if the organization was deleted (concern 1) |
| Main contact | link | Optional. The picker lists the organization's contacts first, then everyone else |
| Stage | New, Qualified, Proposal, Negotiation, Won, Lost | Required. New deals start at New, or at the stage of the column they are added in |
| Value | whole pounds, 0 or more | Required |
| Probability | whole percent, 0 to 100 | Comes from the stage; can be changed on open deals. Won is 100%, Lost is 0% |
| Close date | date | Optional. Expected while open, actual once Won or Lost |
| Position | number | The deal's place in its pipeline column. Not shown |

**Activity**

| Field | Type | Rules |
|---|---|---|
| Type | Note, Call or Email | Required. Starts as Note |
| Description | long text | Required |
| Deal | link | Required |
| Contact | link | Optional. Never both a contact and a deal as the only link; a deal is always required |
| When | date and time | Required. Starts as now |
| Follow-up date | date | Optional |
| Done | yes or no | Only applies when there is a follow-up date |

**Stage change.** The app records one each time a deal changes stage: the deal, the old stage, the new stage and when. It cannot be edited.

Every record keeps the time it was created and last updated.

### 1.3 Rules

**Stages and probability**

- Usual probabilities, fixed: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
- A deal can change stage on the board, on its own page or in the edit form. All three do the same:
  1. Set the probability to the new stage's usual one.
  2. Record a stage change, shown as "Moved from Proposal to Negotiation".
  3. If the new stage is Won or Lost, set the close date to today.
  4. If the new stage is Won and the main contact exists and is not a Customer, make them a Customer (concern 5).
- In the edit form, changing the stage fills in the new stage's probability. The user can still change it before saving, and what they save is kept.
- A probability set by hand is kept through edits and moves within a column, and replaced at the next stage change. When a deal's probability differs from its stage's usual one, it is shown as "Set by hand".
- Moving a card within its column changes only its position.
- A deal created at Won or Lost: close date is today if none is entered; at Won the main contact becomes a Customer if they are not already; creating a deal does not record a stage change.
- Reopening a won or lost deal: the close date stays, the contact stays a Customer, the move is logged, and the probability becomes the new stage's usual one (concern 6).

**Late deals.** A deal is late when it is open (New to Negotiation) and its close date is before today. It shows "Late" and the number of days in the Deals table, on its board card and on its page. A deal with no close date is never late.

**Timelines** (newest first)

- **A deal's timeline:** its activities and stage changes.
- **A contact's timeline:** their own activities, plus the activities and stage changes of every deal they are the main contact on. Each deal entry is labelled with the deal's name (concern 2).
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

The confirmation gives the real counts (section 2.4). A delete cannot be undone.

### 1.4 Dashboard figures

"Today" is the UK date, decided on the server (concern 7). Months and quarters are calendar ones.

**Periods** for the won figures:

| Period | From | To |
|---|---|---|
| Quarter to date (default) | First day of this quarter | Today |
| Year to date | January 1 | Today |
| Last quarter | First day of last quarter | Last day of last quarter |
| Last year | January 1 last year | December 31 last year |

**Won figures** follow the period picker:

| Figure | How it is worked out |
|---|---|
| Revenue won | Total value of Won deals whose close date is in the period |
| Deals won | How many of those deals there are |
| Win rate | Deals won ÷ deals won or lost with a close date in the period. Shows "–" when there are none |
| Revenue won chart (line) | Running total through the period. One point a week for quarters, one a month for years. In a to-date period the line stops at today, but the axis runs to the end of the period |
| Deals won chart (bars) | Deals won in each week or month |

Weeks run Monday to Sunday. The first and last weeks of a period are cut off at the period's edges. Each week is labelled with its first day.

**Open figures** always show what is open today:

| Figure | How it is worked out |
|---|---|
| Open pipeline | Total value of open deals, and how many there are |
| Expected revenue | Sum of value × probability across open deals, rounded to whole pounds at the end |
| Funnel | For each open stage: its value, deal count and expected revenue |

**Recent activity** shows the 10 latest activities and stage changes up to now, across all records, newest first.

**Follow-ups** shows every overdue follow-up first, then the upcoming ones up to the end of the period the follow-up picker sets: this week (to Sunday), this month or this quarter. Both groups are sorted by date.

### 1.5 Tables

Organizations, Contacts and Deals behave the same way:

- **Search:** filters as you type, ignores case, and matches the text of any column shown. Typing "proposal" finds deals at Proposal.
- **Sort:** click a heading to sort by it; click again to reverse. An arrow shows the direction.
- **Count:** the table shows how many rows there are, such as "60 contacts", or "12 of 60 contacts" while filtered.
- **Add:** a "New organization", "New contact" or "New deal" button.
- **Edit and delete:** buttons on every row. Clicking elsewhere on the row opens the record.
- **One page:** all rows are on one page, and headings stay in view while scrolling. No pagination in the MVP.

| Table | Columns | Starts sorted by |
|---|---|---|
| Organizations | Name, Industry, Website, Contacts, Open deals, Open value | Name, A to Z |
| Contacts | Name, Status, Organization, Job title, Email, Phone | Name, A to Z |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Expected revenue, Close date | Close date, soonest first, with undated deals last |

Contacts also have a status filter: All, Lead, Qualified or Customer, each with its count. It works together with the search.

### 1.6 Sample data

- **Dates:** from January 1 of last year to today, or from 15 months back if that is earlier. Every date counts back from the day the data is created.
- **Size:** about 25 organizations in several industries, 80 contacts, 140 deals and 350 activities. The person uses about 10 in real life, so the sample must stay small and readable while still showing every case.
- **Every case appears:** every contact status and every deal stage; a few open deals running late; a few probabilities set by hand.
- **Consistent with the rules:** the main contact of every won deal is a Customer.
- **Wins:** most weeks of this quarter and every month of last year have wins, rising over time. Quarter to date always has at least one win, even on the first day of a quarter.
- **History:** each deal has stage changes leading up to its current stage, so timelines and recent activity show moves.
- **Follow-ups:** some overdue; at least one due today; some due later this week, later this month and later this quarter, wherever the calendar leaves room; some already done.
- **Names:** all companies and people are made up; no real customer details.
- **Repeatable:** generated with a fixed random seed, so the same day always gives the same data and tests can rely on it.
- **Reset:** the seed command wipes the database and refills it. A new database fills itself the first time the app starts.

### 1.7 Formats and quality

- **Dates:** `2026-11-19`. Date and time: `2026-11-19 14:30`, on a 24-hour clock, in the UK timezone.
- **Money:** `£12,500`, in whole pounds. Chart axes may shorten it to `£150k`; everywhere else it is written out in full.
- **Percentages:** `25%`.
- **Errors:** none in the browser console on any screen.
- **Speed:** every screen loads with the sample data in under a second on an ordinary laptop.
- **Keyboard:** forms and dialogs work from the keyboard. Escape closes a dialog, and cards can be moved with the keyboard as well as the mouse. Contrast must meet accessibility needs.
- **No server:** if the server is not running, the page says so in plain words (section 2.4).

---

## 2. Design

The design follows the `brand` skill: Instrument Sans and Instrument Serif for text, JetBrains Mono for numbers and identifiers, and the brand colours. It works offline (concern 9).

### 2.1 Brand applied

**Fonts**

| Font | Used for |
|---|---|
| Instrument Sans | All interface text |
| JetBrains Mono | Money, dates, percentages and counts, in tables, cards and figures |
| Instrument Serif | Sparingly: the dashboard greeting and empty-state messages |

**Colors**

| Token | Value | Use |
|---|---|---|
| `page` | `#F0F4F5` | Page background |
| `panel` | `#FFFFFF` | Panels, cards, dialogs and tables |
| `ink` | Midnight `#073B4C` | Text and headings |
| `ink-muted` | `#4F6D77` | Labels and secondary text |
| `sea-green` | `#06D6A0`, Midnight text | Main buttons, active navigation, the revenue chart |
| `sea-green-text` | `#05775A` | Sea Green as text or links |
| `marigold` | `#FFC145`, Midnight text | Qualified stage and status |
| `marigold-text` | `#8A5D00` | Marigold as text |
| `coral` | `#F78C6B`, Midnight text | Proposal stage |
| `coral-text` | `#B44A2A` | Coral as text |
| `cerulean` | `#118AB2`, white text at 16px bold or larger | Negotiation stage |
| `cerulean-text` | `#0B6E8F` | Cerulean as text, and as a fill behind small white text |
| `raspberry` | `#EF476F` | Alerts: Late, Overdue |
| `raspberry-text` | `#C42850` | Alert text, and the fill of Delete buttons behind white text |
| `sea-mist` | `#CDD8DB`, Midnight text | Lost stage, Lead status, quiet fills |

**Stage colors.** The four open stages follow the brand's order for things side by side; Raspberry is kept for alerts and is never a stage color.

| Stage | Fill | Text |
|---|---|---|
| New | Sea Green | Midnight |
| Qualified | Marigold | Midnight |
| Proposal | Coral | Midnight |
| Negotiation | Cerulean | White (16px bold or larger) |
| Won | Midnight | White |
| Lost | Sea Mist | Midnight |

**Contact status colors.** Lead is Sea Mist, Qualified is Marigold, Customer is Sea Green.

**Charts**

- **Revenue won:** a line in `sea-green-text`, 2.5px wide, over a flat Sea Green tint with no gradient.
- **Deals won:** Midnight bars.
- **Funnel:** stage colors.
- **Gridlines:** pale and horizontal only. Axis labels use `ink-muted`.

**Shapes and spacing**

- **Panels:** rounded (12px), no outline and no shadow. White on the grey page is enough.
- **Cards:** 8px corners. A card lifts with a soft shadow only while it is dragged.
- **Buttons and inputs:** 8px corners. Inputs are filled `page` grey with no border, and show a 2px Sea Green ring when focused.
- **Spacing:** a 4/8/12/16/24/32px scale.
- **Type sizes:**
  - page titles: 22px semibold. The dashboard has a greeting instead.
  - panel titles: 16px semibold
  - body: 14px. The Pipeline board uses 13px so more cards fit.
  - small text: 12px
  - headline figures: 30px JetBrains Mono

**Never**

- Borders on one edge, such as a coloured stripe on a card or panel, or a line along the top of the page.
- Row dividers in tables. Rows use a faint alternate tint and a hover tint instead.
- Gradient fills.
- Exclamation marks.

**Tone.** Short, plain labels: "New deal", "Log activity", "Mark won", "Mark lost", "Save", "Cancel", "Delete". Money always shows its currency. Plain business English, no jargon, no exclamation marks.

### 2.2 App shell

- **Sidebar:** a narrow icon rail, 84px wide, in Midnight. Always this width; it does not collapse or expand.
  - At the top, a 40px Sea Green square with a Midnight "A", for Accountable.
  - Each page is an icon with a short label under it, in Sea Mist: Dashboard, Pipeline, Deals, Contacts and Orgs. "Orgs" is short for Organizations, and the full name shows on hover and to screen readers.
  - The current page is a Sea Green rounded square with a Midnight icon and label.
- **Navigation order:** daily use, as above. Icons come from lucide.
- **Content:** 24px padding at the sides. Each page opens with a header row: the title on the left, its actions on the right. There is no top bar.

### 2.3 Screens

Mockup 1 (`mockup-1-dashboard.html` and its screenshot in `docs/mockups/`) is the chosen design for both the Dashboard and the Pipeline. The Pipeline screen follows mockup 2 (`mockup-2-pipeline.html`) as a second reference, because mockup 1 covers only the Dashboard. Mockup 3 (`mockup-3-dashboard-compact.html`) was not chosen.

**Dashboard** — as in mockup 1:

- **Greeting:** the weekday and date in small JetBrains Mono capitals, then "Good morning", "Good afternoon" or "Good evening" in Instrument Serif, about 40px.
- **Two columns:** the figures and charts on the left; follow-ups and recent activity on the right, about 400px wide.
- **Two groups on the left,** each under a small grey heading in capitals:
  - **Won**, with a period picker on the right of its heading. Below it:
    - three tiles: Revenue won (with the dates the period covers), Deals won (with how many were lost), and Win rate
    - the Revenue won line chart, in its own panel
    - the Deals won bar chart, in its own panel
  - **Open today**, with no picker. Its heading says how many deals are running late. Below it:
    - two tiles: Open pipeline (with the number of open deals) and Expected revenue, with "value × probability of close" underneath
    - the funnel
- **Funnel:** a panel titled "Pipeline by stage". Each open stage has a row:
  - on the left: the stage name, its deal count and usual probability
  - in the middle: a centered bar in the stage colour, as wide as the stage's share of the largest stage's value
  - on the right: the value, and the expected revenue under it
- **Follow-ups:** the picker sits under the panel title. Then two groups:
  - "Overdue", in `raspberry-text` with an alert icon, each row showing a Raspberry-tinted chip such as "6 days"
  - "Due by Sunday", "Due by month end" or "Due by quarter end", following the picker, each row showing its date or "Today"
  - Each row has a checkbox, the description and the deal (and contact, if linked) as a link. Rows alternate a faint tint. Ticking a follow-up marks it done, and it leaves the list.
- **Recent activity:** each row has a round icon for the type, the description or "Moved from X to Y", then the record as a link and the date and time. Stage changes have a Sea Green tinted icon.

**Pipeline** — as in mockup 2 (mockup 1's layout applies to the dashboard only):

- **Header row:** the title, a chip with the number of open deals, a search box and the New deal button.
- **Search:** filters the cards by deal name, organization or contact as you type. The totals still count every deal, and a line under the summary says so: "Showing 5 of 50 deals. Totals include all of them."
- **Summary panel:** open pipeline, expected revenue and the number of deals running late. Beside them is a thin bar split by stage, with each open stage's share of the pipeline value under it, such as "New 32%".
- **Columns:**
  - six columns sharing the width, at least 150px each. Won and Lost are a little narrower than the open stages. If the screen is too narrow, the board scrolls sideways, and it scrolls on its own while a card is dragged near its edge.
  - each column is tinted with its stage colour as a fill, never a border: Sea Green, Marigold, Coral and Cerulean at low opacity for the open stages, Midnight at 8% for Won and 5% for Lost.
  - each column scrolls on its own, so the board always fits the window.
- **Column headers:** the stage as a filled pill, the deal count, a "+" button, the total value, and the expected revenue. Won and Lost say "This quarter" and end with a "See all in Deals" link.
- **Adding:** the "+" opens the New deal form at that stage. The new card goes to the top of the column.
- **Cards** are white, compact, and have no coloured edges.
  - **Open deals:** the name and organization on one line each, cut short with "…" if too long. Then the value, the probability and the close date on one row. A probability set by hand shows a pencil icon and Marigold text, with "Set by hand" on hover. A late deal adds "Late · 5 days" in `raspberry-text` with an alert icon.
  - **Won and Lost:** just the name, value and close date.
  - Clicking a card opens the deal.
- **While dragging:** a gap shows where the card will land. The totals change the moment it drops.

**Tables** (Organizations, Contacts, Deals)

- **Header row:** the title and count, the search box and the New button. Contacts also have their status filter as a segmented control.
- **Row actions:** pencil and bin icon buttons at the end of each row, labelled for screen readers, such as "Edit Acme Freight".
- **Badges:** stages and statuses show as coloured pills.
- **Figures:** money and dates are right-aligned in JetBrains Mono.

**Organization page**

- **Header:** the name, industry, website link and notes, with Edit and Delete.
- **Totals:** open pipeline, and value won to date.
- **Contacts:** name, status, job title and email.
- **Deals:** name, stage, value and close date.
- **Links:** every contact and deal opens its own page.

**Contact page**

- **Header:** the name, status pill, job title, organization link, email (a mail link) and phone, with Edit and Delete.
- **Left column:** the deals they are the main contact on.
- **Main column:** a "Log activity" box at the top of the timeline. Each entry has:
  - a type icon, the description and the date and time
  - "on deal: X" for deal entries
  - its follow-up and a checkbox, if it has one
  - an edit and delete menu on activities. Stage changes are plain and have no menu.

**Deal page**

- **Header:** the name, stage pill and "Late" if it applies, with Edit and Delete.
- **Stage bar:** six steps, the current one filled. Clicking a step moves the deal there. "Mark won" and "Mark lost" sit beside it.
- **Facts:** value, probability ("Set by hand" when it applies), expected revenue, close date, organization link and main contact link.
- **Timeline:** with a "Log activity" box, the same as on the contact page.

**Forms.** Every add and edit form opens in a dialog over the current page.

- **Labels and errors:** labels sit above the fields. Required fields are marked, and errors show under the field.
- **Saving:** Save stays disabled until the required fields are filled. Saving closes the dialog, and the page updates.

**Log activity box**

- The type, as three buttons: Note, Call or Email.
- The description.
- When, which starts as now.
- An optional follow-up date.
- A Save button.

### 2.4 Interactions and messages

- **Drag and drop:** the card moves at once and the totals update. The save happens in the background. If it fails, the card goes back and a message explains why.
- **Won and Lost:** moving a deal to Won shows a message listing what happened: "Acme renewal won. Close date set to 2026-11-19. Jane Park is now a customer." The last sentence appears only if their status actually changed. Lost works the same way, without the customer part.
- **Messages:** small notices at the bottom right that close by themselves after 4 seconds. They are used for stage changes, deletes and errors. Saving a form gives no message, because the change is visible.
- **Delete confirmations**, with the real counts:
  - "Delete Northwind Logistics? Its 4 contacts and 3 deals will be kept, with no organization."
  - "Delete Jane Park? Their 2 deals will be kept, with no main contact. Their 6 activities will be deleted."
  - "Delete Acme renewal? Its 5 activities and 3 stage changes will be deleted."
  - Each one ends: "This can't be undone." The buttons are Cancel and "Delete organization", "Delete contact" or "Delete deal", in Raspberry.
- **Empty states:** "No follow-ups due by Sunday.", "No deals won in this period yet.", "No activity yet. Log the first one above.", "No contacts match 'xyz'."
- **Loading:** pale placeholder blocks in the shape of the panels.
- **No server:** a banner reading "Can't reach Accountable. Check that `npm run dev` is still running, then refresh."

---

## 3. Technical design

### 3.1 How it fits together

```
Chrome  --  React app (Vite, port 5173)  --/api-->  FastAPI (port 8000)  --  SQLAlchemy Core  --  SQLite file
```

- **Running both:** `npm run dev` starts both servers together with `concurrently`. Vite passes `/api` requests on to FastAPI.
- **Where the rules live:** every business rule from 1.3 and 1.4 is in the backend's service layer, one service per area: organizations, contacts, deals, activities and the dashboard. Routes only call their own area's service and never change data themselves. A deal's stage only changes through one function in the deals service, so the board, the deal page and the edit form all behave the same way.
- **What the frontend works out:** only formatting and the board's instant totals, using the same formula as the backend. The server's numbers replace them once the save finishes.
- **Server-only figures:** the API returns each deal's expected revenue, days late and "set by hand" flag ready-made, so there is one source of truth.

### 3.2 Libraries

| Need | Library |
|---|---|
| Pages and links | React Router |
| Server data, caching and instant updates | TanStack Query |
| Tables (search, sort) | TanStack Table |
| Charts | Recharts |
| Drag and drop, including the keyboard | dnd-kit |
| Forms and validation | React Hook Form with Zod |
| Dialogs, menus, select boxes and popovers | Radix UI primitives |
| Icons | lucide-react |
| Messages | Sonner |
| Dates | date-fns |
| Fonts, served offline | Fontsource |
| Styling | CSS Modules, with the colour tokens as CSS variables in one file |
| Backend | FastAPI, Pydantic, pydantic-settings, SQLAlchemy Core, Uvicorn |
| Running both servers | concurrently |
| Tests | Vitest with Testing Library, pytest with FastAPI's TestClient, Playwright Test |

### 3.3 Data model

| Table | Columns |
|---|---|
| `organizations` | id, name, website, industry, notes, created_at, updated_at |
| `contacts` | id, name, email, phone, job_title, organization_id (set to empty if the organization is deleted), status, created_at, updated_at |
| `deals` | id, name, organization_id (set to empty), main_contact_id (set to empty), stage, value, probability, close_date, position, created_at, updated_at |
| `activities` | id, type, description, occurred_at, follow_up_date, follow_up_done, deal_id, contact_id (optional), created_at, updated_at |
| `stage_changes` | id, deal_id, from_stage, to_stage, changed_at |

- **Deletes:** SQLite's foreign keys are switched on, and the rules module still does each delete step by step in one transaction, so the counts in the confirmation are exactly what happens.
- **Indexes:** on every link column, and on `follow_up_date`.
- **Schema:** tables are created on startup if they are missing. There is no migration tool in the MVP.
- **Time:** dates are stored as plain `YYYY-MM-DD` and compared as dates; times are stored in UTC and displayed in the UK timezone. "Today" is the UK date, computed on the server; tests can fix it with an environment variable (concern 7).
- **Database file:** `data/accountable.db`, which git ignores. An environment variable points the tests at their own file.

### 3.4 API

All under `/api`, in JSON.

| Call | What it does |
|---|---|
| `GET /organizations` | The list, with counts of contacts and open deals, and open value |
| `GET /organizations/{id}` | One organization, with its contacts and deals |
| `POST /organizations`, `PATCH /organizations/{id}` | Create, update |
| `GET /organizations/{id}/delete-preview` | What a delete would keep and remove, as counts |
| `DELETE /organizations/{id}` | Delete, following the rules |
| The same five calls for `/contacts` and `/deals` | `GET /contacts` takes `?status=` |
| `POST /deals/{id}/move` | Takes `{stage, index}`. Changes the stage, the position or both |
| `GET /contacts/{id}/timeline`, `GET /deals/{id}/timeline` | Activities and stage changes merged, newest first |
| `POST /activities`, `PATCH /activities/{id}`, `DELETE /activities/{id}` | Log, edit, delete, mark a follow-up done |
| `GET /dashboard?period=qtd\|ytd\|last_quarter\|last_year&follow_ups=week\|month\|quarter` | Everything the dashboard shows, in one call |
| `GET /meta` | The stages with their usual probabilities, and today's date |

Bad input returns a 422 with a message for each field. An unknown id returns a 404.

### 3.5 Commands

| Command | What it does |
|---|---|
| `npm install` | Once, after installing Node and uv |
| `npm run dev` | Starts both servers and opens the dashboard in the browser |
| `npm run seed` | Resets the database to fresh sample data |
| `npm test` | Runs pytest, then Vitest, then Playwright, and fails if any of them fails. The end-to-end tests start their own servers on other ports, with their own database |

### 3.6 How each success criterion is tested

| # | Unit tests | End-to-end test |
|---|---|---|
| 1 | Seed: counts, every status and stage, wins in every period | The app opens on the dashboard with data on every screen |
| 2 | Create, update, delete and unlink rules | Add, search, sort, edit and delete on each table, then refresh. Reset with the seed |
| 3 | Status filter on the contacts list | Filter contacts by status. Linked records show on each record's page |
| 4 | Move: stage, position and probability reset. A probability set by hand survives an edit | Drag to another column and within a column, refresh, and check the totals and the deals table |
| 5 | Timeline merging, including deal entries on the contact | Log an activity and a follow-up, then see them on the deal and the contact |
| 6 | Period edges, week cut-offs, the follow-up range on a Sunday, Won side effects | Mark a deal won, then check the dashboard figures and the contact's status |
| 7, 8 | Formatting helpers | A screenshot of every screen and a console-error check on every page. Then a pass in a real browser, then the person's own |

---

## 4. Not in the MVP

Beyond the list in `intent.md`, these were considered and left out:

- Comparisons with the previous period on the dashboard, such as "+12% vs last quarter". They are left out to keep the figures easy to check, and are easy to add later.
- Pagination, saved filters and a stage filter on Deals. Search already matches stage names.
- Undo after a delete, bulk edit and bulk delete.
- A search across the whole app.
- Editing the stages' usual probabilities.
- A timeline for organizations.
- A database migration tool. That comes with Supabase.
- Dark mode and phone layouts, per `intent.md`.
