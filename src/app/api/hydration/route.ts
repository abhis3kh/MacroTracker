import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db";
import { formatDateKey, isWithinLast7Days } from "@/lib/macros";

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const date = body.date ?? formatDateKey(new Date());
    const waterMl = Number(body.waterMl);

    if (!isWithinLast7Days(date)) {
      return NextResponse.json({ error: "Can only log within the last 7 days" }, { status: 400 });
    }

    if (!Number.isFinite(waterMl) || waterMl <= 0 || waterMl > 10000) {
      return NextResponse.json({ error: "Enter a water amount between 1 and 10,000 ml" }, { status: 400 });
    }

    const db = getDatabase();
    const entry = await db.logs.addHydration(session.id, date, Math.round(waterMl));
    return NextResponse.json({ entry });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Hydration log failed" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") ?? formatDateKey(new Date());
    const waterMl = Number(searchParams.get("waterMl"));

    if (!isWithinLast7Days(date)) {
      return NextResponse.json({ error: "Can only change the last 7 days" }, { status: 400 });
    }

    if (!Number.isFinite(waterMl) || waterMl <= 0 || waterMl > 10000) {
      return NextResponse.json({ error: "Enter a water amount between 1 and 10,000 ml" }, { status: 400 });
    }

    const db = getDatabase();
    const removed = await db.logs.removeHydration(session.id, date, Math.round(waterMl));
    if (removed === 0) {
      return NextResponse.json(
        { error: "There is not enough quick water logged to decrease that amount" },
        { status: 400 },
      );
    }

    return NextResponse.json({ removed });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Hydration update failed" },
      { status: 500 },
    );
  }
}
