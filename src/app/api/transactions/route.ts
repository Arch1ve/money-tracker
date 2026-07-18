import { NextResponse } from "next/server";
import { listTransactions, updateTransaction } from "@/lib/db";
import type { Quality } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const quality = searchParams.get("quality") as Quality | "unset" | null;

  const data = listTransactions({
    limit: Number(searchParams.get("limit") ?? 100),
    offset: Number(searchParams.get("offset") ?? 0),
    search: searchParams.get("search") ?? undefined,
    quality: quality ?? undefined,
    categoryId: searchParams.get("categoryId")
      ? Number(searchParams.get("categoryId"))
      : undefined,
    merchant: searchParams.get("merchant") ?? undefined,
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
    includeExcluded: searchParams.get("includeExcluded") === "1",
  });

  return NextResponse.json(data);
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ error: "Не указан id" }, { status: 400 });
    }

    const updated = updateTransaction(Number(body.id), {
      categoryId: body.categoryId,
      quality: body.quality,
      customLabel: body.customLabel,
      excluded: body.excluded,
      merchant: body.merchant,
    });

    return NextResponse.json({ item: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ошибка обновления";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
