import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db";
import {
  calcLogTotals,
  calcProgress,
  formatDateKey,
  isWithinLast7Days,
} from "@/lib/macros";
import type { MealType } from "@/lib/types";

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") ?? formatDateKey(new Date());

  const db = getDatabase();
  const [dayLog, foods] = await Promise.all([
    db.logs.getDayLog(session.id, date),
    db.foods.findAll(),
  ]);

  const totals = calcLogTotals(dayLog.entries, foods);
  const progress = calcProgress(totals, session.goals);

  return NextResponse.json({
    date,
    entries: dayLog.entries,
    foods,
    totals,
    progress,
    goals: session.goals,
  });
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { date, foodId, quantity, meal } = body as {
      date: string;
      foodId: string;
      quantity: number;
      meal: MealType;
    };

    if (!date || !foodId || !meal || typeof quantity !== "number" || quantity <= 0) {
      return NextResponse.json({ error: "Invalid entry data" }, { status: 400 });
    }

    if (!isWithinLast7Days(date)) {
      return NextResponse.json({ error: "Can only log within the last 7 days" }, { status: 400 });
    }

    const db = getDatabase();
    const food = await db.foods.findById(foodId);
    if (!food) {
      return NextResponse.json({ error: "Food not found" }, { status: 404 });
    }

    const entry = await db.logs.addEntry(session.id, date, { foodId, quantity, meal });
    return NextResponse.json({ entry });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Add failed" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { date, entryId, foodId, quantity, meal } = body;

    if (!date || !entryId) {
      return NextResponse.json({ error: "Date and entryId required" }, { status: 400 });
    }

    if (!isWithinLast7Days(date)) {
      return NextResponse.json({ error: "Can only edit within the last 7 days" }, { status: 400 });
    }

    const db = getDatabase();
    const entry = await db.logs.updateEntry(session.id, date, entryId, {
      foodId,
      quantity,
      meal,
    });

    return NextResponse.json({ entry });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Update failed" },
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
    const date = searchParams.get("date");
    const entryId = searchParams.get("entryId");

    if (!date || !entryId) {
      return NextResponse.json({ error: "Date and entryId required" }, { status: 400 });
    }

    if (!isWithinLast7Days(date)) {
      return NextResponse.json({ error: "Can only delete within the last 7 days" }, { status: 400 });
    }

    const db = getDatabase();
    await db.logs.deleteEntry(session.id, date, entryId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Delete failed" },
      { status: 500 },
    );
  }
}
