### 3.2 App shell and screens

- **Sidebar:** a narrow icon rail, 84px wide, in Midnight. Always this width; it does not collapse or expand.
  - At the top, a 40px Sea Green square with a Midnight "A", for Accountable.
  - Each page is an icon with a short label under it, in Sea Mist: Dashboard, Pipeline, Deals, Contacts and Orgs. "Orgs" is short for Organizations, and the full name shows on hover and to screen readers.
  - The current page is a Sea Green rounded square with a Midnight icon and label.
- **Top bar:** a bar across the top of the content area holding the global search box (finds any organization, contact or deal, ignoring case) and, at the right, a menu under the user's initials. The menu holds the theme choice (light, dark or system) and sign out.
- **Navigation order:** daily use, as above. Icons come from lucide.
- **Content:** 24px padding at the sides. Each page opens with a header row: the title on the left, its actions on the right. There is no top bar.

**Dashboard**

- **Greeting:** the weekday and date in small JetBrains Mono capitals, then "Good morning", "Good afternoon" or "Good evening" in Instrument Serif, about 40px.
- **Two columns:** the figures and charts on the left; follow-ups and recent activity on the right, about 400px wide.
- **Two groups on the left,** each under a small grey heading in capitals:
  - **Won**, with a period picker on the right of its heading. Below it: three tiles (Revenue won with the dates the period covers, Deals won with how many were lost, and Win rate), the Revenue won line chart in its own panel, and the Deals won bar chart in its own panel.
  - **Open today**, with no picker. Its heading says how many deals are running late. Below it: two tiles (Open pipeline with the number of open deals, and Expected revenue with "value × probability of close" underneath) and the funnel.
- **Funnel:** a panel titled "Pipeline by stage". Each open stage has a row: the stage name, its deal count and usual probability on the left; a centered bar in the stage colour, as wide as the stage's share of the largest stage's value, in the middle; and the value with the expected revenue under it on the right.
- **Follow-ups:** the picker sits under the panel title, then two groups: "Overdue" in `raspberry-text` with an alert icon and a Raspberry-tinted chip such as "6 days", and "Due by Sunday", "Due by month end" or "Due by quarter end" following the picker, each row showing its date or "Today". Each row has a checkbox, the description and the deal (and contact, if linked) as a link. Ticking a follow-up marks it done and it leaves the list.
- **Recent activity:** each row has a round icon for the type, the description or "Moved from X to Y", then the record as a link and the date and time. Stage changes have a Sea Green tinted icon.

**Pipeline**

- **Header row:** the title, a chip with the number of open deals, a search box and the New deal button.
- **Search:** filters the cards by deal name, organization or contact as you type. The totals still count every deal, and a line under the summary says so: "Showing 5 of 50 deals. Totals include all of them."
- **Summary panel:** open pipeline, expected revenue and the number of deals running late. Beside them is a thin bar split by stage, with each open stage's share of the pipeline value under it, such as "New 32%".
- **Columns:** six columns sharing the width, at least 150px each. Won and Lost are a little narrower than the open stages. Each column is tinted with its stage colour as a fill, never a border, and scrolls on its own so the board always fits the window.
- **Column headers:** the stage as a filled pill, the deal count, a "+" button, the total value, and the expected revenue. Won and Lost say "This quarter" and end with a "See all in Deals" link.
- **Adding:** the "+" or the header New deal opens the New deal form; the column "+" starts it at that stage. The new card goes to the top of the column.
- **Cards** are white, compact, and have no coloured edges. Open deals show the name and organization, then the value, probability and close date, with "Set by hand" (pencil, Marigold) and "Late · N days" (Raspberry) as applicable. Won and Lost show just the name, value and close date. Clicking a card opens the deal.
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
- **Main column:** the timeline of their activities and the activity and stage changes of the deals they are the main contact on. Each entry has a type icon, the description and the date and time, "on deal: X" for deal entries, its follow-up and a checkbox if it has one, and an edit and delete menu on activities. Stage changes are plain and have no menu. Activities are logged from a deal page; the contact page points to that.

**Deal page**

- **Header:** the name, stage pill and "Late" if it applies, with Edit and Delete.
- **Facts:** value, probability ("Set by hand" when it applies), expected revenue, close date, organization link and main contact link.
- **Timeline:** with a "Log activity" box, the same entries as above.

**Forms.** Every add and edit form opens in a dialog over the current page.

- **Labels and errors:** labels sit above the fields. Required fields are marked, and errors show under the field.
- **Saving:** Save stays disabled until the required fields are filled. Saving closes the dialog, and the page updates.

**Log activity box**

- The type, as three buttons: Note, Call or Email.
- The description.
- When, which starts as now.
- An optional follow-up date.
- A Save button.

