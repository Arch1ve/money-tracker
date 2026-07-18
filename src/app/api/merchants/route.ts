import { NextResponse } from "next/server";
import { getMerchantStats } from "@/lib/analytics";
import type { Period } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const period = (searchParams.get("period") as Period) || "month";
  const anchor = searchParams.get("anchor") ?? undefined;
  const search = searchParams.get("search") ?? undefined;

  if (!["week", "month", "quarter", "year"].includes(period)) {
    return NextResponse.json({ error: "Некорректный период" }, { status: 400 });
  }

  return NextResponse.json(getMerchantStats({ period, anchorIso: anchor, search }));
}
