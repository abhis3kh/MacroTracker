import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { SessionUser } from "../types";

const COOKIE_NAME = "macro_track_session";
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "macro-track-dev-secret-change-in-production",
);

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({ user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(JWT_SECRET);
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return (payload.user as SessionUser) ?? null;
  } catch {
    return null;
  }
}

export function toSessionUser(user: {
  id: string;
  email: string;
  profile: SessionUser["profile"];
  goals: SessionUser["goals"];
  onboardingComplete: boolean;
}): SessionUser {
  return {
    id: user.id,
    email: user.email,
    profile: user.profile,
    goals: user.goals,
    onboardingComplete: user.onboardingComplete,
  };
}
