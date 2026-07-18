/**
 * End-to-end lib smoke against SQLite using tsx-free approach:
 * spins nothing; uses API after server start is preferred.
 * This file validates fixture shape only when run standalone.
 */
import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";

const csvPath = path.join(process.cwd(), "fixtures/sample-tbank.csv");
const content = fs.readFileSync(csvPath, "utf8");
const parsed = Papa.parse(content, { header: true, delimiter: ";", skipEmptyLines: true });
const rows = parsed.data.filter((r) => r["Описание"] && r["Сумма операции"]);

function parseRuNumber(value) {
  if (!value) return null;
  const num = Number(String(value).trim().replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(num) ? num : null;
}

let expenses = 0;
for (const row of rows) {
  const amount = parseRuNumber(row["Сумма операции"]);
  if (amount != null && amount < 0) expenses += -amount;
}

console.log(JSON.stringify({ rows: rows.length, expenses: Math.round(expenses) }, null, 2));
if (rows.length < 800) process.exit(1);
console.log("fixture ok");
