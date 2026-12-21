import { describe, expect, it } from "vitest";
import {
  money,
  moneyShort,
  percent,
  dateISO,
  dateLong,
  dateTime,
  lateLabel,
  plural,
} from "../lib/format";

describe("formatting", () => {
  it("formats pounds with thousands separators", () => {
    expect(money(0)).toBe("£0");
    expect(money(12500)).toBe("£12,500");
    expect(money(1346500)).toBe("£1,346,500");
  });

  it("shortens large amounts for chart axes", () => {
    expect(moneyShort(999)).toBe("£999");
    expect(moneyShort(150000)).toBe("£150k");
    expect(moneyShort(2500000)).toBe("£2.5m");
  });

  it("formats percentages with a percent sign", () => {
    expect(percent(25)).toBe("25%");
    expect(percent(0)).toBe("0%");
  });

  it("formats ISO dates as yyyy-MM-dd and long dates", () => {
    expect(dateISO("2026-11-19T14:30:00Z")).toBe("2026-11-19");
    expect(dateISO(null)).toBe("—");
    expect(dateLong("2026-11-19")).toMatch(/19 Nov 2026/);
  });

  it("formats date times on a 24-hour clock", () => {
    expect(dateTime("2026-11-19T14:30:00Z")).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  });

  it("describes late days", () => {
    expect(lateLabel(5)).toBe("Late · 5 days");
  });

  it("pluralises nouns", () => {
    expect(plural(1, "deal")).toBe("1 deal");
    expect(plural(3, "deal")).toBe("3 deals");
  });
});
