export type Theme = "light" | "dark";

const STORAGE_KEY = "accountable-theme";

export function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

export function getStoredTheme(): Theme | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isTheme(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function getInitialTheme(): Theme {
  return getStoredTheme() ?? "light";
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  if (theme === "light") {
    delete document.documentElement.dataset.theme;
  }
}

export function setTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // ignore storage failures; the in-memory choice still applies for this session
  }
  applyTheme(theme);
}

export function toggleTheme(current: Theme): Theme {
  return current === "light" ? "dark" : "light";
}
