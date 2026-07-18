import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import type { Category, ImportBatch, Quality, Rule, Transaction } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "money.db");

let dbInstance: Database.Database | null = null;

const DEFAULT_CATEGORIES: { name: string; quality: Quality; color: string }[] = [
  { name: "Супермаркеты", quality: "necessary", color: "#2F6F5E" },
  { name: "Фастфуд", quality: "bad", color: "#C45C3E" },
  { name: "Рестораны", quality: "normal", color: "#B8860B" },
  { name: "Такси", quality: "bad", color: "#D97706" },
  { name: "Местный транспорт", quality: "necessary", color: "#3B6D8C" },
  { name: "Мобильная связь", quality: "necessary", color: "#4B5563" },
  { name: "Жильё", quality: "necessary", color: "#1F4E5F" },
  { name: "Здоровье", quality: "necessary", color: "#0F766E" },
  { name: "Развлечения", quality: "bad", color: "#9A3412" },
  { name: "Образование", quality: "necessary", color: "#1D4ED8" },
  { name: "Маркетплейсы", quality: "normal", color: "#6B7280" },
  { name: "Переводы", quality: "normal", color: "#64748B" },
  { name: "Сервис", quality: "normal", color: "#57534E" },
  { name: "Финансы", quality: "normal", color: "#334155" },
  { name: "Прочее", quality: "normal", color: "#78716C" },
];

function migrate(db: Database.Database) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      quality TEXT NOT NULL DEFAULT 'normal' CHECK(quality IN ('bad', 'necessary', 'normal')),
      color TEXT,
      is_system INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS imports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      imported_at TEXT NOT NULL DEFAULT (datetime('now')),
      rows_total INTEGER NOT NULL DEFAULT 0,
      rows_added INTEGER NOT NULL DEFAULT 0,
      rows_skipped INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fingerprint TEXT NOT NULL UNIQUE,
      operation_date TEXT NOT NULL,
      payment_date TEXT,
      card_number TEXT,
      status TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'RUB',
      payment_amount REAL,
      payment_currency TEXT,
      cashback REAL,
      bank_category TEXT,
      mcc TEXT,
      description TEXT NOT NULL,
      merchant TEXT NOT NULL,
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      quality TEXT CHECK(quality IS NULL OR quality IN ('bad', 'necessary', 'normal')),
      custom_label TEXT,
      is_transfer INTEGER NOT NULL DEFAULT 0,
      excluded INTEGER NOT NULL DEFAULT 0,
      import_id INTEGER REFERENCES imports(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      match_field TEXT NOT NULL DEFAULT 'description' CHECK(match_field IN ('description', 'merchant', 'bank_category')),
      match_type TEXT NOT NULL DEFAULT 'contains' CHECK(match_type IN ('exact', 'contains', 'starts_with')),
      match_value TEXT NOT NULL,
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      quality TEXT CHECK(quality IS NULL OR quality IN ('bad', 'necessary', 'normal')),
      custom_label TEXT,
      exclude INTEGER NOT NULL DEFAULT 0,
      priority INTEGER NOT NULL DEFAULT 100,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(operation_date);
    CREATE INDEX IF NOT EXISTS idx_transactions_merchant ON transactions(merchant);
    CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
    CREATE INDEX IF NOT EXISTS idx_rules_priority ON rules(priority DESC, id ASC);
  `);

  const count = db.prepare("SELECT COUNT(*) AS c FROM categories").get() as { c: number };
  if (count.c === 0) {
    const insert = db.prepare(
      "INSERT INTO categories (name, quality, color, is_system) VALUES (?, ?, ?, 1)",
    );
    const seed = db.transaction(() => {
      for (const cat of DEFAULT_CATEGORIES) {
        insert.run(cat.name, cat.quality, cat.color);
      }
    });
    seed();
  }
}

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  dbInstance = new Database(DB_PATH);
  migrate(dbInstance);
  return dbInstance;
}

function mapCategory(row: Record<string, unknown>): Category {
  return {
    id: row.id as number,
    name: row.name as string,
    parentId: (row.parent_id as number | null) ?? null,
    quality: row.quality as Quality,
    color: (row.color as string | null) ?? null,
    isSystem: Boolean(row.is_system),
    createdAt: row.created_at as string,
    transactionCount: row.transaction_count as number | undefined,
  };
}

function mapTransaction(row: Record<string, unknown>): Transaction {
  return {
    id: row.id as number,
    fingerprint: row.fingerprint as string,
    operationDate: row.operation_date as string,
    paymentDate: (row.payment_date as string | null) ?? null,
    cardNumber: (row.card_number as string | null) ?? null,
    status: row.status as string,
    amount: row.amount as number,
    currency: row.currency as string,
    paymentAmount: (row.payment_amount as number | null) ?? null,
    paymentCurrency: (row.payment_currency as string | null) ?? null,
    cashback: (row.cashback as number | null) ?? null,
    bankCategory: (row.bank_category as string | null) ?? null,
    mcc: (row.mcc as string | null) ?? null,
    description: row.description as string,
    merchant: row.merchant as string,
    categoryId: (row.category_id as number | null) ?? null,
    quality: (row.quality as Quality | null) ?? null,
    customLabel: (row.custom_label as string | null) ?? null,
    isTransfer: Boolean(row.is_transfer),
    excluded: Boolean(row.excluded),
    importId: (row.import_id as number | null) ?? null,
    createdAt: row.created_at as string,
    categoryName: (row.category_name as string | null) ?? null,
    categoryQuality: (row.category_quality as Quality | null) ?? null,
  };
}

function mapRule(row: Record<string, unknown>): Rule {
  return {
    id: row.id as number,
    name: row.name as string,
    matchField: row.match_field as Rule["matchField"],
    matchType: row.match_type as Rule["matchType"],
    matchValue: row.match_value as string,
    categoryId: (row.category_id as number | null) ?? null,
    quality: (row.quality as Quality | null) ?? null,
    customLabel: (row.custom_label as string | null) ?? null,
    exclude: Boolean(row.exclude),
    priority: row.priority as number,
    enabled: Boolean(row.enabled),
    createdAt: row.created_at as string,
    categoryName: (row.category_name as string | null) ?? null,
  };
}

export function listCategories(): Category[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM transactions t WHERE t.category_id = c.id) AS transaction_count
       FROM categories c
       ORDER BY c.parent_id IS NOT NULL, c.name COLLATE NOCASE`,
    )
    .all() as Record<string, unknown>[];

  const mapped = rows.map(mapCategory);
  const roots = mapped.filter((c) => c.parentId == null);
  const children = mapped.filter((c) => c.parentId != null);

  return roots.map((root) => ({
    ...root,
    children: children.filter((child) => child.parentId === root.id),
  }));
}

export function createCategory(input: {
  name: string;
  parentId?: number | null;
  quality?: Quality;
  color?: string | null;
}): Category {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO categories (name, parent_id, quality, color, is_system)
       VALUES (?, ?, ?, ?, 0)`,
    )
    .run(
      input.name.trim(),
      input.parentId ?? null,
      input.quality ?? "normal",
      input.color ?? null,
    );

  const row = db
    .prepare("SELECT * FROM categories WHERE id = ?")
    .get(result.lastInsertRowid) as Record<string, unknown>;
  return mapCategory(row);
}

export function updateCategory(
  id: number,
  input: Partial<{ name: string; parentId: number | null; quality: Quality; color: string | null }>,
): Category {
  const db = getDb();
  const current = db.prepare("SELECT * FROM categories WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!current) throw new Error("Категория не найдена");

  db.prepare(
    `UPDATE categories
     SET name = ?, parent_id = ?, quality = ?, color = ?
     WHERE id = ?`,
  ).run(
    input.name?.trim() ?? current.name,
    input.parentId !== undefined ? input.parentId : current.parent_id,
    input.quality ?? current.quality,
    input.color !== undefined ? input.color : current.color,
    id,
  );

  const row = db.prepare("SELECT * FROM categories WHERE id = ?").get(id) as Record<string, unknown>;
  return mapCategory(row);
}

export function deleteCategory(id: number): void {
  const db = getDb();
  db.prepare("UPDATE transactions SET category_id = NULL WHERE category_id = ?").run(id);
  db.prepare("UPDATE categories SET parent_id = NULL WHERE parent_id = ?").run(id);
  db.prepare("DELETE FROM categories WHERE id = ?").run(id);
}

export function findCategoryByName(name: string): Category | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM categories WHERE lower(name) = lower(?) LIMIT 1")
    .get(name.trim()) as Record<string, unknown> | undefined;
  return row ? mapCategory(row) : null;
}

export function ensureCategory(name: string, quality: Quality = "normal"): Category {
  const existing = findCategoryByName(name);
  if (existing) return existing;
  return createCategory({ name, quality, color: null });
}

export function listRules(): Rule[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.*, c.name AS category_name
       FROM rules r
       LEFT JOIN categories c ON c.id = r.category_id
       ORDER BY r.priority DESC, r.id ASC`,
    )
    .all() as Record<string, unknown>[];
  return rows.map(mapRule);
}

export function createRule(input: Omit<Rule, "id" | "createdAt" | "categoryName" | "enabled"> & {
  enabled?: boolean;
}): Rule {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO rules
        (name, match_field, match_type, match_value, category_id, quality, custom_label, exclude, priority, enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.name.trim(),
      input.matchField,
      input.matchType,
      input.matchValue.trim(),
      input.categoryId,
      input.quality,
      input.customLabel,
      input.exclude ? 1 : 0,
      input.priority,
      input.enabled === false ? 0 : 1,
    );

  const row = db
    .prepare(
      `SELECT r.*, c.name AS category_name
       FROM rules r
       LEFT JOIN categories c ON c.id = r.category_id
       WHERE r.id = ?`,
    )
    .get(result.lastInsertRowid) as Record<string, unknown>;
  return mapRule(row);
}

export function updateRule(
  id: number,
  input: Partial<{
    name: string;
    matchField: Rule["matchField"];
    matchType: Rule["matchType"];
    matchValue: string;
    categoryId: number | null;
    quality: Quality | null;
    customLabel: string | null;
    exclude: boolean;
    priority: number;
    enabled: boolean;
  }>,
): Rule {
  const db = getDb();
  const current = db.prepare("SELECT * FROM rules WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!current) throw new Error("Правило не найдено");

  db.prepare(
    `UPDATE rules
     SET name = ?, match_field = ?, match_type = ?, match_value = ?,
         category_id = ?, quality = ?, custom_label = ?, exclude = ?,
         priority = ?, enabled = ?
     WHERE id = ?`,
  ).run(
    input.name?.trim() ?? current.name,
    input.matchField ?? current.match_field,
    input.matchType ?? current.match_type,
    input.matchValue?.trim() ?? current.match_value,
    input.categoryId !== undefined ? input.categoryId : current.category_id,
    input.quality !== undefined ? input.quality : current.quality,
    input.customLabel !== undefined ? input.customLabel : current.custom_label,
    input.exclude !== undefined ? (input.exclude ? 1 : 0) : current.exclude,
    input.priority ?? current.priority,
    input.enabled !== undefined ? (input.enabled ? 1 : 0) : current.enabled,
    id,
  );

  const row = db
    .prepare(
      `SELECT r.*, c.name AS category_name
       FROM rules r
       LEFT JOIN categories c ON c.id = r.category_id
       WHERE r.id = ?`,
    )
    .get(id) as Record<string, unknown>;
  return mapRule(row);
}

export function deleteRule(id: number): void {
  getDb().prepare("DELETE FROM rules WHERE id = ?").run(id);
}

export function listTransactions(filters: {
  limit?: number;
  offset?: number;
  search?: string;
  quality?: Quality | "unset";
  categoryId?: number;
  merchant?: string;
  from?: string;
  to?: string;
  includeExcluded?: boolean;
}): { items: Transaction[]; total: number } {
  const db = getDb();
  const where: string[] = [];
  const params: unknown[] = [];

  if (!filters.includeExcluded) {
    where.push("t.excluded = 0");
  }
  if (filters.search) {
    where.push("(t.description LIKE ? OR t.merchant LIKE ? OR IFNULL(t.custom_label, '') LIKE ?)");
    const q = `%${filters.search}%`;
    params.push(q, q, q);
  }
  if (filters.quality === "unset") {
    where.push("t.quality IS NULL AND (c.quality IS NULL)");
  } else if (filters.quality) {
    where.push("COALESCE(t.quality, c.quality) = ?");
    params.push(filters.quality);
  }
  if (filters.categoryId) {
    where.push("t.category_id = ?");
    params.push(filters.categoryId);
  }
  if (filters.merchant) {
    where.push("t.merchant = ?");
    params.push(filters.merchant);
  }
  if (filters.from) {
    where.push("t.operation_date >= ?");
    params.push(filters.from);
  }
  if (filters.to) {
    where.push("t.operation_date <= ?");
    params.push(filters.to);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = (
    db
      .prepare(
        `SELECT COUNT(*) AS c
         FROM transactions t
         LEFT JOIN categories c ON c.id = t.category_id
         ${whereSql}`,
      )
      .get(...params) as { c: number }
  ).c;

  const limit = filters.limit ?? 100;
  const offset = filters.offset ?? 0;
  const rows = db
    .prepare(
      `SELECT t.*, c.name AS category_name, c.quality AS category_quality
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       ${whereSql}
       ORDER BY t.operation_date DESC, t.id DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, limit, offset) as Record<string, unknown>[];

  return { items: rows.map(mapTransaction), total };
}

export function updateTransaction(
  id: number,
  input: Partial<{
    categoryId: number | null;
    quality: Quality | null;
    customLabel: string | null;
    excluded: boolean;
    merchant: string;
  }>,
): Transaction {
  const db = getDb();
  const current = db.prepare("SELECT * FROM transactions WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!current) throw new Error("Транзакция не найдена");

  db.prepare(
    `UPDATE transactions
     SET category_id = ?, quality = ?, custom_label = ?, excluded = ?, merchant = ?
     WHERE id = ?`,
  ).run(
    input.categoryId !== undefined ? input.categoryId : current.category_id,
    input.quality !== undefined ? input.quality : current.quality,
    input.customLabel !== undefined ? input.customLabel : current.custom_label,
    input.excluded !== undefined ? (input.excluded ? 1 : 0) : current.excluded,
    input.merchant?.trim() ?? current.merchant,
    id,
  );

  const row = db
    .prepare(
      `SELECT t.*, c.name AS category_name, c.quality AS category_quality
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.id = ?`,
    )
    .get(id) as Record<string, unknown>;
  return mapTransaction(row);
}

export function createImport(filename: string): number {
  const result = getDb()
    .prepare("INSERT INTO imports (filename) VALUES (?)")
    .run(filename);
  return Number(result.lastInsertRowid);
}

export function finishImport(
  id: number,
  stats: { rowsTotal: number; rowsAdded: number; rowsSkipped: number },
): ImportBatch {
  const db = getDb();
  db.prepare(
    `UPDATE imports SET rows_total = ?, rows_added = ?, rows_skipped = ? WHERE id = ?`,
  ).run(stats.rowsTotal, stats.rowsAdded, stats.rowsSkipped, id);

  const row = db.prepare("SELECT * FROM imports WHERE id = ?").get(id) as Record<string, unknown>;
  return {
    id: row.id as number,
    filename: row.filename as string,
    importedAt: row.imported_at as string,
    rowsTotal: row.rows_total as number,
    rowsAdded: row.rows_added as number,
    rowsSkipped: row.rows_skipped as number,
  };
}

export function listImports(): ImportBatch[] {
  const rows = getDb()
    .prepare("SELECT * FROM imports ORDER BY imported_at DESC")
    .all() as Record<string, unknown>[];
  return rows.map((row) => ({
    id: row.id as number,
    filename: row.filename as string,
    importedAt: row.imported_at as string,
    rowsTotal: row.rows_total as number,
    rowsAdded: row.rows_added as number,
    rowsSkipped: row.rows_skipped as number,
  }));
}

export function insertTransactionRow(input: {
  fingerprint: string;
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
  categoryId: number | null;
  quality: Quality | null;
  customLabel: string | null;
  isTransfer: boolean;
  excluded: boolean;
  importId: number;
}): { added: boolean; id: number | null } {
  const db = getDb();
  try {
    const result = db
      .prepare(
        `INSERT INTO transactions (
          fingerprint, operation_date, payment_date, card_number, status,
          amount, currency, payment_amount, payment_currency, cashback,
          bank_category, mcc, description, merchant, category_id, quality,
          custom_label, is_transfer, excluded, import_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.fingerprint,
        input.operationDate,
        input.paymentDate,
        input.cardNumber,
        input.status,
        input.amount,
        input.currency,
        input.paymentAmount,
        input.paymentCurrency,
        input.cashback,
        input.bankCategory,
        input.mcc,
        input.description,
        input.merchant,
        input.categoryId,
        input.quality,
        input.customLabel,
        input.isTransfer ? 1 : 0,
        input.excluded ? 1 : 0,
        input.importId,
      );
    return { added: true, id: Number(result.lastInsertRowid) };
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE")) {
      return { added: false, id: null };
    }
    throw error;
  }
}

export function getTransactionById(id: number): Transaction | null {
  const row = getDb()
    .prepare(
      `SELECT t.*, c.name AS category_name, c.quality AS category_quality
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.id = ?`,
    )
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapTransaction(row) : null;
}

export function applyRuleToMatchingTransactions(rule: Rule): number {
  const db = getDb();
  const fieldMap = {
    description: "description",
    merchant: "merchant",
    bank_category: "bank_category",
  } as const;
  const column = fieldMap[rule.matchField];

  let matcherSql = "";
  if (rule.matchType === "exact") matcherSql = `lower(${column}) = lower(?)`;
  else if (rule.matchType === "starts_with") matcherSql = `lower(${column}) LIKE lower(?) || '%'`;
  else matcherSql = `lower(${column}) LIKE '%' || lower(?) || '%'`;

  const result = db
    .prepare(
      `UPDATE transactions
       SET category_id = COALESCE(?, category_id),
           quality = COALESCE(?, quality),
           custom_label = COALESCE(?, custom_label),
           excluded = CASE WHEN ? = 1 THEN 1 ELSE excluded END
       WHERE ${matcherSql}`,
    )
    .run(
      rule.categoryId,
      rule.quality,
      rule.customLabel,
      rule.exclude ? 1 : 0,
      rule.matchValue,
    );

  return result.changes;
}
