"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { GoalWizard } from "@/components/GoalWizard";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { SessionUser, UserGoals } from "@/lib/types";
import { MACRO_LABELS } from "@/lib/types";
import { MACRO_KEYS } from "@/lib/macros";

export default function SettingsPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [goals, setGoals] = useState<UserGoals | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/onboarding");
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
      setGoals(data.user.goals);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveGoals(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !goals) return;
    setError("");
    setMessage("");

    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: user.profile, goals }),
    });

    if (!res.ok) {
      const json = await res.json();
      setError(json.error ?? "Failed to save");
      return;
    }
    setMessage("Settings saved");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  if (!user || !goals) {
    return <div className="px-4 py-12 text-center text-muted">Loading...</div>;
  }

  return (
    <main className="px-4 py-6">
      <header className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-sm text-muted">Hi, {user.profile.name}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="text-sm text-muted hover:text-danger"
        >
          Log out
        </button>
      </header>

      <Link
        href="/foods"
        className="mb-6 flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-4 transition hover:bg-card-hover"
      >
        <div>
          <p className="font-medium">Food Library</p>
          <p className="text-sm text-muted">Add or edit foods with macro details</p>
        </div>
        <span className="text-muted">→</span>
      </Link>

      <section className="mb-6 rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-1 font-semibold">Theme</h2>
        <p className="mb-3 text-sm text-muted">Sage, dark, white, or matrix green</p>
        <ThemeToggle />
      </section>

      {message && <p className="mb-4 text-sm text-success">{message}</p>}
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <form onSubmit={saveGoals} className="flex flex-col gap-4">
        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="mb-3 font-semibold">Profile</h2>
          <input
            value={user.profile.name}
            onChange={(e) =>
              setUser({ ...user, profile: { ...user.profile, name: e.target.value } })
            }
            className="mb-3 w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              placeholder="Weight kg"
              value={user.profile.weightKg ?? ""}
              onChange={(e) =>
                setUser({
                  ...user,
                  profile: {
                    ...user.profile,
                    weightKg: e.target.value ? Number(e.target.value) : undefined,
                  },
                })
              }
              className="rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
            />
            <input
              type="number"
              placeholder="Height cm"
              value={user.profile.heightCm ?? ""}
              onChange={(e) =>
                setUser({
                  ...user,
                  profile: {
                    ...user.profile,
                    heightCm: e.target.value ? Number(e.target.value) : undefined,
                  },
                })
              }
              className="rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
            />
            <input
              type="number"
              min="14"
              max="100"
              placeholder="Age"
              value={user.profile.age ?? ""}
              onChange={(e) =>
                setUser({
                  ...user,
                  profile: {
                    ...user.profile,
                    age: e.target.value ? Number(e.target.value) : undefined,
                  },
                })
              }
              className="rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
            />
            <select
              value={user.profile.biologicalSex ?? ""}
              onChange={(e) =>
                setUser({
                  ...user,
                  profile: {
                    ...user.profile,
                    biologicalSex: e.target.value === "" ? undefined : e.target.value as "female" | "male",
                  },
                })
              }
              className="rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
            >
              <option value="">Sex for TDEE estimate</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="mb-3 font-semibold">Daily goals</h2>
          <GoalWizard
            profile={user.profile}
            onApply={(profile, recommendedGoals) => {
              setUser({ ...user, profile });
              setGoals(recommendedGoals);
              setMessage("Recommended goals applied. Save changes to keep them.");
            }}
          />
          <div className="grid grid-cols-2 gap-3">
            {MACRO_KEYS.map((key) => (
              <div key={key}>
                <label className="mb-1 block text-xs text-muted">
                  {MACRO_LABELS[key].label}
                </label>
                <input
                  type="number"
                  min="0"
                  value={goals[key]}
                  onChange={(e) =>
                    setGoals({ ...goals, [key]: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
                />
              </div>
            ))}
          </div>
        </section>

        <button type="submit" className="rounded-xl bg-accent py-3 font-semibold text-on-accent">
          Save changes
        </button>
      </form>
    </main>
  );
}
