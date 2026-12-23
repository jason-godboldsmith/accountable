### 4.4 API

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

