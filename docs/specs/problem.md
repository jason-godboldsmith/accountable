## 1. The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This first version is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use. It is built to grow, but this version does one person's daily work well.

### 1.1 Who and where

- **User:** one salesperson, using the app on their own computer every day. The rest of the sales team joins later.
- **Screens:** laptop and desktop, light mode by default with a user-toggleable dark mode that is remembered across sessions. Designed for a wide screen (about 1440px) and usable down to about 1280px.
- **Runs locally:** one documented command, no internet needed, no sign-in. Data lives in a local SQLite file.
- **Saving:** every change saves as it is made, with no Save-all button. Changes survive a refresh and a restart.
- **Reset:** one documented command reseeds the sample data, and recreates the database if the file is missing. Starting the app does the same when the database is missing.
- **Scale:** about 10 organizations, contacts and deals in real use. The sample data is small but alive, and the app stays usable at that size.

