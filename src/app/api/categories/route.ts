import { NextResponse } from "next/server";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from "@/lib/db";
import type { Quality } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ items: listCategories() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Укажите название" }, { status: 400 });
    }

    const item = createCategory({
      name: body.name,
      parentId: body.parentId ?? null,
      quality: (body.quality as Quality) ?? "normal",
      color: body.color ?? null,
    });

    return NextResponse.json({ item });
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

    const item = updateCategory(Number(body.id), {
      name: body.name,
      parentId: body.parentId,
      quality: body.quality,
      color: body.color,
    });

    return NextResponse.json({ item });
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
    deleteCategory(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ошибка удаления";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
