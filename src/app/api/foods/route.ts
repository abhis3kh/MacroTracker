import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db";
import { calcCaloriesFromMacros } from "@/lib/macros";
import type { FoodInput } from "@/lib/types";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDatabase();
  const foods = await db.foods.findAll();
  return NextResponse.json({ foods: Object.values(foods) });
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as FoodInput;
    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Food name required" }, { status: 400 });
    }

    if (body.caloriesAuto) {
      body.calories = calcCaloriesFromMacros(body);
    }

    const db = getDatabase();
    const food = await db.foods.create(body);
    return NextResponse.json({ food });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Create failed" },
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
    const body = (await request.json()) as FoodInput & { id: string };
    if (!body.id) {
      return NextResponse.json({ error: "Food id required" }, { status: 400 });
    }

    if (body.caloriesAuto) {
      body.calories = calcCaloriesFromMacros(body);
    }

    const db = getDatabase();
    const food = await db.foods.update(body.id, body);
    return NextResponse.json({ food });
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
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Food id required" }, { status: 400 });
    }

    const db = getDatabase();
    await db.foods.delete(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Delete failed" },
      { status: 500 },
    );
  }
}
