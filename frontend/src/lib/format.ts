import { format, parseISO } from "date-fns";

export function money(value: number): string {
  return `£${new Intl.NumberFormat("en-GB").format(value)}`;
}

export function moneyShort(value: number): string {
  if (value >= 1_000_000) return `£${(value / 1_000_000).toFixed(1)}m`;
  if (value >= 1000) return `£${Math.round(value / 1000)}k`;
  return money(value);
}

export function percent(value: number): string {
  return `${value}%`;
}

export function dateISO(value: string | null | undefined): string {
  if (!value) return "—";
  return value.slice(0, 10);
}

export function dateLong(value: string | null | undefined): string {
  if (!value) return "—";
  return format(parseISO(value.slice(0, 10)), "d MMM yyyy");
}

export function dateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return format(parseISO(value), "yyyy-MM-dd HH:mm");
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function lateLabel(days: number): string {
  return `Late · ${days} days`;
}

export function setByHandLabel(): string {
  return "Set by hand";
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}
