## 1. The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This version is a sales CRM for a small team sharing one instance on the web. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use. It is built to grow.

### 1.1 Who and where

- **Users:** a small team, each signed in, working on the same organizations, contacts and deals. Everyone can do everything.
- **Screens:** laptop and desktop, light mode by default with a user-toggleable theme (light, dark or system) that is remembered across sessions. Designed for a wide screen (about 1440px) and usable down to about 1280px.
- **Runs on the web:** one shared instance, needs an internet connection for Supabase. No sign-up page; people are added in Supabase's dashboard.
- **Saving:** every change saves as it is made, with no Save-all button. Changes survive a refresh and a restart.
- **Reset:** one documented command reseeds the sample data, and recreates the database if missing. Starting the app does the same when the database is missing.
- **Scale:** about 10 organizations, contacts and deals in real use. The sample data is small but alive, and the app stays usable at that size.

