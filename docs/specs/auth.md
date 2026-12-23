# Auth

- Sign-in uses Supabase Auth with an email and password. The browser holds only the publishable key.
- The backend checks the token on every request and takes the user from it, never from the request.
- There is no sign-up page. People are added in Supabase's dashboard.
- Settings live in `.env` as `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.
- Signed out, every page shows the sign-in screen and every API route refuses. Signed in, everything works as before.
- Each organization, contact, deal and activity records who added it and who last changed it (display name).
- The end-to-end tests and ui-check sign in without anyone's real password and never touch Supabase. CI needs no secrets.
- Accountable now needs an internet connection, for Supabase. The tests still run without one.
- The app deploys to Render's free plan as one web service: FastAPI serves the built frontend and the API, migrations run when it starts, and it answers at its onrender.com address. A `render.yaml` describes it, with the Supabase settings entered in Render, not written in the file.
