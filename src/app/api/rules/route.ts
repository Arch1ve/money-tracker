import { NextResponse } from "next/server";
import {
  applyRuleToMatchingTransactions,
  createRule,
  deleteRule,
  listRules,
  updateRule,
} from "@/lib/db";
import type { Quality, Rule } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ items: listRules() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.name?.trim() || !body.matchValue?.trim()) {
      return NextResponse.json(
        { error: "Укажите название и условие совпадения" },
        { status: 400 },
      );
    }

    const item = createRule({
      name: body.name,
      matchField: (body.matchField as Rule["matchField"]) ?? "description",
      matchType: (body.matchType as Rule["matchType"]) ?? "contains",
      matchValue: body.matchValue,
      categoryId: body.categoryId ?? null,
      quality: (body.quality as Quality | null) ?? null,
      customLabel: body.customLabel ?? null,
      exclude: Boolean(body.exclude),
      priority: Number(body.priority ?? 100),
      enabled: body.enabled !== false,
    });

    let applied = 0;
    if (body.applyToExisting !== false) {
      applied = applyRuleToMatchingTransactions(item);
    }

    return NextResponse.json({ item, applied });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ошибка создания";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ error: "Не указан id" }, { status: 400 });
    }

    const item = updateRule(Number(body.id), {
      name: body.name,
      matchField: body.matchField,
      matchType: body.matchType,
      matchValue: body.matchValue,
      categoryId: body.categoryId,
      quality: body.quality,
      customLabel: body.customLabel,
      exclude: body.exclude,
      priority: body.priority,
      enabled: body.enabled,
    });

    let applied = 0;
    if (body.applyToExisting) {
      applied = applyRuleToMatchingTransactions(item);
    }

    return NextResponse.json({ item, applied });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ошибка обновления";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get("id"));
    if (!id) {
      return NextResponse.json({ error: "Не указан id" }, { status: 400 });
    }
    deleteRule(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ошибка удаления";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
