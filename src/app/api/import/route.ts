import { NextResponse } from "next/server";
import { importTbankCsv } from "@/lib/csv";
import { listImports } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ imports: listImports() });
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Файл не передан" }, { status: 400 });
    }

    const content = await file.text();
    if (!content.includes("Дата операции") || !content.includes("Описание")) {
      return NextResponse.json(
        { error: "Похоже, это не выгрузка операций Т-Банка" },
        { status: 400 },
      );
    }

    const result = importTbankCsv(content, file.name || "operations.csv");
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ошибка импорта";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
