import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";

const csvPath = path.join(process.cwd(), "fixtures/sample-tbank.csv");
const content = fs.readFileSync(csvPath, "utf8");
const parsed = Papa.parse(content, { header: true, delimiter: ";", skipEmptyLines: true });

if (parsed.errors.length) {
  console.error(parsed.errors);
  process.exit(1);
}

const rows = parsed.data.filter((r) => r["Описание"] && r["Сумма операции"]);
console.log(`parsed rows: ${rows.length}`);
if (rows.length < 100) {
  console.error("expected hundreds of rows");
  process.exit(1);
}

const hasMarina = rows.some((r) => String(r["Описание"]).includes("Марина Г."));
if (!hasMarina) {
  console.error("expected transfer recipient in fixture");
  process.exit(1);
}

console.log("smoke ok");
