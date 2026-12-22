import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  applyTheme,
  getInitialTheme,
  getStoredTheme,
  isTheme,
  setTheme,
  toggleTheme,
} from "./theme";

describe("isTheme", () => {
  it("accepts light and dark", () => {
    expect(isTheme("light")).toBe(true);
    expect(isTheme("dark")).toBe(true);
  });
  it("rejects other values", () => {
    expect(isTheme("foo")).toBe(false);
    expect(isTheme(null)).toBe(false);
    expect(isTheme(undefined)).toBe(false);
  });
});

describe("getStoredTheme", () => {
  beforeEach(() => localStorage.clear());
  it("returns null when nothing stored", () => {
    expect(getStoredTheme()).toBeNull();
  });
  it("returns the stored theme", () => {
    localStorage.setItem("accountable-theme", "dark");
    expect(getStoredTheme()).toBe("dark");
  });
  it("returns null for an invalid stored value", () => {
    localStorage.setItem("accountable-theme", "nope");
    expect(getStoredTheme()).toBeNull();
  });
});

describe("getInitialTheme", () => {
  beforeEach(() => localStorage.clear());
  it("defaults to light", () => {
    expect(getInitialTheme()).toBe("light");
  });
  it("uses the stored value", () => {
    localStorage.setItem("accountable-theme", "dark");
    expect(getInitialTheme()).toBe("dark");
  });
});

describe("applyTheme", () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
  });
  it("sets data-theme for dark", () => {
    applyTheme("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
  it("removes data-theme for light", () => {
    document.documentElement.dataset.theme = "dark";
    applyTheme("light");
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });
});

describe("setTheme", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    delete document.documentElement.dataset.theme;
  });
  it("persists and applies", () => {
    setTheme("dark");
    expect(localStorage.getItem("accountable-theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("toggleTheme", () => {
  it("toggles light to dark", () => {
    expect(toggleTheme("light")).toBe("dark");
  });
  it("toggles dark to light", () => {
    expect(toggleTheme("dark")).toBe("light");
  });
});
