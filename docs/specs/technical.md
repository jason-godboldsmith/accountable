## 4. Technical design

### 4.1 How it fits together

```
Chrome  --  React app (Vite, port 5173)  --/api-->  FastAPI (port 8000)  --  SQLAlchemy Core  --  Postgres on Supabase
```

- **Running both:** `npm run dev` starts both servers together with `concurrently`. Vite passes `/api` requests on to FastAPI.
- **Auth:** sign-in uses Supabase Auth with email and password. The browser holds only the publishable key. The backend checks the token on every request and takes the user from it, never from the request. Signed out, every page shows the sign-in screen and every API route refuses.
- **Where the rules live:** every business rule from 2.3 and 2.4 is in the backend's area modules (organizations, contacts, deals, activities, dashboard), each owning its queries and rules. Routes only call their own area's module and never change data themselves. A deal's stage only changes through one function in the deals area, so the board, the deal page and the edit form all behave the same way.
- **What the frontend works out:** only formatting and the board's instant totals, using the same formula as the backend. The server's numbers replace them once the save finishes.
- **Server-only figures:** the API returns each deal's expected revenue, days late and "set by hand" flag ready-made, so there is one source of truth.

