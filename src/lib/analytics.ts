import {
  endOfMonth,
  endOfQuarter,
  endOfWeek,
  endOfYear,
  format,
  startOfMonth,
  startOfQuarter,
  startOfWeek,
  startOfYear,
  subMonths,
  subQuarters,
  subWeeks,
  subYears,
} from "date-fns";
import { getDb } from "./db";
import type { AnalyticsSummary, MerchantSpend, Period, Quality } from "./types";

export function resolvePeriodRange(
  period: Period,
  anchor = new Date(),
): { from: string; to: string; label: string } {
  let start: Date;
  let end: Date;

  switch (period) {
    case "week":
      start = startOfWeek(anchor, { weekStartsOn: 1 });
      end = endOfWeek(anchor, { weekStartsOn: 1 });
      break;
    case "month":
      start = startOfMonth(anchor);
      end = endOfMonth(anchor);
      break;
    case "quarter":
      start = startOfQuarter(anchor);
      end = endOfQuarter(anchor);
      break;
    case "year":
      start = startOfYear(anchor);
      end = endOfYear(anchor);
      break;
  }

  return {
    from: start.toISOString(),
    to: end.toISOString(),
    label: `${format(start, "dd.MM.yyyy")} — ${format(end, "dd.MM.yyyy")}`,
  };
}

export function shiftAnchor(period: Period, anchor: Date, direction: -1 | 1): Date {
  if (period === "week") return subWeeks(anchor, -direction);
  if (period === "month") return subMonths(anchor, -direction);
  if (period === "quarter") return subQuarters(anchor, -direction);
  return subYears(anchor, -direction);
}

export function getAnalytics(period: Period, anchorIso?: string): AnalyticsSummary & {
  from: string;
  to: string;
  label: string;
} {
  const anchor = anchorIso ? new Date(anchorIso) : new Date();
  const { from, to, label } = resolvePeriodRange(period, anchor);
  const db = getDb();

  const baseWhere = `
    t.excluded = 0
    AND t.operation_date >= ?
    AND t.operation_date <= ?
    AND t.status = 'OK'
  `;

  const totals = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN amount < 0 THEN -amount ELSE 0 END), 0) AS expense,
         COALESCE(SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END), 0) AS income
       FROM transactions t
       WHERE ${baseWhere}`,
    )
    .get(from, to) as { expense: number; income: number };

  const byQuality = db
    .prepare(
      `SELECT
         COALESCE(t.quality, c.quality, 'normal') AS quality,
         COALESCE(SUM(CASE WHEN t.amount < 0 THEN -t.amount ELSE 0 END), 0) AS total,
         COUNT(*) AS count
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE ${baseWhere} AND t.amount < 0
       GROUP BY COALESCE(t.quality, c.quality, 'normal')
       ORDER BY total DESC`,
    )
    .all(from, to) as { quality: Quality; total: number; count: number }[];

  const byCategory = db
    .prepare(
      `SELECT
         t.category_id AS categoryId,
         COALESCE(c.name, t.bank_category, 'Без категории') AS name,
         COALESCE(t.quality, c.quality) AS quality,
         COALESCE(SUM(-t.amount), 0) AS total,
         COUNT(*) AS count
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE ${baseWhere} AND t.amount < 0
       GROUP BY t.category_id, COALESCE(c.name, t.bank_category, 'Без категории'), COALESCE(t.quality, c.quality)
       ORDER BY total DESC
       LIMIT 20`,
    )
    .all(from, to) as AnalyticsSummary["byCategory"];

  const bucketExpr =
    period === "year"
      ? `strftime('%Y-%m', t.operation_date)`
      : `strftime('%Y-%m-%d', t.operation_date)`;

  const timeline = db
    .prepare(
      `SELECT
         ${bucketExpr} AS date,
         COALESCE(SUM(CASE WHEN amount < 0 THEN -amount ELSE 0 END), 0) AS expense,
         COALESCE(SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END), 0) AS income
       FROM transactions t
       WHERE ${baseWhere}
       GROUP BY date
       ORDER BY date ASC`,
    )
    .all(from, to) as AnalyticsSummary["timeline"];

  const topMerchants = db
    .prepare(
      `SELECT
         COALESCE(NULLIF(t.custom_label, ''), t.merchant) AS merchant,
         COALESCE(SUM(-t.amount), 0) AS total,
         COUNT(*) AS count,
         AVG(-t.amount) AS avgAmount,
         MAX(t.operation_date) AS lastDate
       FROM transactions t
       WHERE ${baseWhere} AND t.amount < 0
       GROUP BY merchant
       ORDER BY total DESC
       LIMIT 12`,
    )
    .all(from, to) as MerchantSpend[];

  return {
    from,
    to,
    label,
    totalExpense: totals.expense,
    totalIncome: totals.income,
    net: totals.income - totals.expense,
    byQuality,
    byCategory,
    timeline,
    topMerchants,
  };
}

export function getMerchantStats(options: {
  period: Period;
  anchorIso?: string;
  search?: string;
}): { from: string; to: string; label: string; items: MerchantSpend[] } {
  const anchor = options.anchorIso ? new Date(options.anchorIso) : new Date();
  const { from, to, label } = resolvePeriodRange(options.period, anchor);
  const db = getDb();

  const params: unknown[] = [from, to];
  let searchSql = "";
  if (options.search) {
    searchSql = "AND (t.merchant LIKE ? OR IFNULL(t.custom_label, '') LIKE ?)";
    const q = `%${options.search}%`;
    params.push(q, q);
  }

  const items = db
    .prepare(
      `SELECT
         COALESCE(NULLIF(t.custom_label, ''), t.merchant) AS merchant,
         COALESCE(SUM(-t.amount), 0) AS total,
         COUNT(*) AS count,
         AVG(-t.amount) AS avgAmount,
         MAX(t.operation_date) AS lastDate
       FROM transactions t
       WHERE t.excluded = 0
         AND t.status = 'OK'
         AND t.amount < 0
         AND t.operation_date >= ?
         AND t.operation_date <= ?
         ${searchSql}
       GROUP BY merchant
       ORDER BY total DESC
       LIMIT 200`,
    )
    .all(...params) as MerchantSpend[];

  return { from, to, label, items };
}

export function getOverviewCounts() {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM transactions) AS transactions,
         (SELECT COUNT(*) FROM categories) AS categories,
         (SELECT COUNT(*) FROM rules WHERE enabled = 1) AS rules,
         (SELECT COUNT(*) FROM imports) AS imports,
         (SELECT MIN(operation_date) FROM transactions) AS firstDate,
         (SELECT MAX(operation_date) FROM transactions) AS lastDate`,
    )
    .get() as {
    transactions: number;
    categories: number;
    rules: number;
    imports: number;
    firstDate: string | null;
    lastDate: string | null;
  };
  return row;
}
