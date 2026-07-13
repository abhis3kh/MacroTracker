import { NextResponse } from "next/server";
import { createSessionToken, getSessionUser, setSessionCookie, toSessionUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db";
import type { UserGoals, UserProfile } from "@/lib/types";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDatabase();
  const user = await db.users.findById(session.id);
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ user: toSessionUser(user) });
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const profile = body.profile as UserProfile;
    const goals = body.goals as UserGoals;

    if (!profile?.name?.trim()) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    for (const key of ["protein", "fat", "carb", "calories", "fiber", "water"] as const) {
      if (typeof goals[key] !== "number" || goals[key] < 0) {
        return NextResponse.json({ error: `Invalid goal for ${key}` }, { status: 400 });
      }
    }

    const db = getDatabase();
    const user = await db.users.completeOnboarding(session.id, profile, goals);
    const sessionUser = toSessionUser(user);
    const token = await createSessionToken(sessionUser);
    await setSessionCookie(token);

    return NextResponse.json({ user: sessionUser });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Onboarding failed" },
      { status: 500 },
    );
  }
}
