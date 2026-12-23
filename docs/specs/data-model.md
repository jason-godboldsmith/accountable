### 4.3 Data model

| Table | Columns |
|---|---|
| `organizations` | id, name, website, industry, notes, created_by, updated_by, created_at, updated_at |
| `contacts` | id, name, email, phone, job_title, organization_id (set to empty if the organization is deleted), status, created_by, updated_by, created_at, updated_at |
| `deals` | id, name, organization_id (set to empty), main_contact_id (set to empty), stage, value, probability, close_date, position, created_by, updated_by, created_at, updated_at |
| `activities` | id, type, description, occurred_at, follow_up_date, follow_up_done, deal_id, contact_id (optional), created_by, updated_by, created_at, updated_at |
| `stage_changes` | id, deal_id, from_stage, to_stage, changed_at, changed_by |

- **Deletes:** SQLite's foreign keys are switched on, and the delete logic does each delete step by step in one transaction, so the counts in the confirmation are exactly what happens.
- **Indexes:** on every link column, and on `follow_up_date`.
- **Schema:** tables are created on startup if they are missing. There is no migration tool.
- **Time:** dates are stored as plain `YYYY-MM-DD` and compared as dates; times are stored in UTC and displayed in the UK timezone. "Today" is the UK date, computed on the server; tests can fix it.
- **Database file:** `data/accountable.db`, which git ignores. An environment variable points the tests at their own file.

