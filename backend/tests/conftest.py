"""Force tests onto their own SQLite database, never Supabase."""

import os

os.environ.setdefault("ACCOUNTABLE_TEST", "1")
