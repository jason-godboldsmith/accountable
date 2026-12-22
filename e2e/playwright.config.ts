import { defineConfig } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const e2eDir = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(e2eDir, "test.db");

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["html"], ["list"]],
  use: {
    baseURL: "http://localhost:5173",
    channel: "chrome",
  },
  webServer: [
    {
      command:
        `cd ../backend && ACCOUNTABLE_DB=${dbPath} uv run python -m app.seed && ACCOUNTABLE_DB=${dbPath} uv run uvicorn app.main:app --port 8000`,
      url: "http://localhost:8000/api/meta",
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: "npm run dev --workspace frontend -- --port 5173 --strictPort",
      url: "http://localhost:5173",
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
