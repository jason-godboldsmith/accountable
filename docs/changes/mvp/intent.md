# Intent: the Accountable MVP

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Proposed outcome

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This first version, the MVP, is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

### Five sections

- **Dashboard**, the landing page: how sales are going at a glance. Deals won and revenue won month by month over the last 12 months including this one, the open pipeline and its expected revenue (each deal's value times its probability of close), a sales funnel showing how much value reaches each stage, recent activity, and the follow-ups that are coming up or overdue. It should be visually stunning, with at least a line chart, a bar chart and a visual of the pipeline. Which figures each one shows, and how, is the designer's call. All dates and month boundaries use the UK timezone (Europe/London), and today is decided on the server.
- **Organizations**: the companies we do business with. Open one to see its contacts and deals.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization and a timeline of everything that has happened with them.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card.
- **Pipeline**: the deals as cards on a board, one column per stage. Drag a card to another column to change the deal's stage, or within a column to change its place; a card can be dropped anywhere in a column, and it stays where it was dropped. A new deal can be added straight into a column, at that stage. The board shows the total value and expected revenue of the deals still open, each column shows its own, and the figures change as soon as a card moves.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That's how we add a new deal, a new lead or a new customer. Deleting asks first, and says what will happen to the records linked to the one being deleted. Deleting a record that is still linked keeps the links: the linked records stay and continue to work, so deleting a deal never removes its activities or its contact, and deleting an organization never removes its contacts or deals.

From any deal you can log an activity (a note, call or email), optionally linked to a contact, and give it a follow-up date. An activity must be linked to a deal; it may also be linked to a contact, or to neither, and never to both. A follow-up is due from its date onward, so a follow-up due today counts as due. It shows on the dashboard as a task until it's marked done, and it can be snoozed to a new date, which counts as not due until then. Activities can be edited and deleted too. When a deal moves to another stage, including Won or Lost, an entry such as "Moved from Proposal to Negotiation" appears in its timeline and in the dashboard's recent activity by itself.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals.
- **Contact**: a person we deal with. Name, email, phone, job title, the organization they belong to, and a status (lead, qualified or customer). A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale. Name, the organization and the main contact it is with, its stage (New, Qualified, Proposal, Negotiation, Won or Lost), its value in pounds sterling, its probability of close, and its expected or actual close date. Each stage has a usual probability of close, and a deal takes its new stage's probability when it moves; a probability set by hand is kept until the stage changes. When a deal is marked Won or Lost its actual close date is set to today and its probability to 100% or 0% respectively, unless you've set one yourself.
- **Activity**: something that happened, or needs to happen, with a deal. It may also be linked to a contact, or to neither, but a deal is required. Type (note, call or email), a description and when it happened, and optionally a follow-up date and whether it's done.

### Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts: organizations across several industries, contacts at every status, deals at every stage (including deals won and lost over the past months, deals expected to close in the months ahead and a few running late), and activities with some follow-ups due soon and some overdue. Amounts are in pounds sterling.

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen.

## Affected users and systems

- One salesperson, using Accountable on their own computer every day. The rest of the sales team joins later.
- No other systems are involved yet.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch: it reseeds the database, and it also recreates the database if the file is missing. The app starts a missing database and seeds it the same way.
- Not in the MVP: sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than pound sterling; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; bulk actions.

## Success criteria

1. Someone non-technical can start Accountable with the one documented command, open it in a browser and land on the dashboard, with sample data on every screen.
2. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. Deleting asks first. The reset command brings back the sample data.
3. Contacts can be filtered by status, and each record's page shows the records it's linked to.
4. Dragging a deal to another column on the pipeline changes its stage and its probability of close, and the deals list shows both. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added in a column starts at that stage, and late deals stand out.
5. An activity or follow-up logged on a deal appears in that deal's timeline, newest first, and in a contact's timeline when the activity is linked to that contact or when the deal has that contact as its main contact. So does an entry for each change of stage. Follow-ups show on the dashboard as upcoming or overdue until they're marked done.
6. The dashboard's figures match the data, and they reflect a deal marked won or a new follow-up.
7. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
8. Before it's called done, someone has used it end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough.

## Open questions

None: all questions were answered.

## Answers from the person we're building for

1. About 10 organizations, contacts and deals in real use, so the sample data should be small but alive, and the app should stay usable at that size.
2. Deleting keeps the links: the records linked to a deleted record stay and continue to work, so a deleted deal's activities and contact survive.
3. A follow-up is due on its own date, and it can be snoozed to a new date.
4. An activity must be linked to a deal; it may also be linked to a contact, and never to both.
5. Deals keep a position within their pipeline column stored in the database. The order itself is not important to the business, but it must survive a refresh.
6. Dashboard figures cover the last 12 months including the current one. All dates, month boundaries and overdue checks use the UK timezone, and the server decides today.
7. Everything is in English and in pound sterling.
8. The reset command reseeds the database and also recreates it if the file is missing; starting the app does the same.
9. No bulk actions: one record at a time.
10. Yes: the human end-to-end check in a real browser with a clean console is the bar for done, and accessibility (keyboard use and contrast) is a must.

- Activities live on deals, and may be linked to a contact as well, but a deal is required.
- Follow-ups are due from their date, can be snoozed to a new date, and are shown as not due again once snoozed past.
- Deals are ordered within a pipeline column by a position stored in the database; the order itself is not important to the business, but it must survive a refresh.
- Dashboard money figures use pounds sterling and are labelled with "£"; the monthly charts cover the last 12 months including the current one; "today", month boundaries and overdue follow-ups use the UK timezone and are decided by the server.
- Sample data is invented English businesses and people, no real customer details.
