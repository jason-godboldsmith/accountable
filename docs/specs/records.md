### 2.2 Records

**Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals.

| Field | Type | Rules |
|---|---|---|
| Name | text | Required |
| Website | text | Optional. Shown as a link; `https://` added if missing |
| Industry | text | Optional |
| Notes | long text | Optional |

**Contact**: a person we deal with. Name, email, phone, job title, the organization they belong to, and a status (lead, qualified or customer). A lead is a contact with the lead status, so there's no separate list of leads.

| Field | Type | Rules |
|---|---|---|
| Name | text | Required. One field for the full name |
| Email | text | Optional. Must look like an email address |
| Phone | text | Optional. Any format |
| Job title | text | Optional |
| Organization | link | Optional |
| Status | Lead, Qualified or Customer | Required. New contacts start as Lead |

**Deal**: a potential sale. Name, the organization and the main contact it is with, its stage (New, Qualified, Proposal, Negotiation, Won or Lost), its value in pounds sterling, its probability of close, and its expected or actual close date.

| Field | Type | Rules |
|---|---|---|
| Name | text | Required |
| Organization | link | Required, but may be empty if the organization was deleted |
| Main contact | link | Optional. The picker lists the organization's contacts first, then everyone else |
| Stage | New, Qualified, Proposal, Negotiation, Won, Lost | Required. New deals start at New, or at the stage of the column they are added in |
| Value | whole pounds, 0 or more | Required |
| Probability | whole percent, 0 to 100 | Comes from the stage; can be changed on open deals. Won is 100%, Lost is 0% |
| Close date | date | Optional. Expected while open, actual once Won or Lost |
| Position | number | The deal's place in its pipeline column. Not shown |

**Activity**: something that happened, or needs to happen, with a deal. It may also be linked to a contact, or to neither, but a deal is required. Type (note, call or email), a description and when it happened, and optionally a follow-up date and whether it's done.

| Field | Type | Rules |
|---|---|---|
| Type | Note, Call or Email | Required. Starts as Note |
| Description | long text | Required |
| Deal | link | Required |
| Contact | link | Optional. A deal is always required; a contact is optional and never the only link |
| When | date and time | Required. Starts as now |
| Follow-up date | date | Optional |
| Done | yes or no | Only applies when there is a follow-up date |

**Stage change.** The app records one each time a deal changes stage: the deal, the old stage, the new stage and when. It cannot be edited.

Every record keeps the time it was created and last updated, and records who added it and who last changed it.

