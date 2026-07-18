import { createHash } from "node:crypto";
import Papa from "papaparse";
import {
  createImport,
  ensureCategory,
  finishImport,
  insertTransactionRow,
  listRules,
} from "./db";
import { applyRulesToDraft } from "./rules";
import type { Quality } from "./types";

const OWN_ACCOUNT_PATTERNS = [
  "между своими счетами",
  "перевод кэшбэка",
  "зачисление кэшбэка",
  "пополнение брокерского счета",
];

export interface ParsedRow {
  operationDate: string;
  paymentDate: string | null;
  cardNumber: string | null;
  status: string;
  amount: number;
  currency: string;
  paymentAmount: number | null;
  paymentCurrency: string | null;
  cashback: number | null;
  bankCategory: string | null;
  mcc: string | null;
  description: string;
  merchant: string;
  fingerprint: string;
  isTransfer: boolean;
  excluded: boolean;
}

function parseRuNumber(value: string | undefined | null): number | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace(/\s/g, "").replace(",", ".");
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function parseOperationDate(value: string): string {
  // "18.07.2026 22:33:06" or "18.07.2026"
  const [datePart, timePart = "00:00:00"] = value.trim().split(/\s+/);
  const [day, month, year] = datePart.split(".");
  if (!day || !month || !year) return value;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T${timePart}`;
}

function parsePaymentDate(value: string | undefined | null): string | null {
  if (!value?.trim()) return null;
  const [day, month, year] = value.trim().split(".");
  if (!day || !month || !year) return value;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function normalizeMerchant(description: string): string {
  return description.replace(/\s+/g, " ").trim();
}

function shouldExcludeByDefault(description: string, bankCategory: string | null): boolean {
  const lower = description.toLowerCase();
  if (OWN_ACCOUNT_PATTERNS.some((p) => lower.includes(p))) return true;
  if (bankCategory === "Пополнения" || bankCategory === "Бонусы") return true;
  return false;
}

function fingerprintOf(row: {
  operationDate: string;
  amount: number;
  description: string;
  cardNumber: string | null;
  status: string;
  paymentAmount: number | null;
}): string {
  const raw = [
    row.operationDate,
    row.amount.toFixed(2),
    row.description,
    row.cardNumber ?? "",
    row.status,
    row.paymentAmount?.toFixed(2) ?? "",
  ].join("|");
  return createHash("sha256").update(raw).digest("hex");
}

export function parseTbankCsv(content: string): ParsedRow[] {
  const parsed = Papa.parse<Record<string, string>>(content, {
    header: true,
    delimiter: ";",
    skipEmptyLines: true,
  });

  if (parsed.errors.length) {
    const first = parsed.errors[0];
    throw new Error(`Ошибка разбора CSV: ${first.message}`);
  }

  const rows: ParsedRow[] = [];

  for (const raw of parsed.data) {
    const description = (raw["Описание"] ?? "").trim();
    const amount = parseRuNumber(raw["Сумма операции"]);
    const operationRaw = (raw["Дата операции"] ?? "").trim();
    if (!description || amount == null || !operationRaw) continue;

    const bankCategory = (raw["Категория"] ?? "").trim() || null;
    const operationDate = parseOperationDate(operationRaw);
    const paymentAmount = parseRuNumber(raw["Сумма платежа"]);
    const cardNumber = (raw["Номер карты"] ?? "").trim() || null;
    const status = (raw["Статус"] ?? "OK").trim() || "OK";
    const merchant = normalizeMerchant(description);
    const isTransfer = bankCategory === "Переводы" || bankCategory === "Пополнения";

    rows.push({
      operationDate,
      paymentDate: parsePaymentDate(raw["Дата платежа"]),
      cardNumber,
      status,
      amount,
      currency: (raw["Валюта операции"] ?? "RUB").trim() || "RUB",
      paymentAmount,
      paymentCurrency: (raw["Валюта платежа"] ?? "").trim() || null,
      cashback: parseRuNumber(raw["Кэшбэк"]),
      bankCategory,
      mcc: (raw["MCC"] ?? "").trim() || null,
      description,
      merchant,
      fingerprint: fingerprintOf({
        operationDate,
        amount,
        description,
        cardNumber,
        status,
        paymentAmount,
      }),
      isTransfer,
      excluded: shouldExcludeByDefault(description, bankCategory),
    });
  }

  return rows;
}

export function importTbankCsv(content: string, filename: string) {
  const rows = parseTbankCsv(content);
  const importId = createImport(filename);
  const rules = listRules().filter((r) => r.enabled);

  let rowsAdded = 0;
  let rowsSkipped = 0;

  for (const row of rows) {
    let categoryId: number | null = null;
    let quality: Quality | null = null;

    if (row.bankCategory) {
      const bankCat = ensureCategory(row.bankCategory);
      categoryId = bankCat.id;
      quality = bankCat.quality;
    }

    const ruled = applyRulesToDraft(
      {
        description: row.description,
        merchant: row.merchant,
        bankCategory: row.bankCategory,
        categoryId,
        quality,
        customLabel: null,
        excluded: row.excluded,
      },
      rules,
    );

    const result = insertTransactionRow({
      fingerprint: row.fingerprint,
      operationDate: row.operationDate,
      paymentDate: row.paymentDate,
      cardNumber: row.cardNumber,
      status: row.status,
      amount: row.amount,
      currency: row.currency,
      paymentAmount: row.paymentAmount,
      paymentCurrency: row.paymentCurrency,
      cashback: row.cashback,
      bankCategory: row.bankCategory,
      mcc: row.mcc,
      description: row.description,
      merchant: row.merchant,
      categoryId: ruled.categoryId,
      quality: ruled.quality,
      customLabel: ruled.customLabel,
      isTransfer: row.isTransfer,
      excluded: ruled.excluded,
      importId,
    });

    if (result.added) rowsAdded += 1;
    else rowsSkipped += 1;
  }

  return finishImport(importId, {
    rowsTotal: rows.length,
    rowsAdded,
    rowsSkipped,
  });
}
