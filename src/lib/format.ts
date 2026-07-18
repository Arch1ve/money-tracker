import type { Quality } from "./types";

export function formatMoney(amount: number, currency = "RUB"): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency,
    maximumFractionDigits: abs % 1 === 0 ? 0 : 2,
  }).format(abs);

  if (amount < 0) return `−${formatted}`;
  if (amount > 0) return `+${formatted}`;
  return formatted;
}

export function formatExpense(amount: number): string {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: Math.abs(amount) % 1 === 0 ? 0 : 2,
  }).format(Math.abs(amount));
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export const QUALITY_LABELS: Record<Quality, string> = {
  bad: "Плохие",
  necessary: "Необходимые",
  normal: "Нормальные",
};

export const QUALITY_HINTS: Record<Quality, string> = {
  bad: "Траты, которые хочется сократить",
  necessary: "Обязательные расходы",
  normal: "Обычные разумные траты",
};
