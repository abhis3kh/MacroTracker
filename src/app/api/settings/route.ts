import { NextResponse } from "next/server";
import { createSessionToken, getSessionUser, setSessionCookie, toSessionUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db";
import type { UserGoals } from "@/lib/types";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ goals: session.goals, profile: session.profile });
}

export async function PUT(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const goals = body.goals as UserGoals;
    const profile = body.profile;

    const db = getDatabase();
    let user = await db.users.findById(session.id);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (profile) {
      user = await db.users.updateProfile(session.id, profile, goals ?? user.goals);
    } else if (goals) {
      user = await db.users.updateGoals(session.id, goals);
    }

    const sessionUser = toSessionUser(user);
    const token = await createSessionToken(sessionUser);
    await setSessionCookie(token);

    return NextResponse.json({ user: sessionUser });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Update failed" },
      { status: 500 },
    );
  }
}
