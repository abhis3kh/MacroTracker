"use client";

import { useState } from "react";
import { GoalWizard } from "@/components/GoalWizard";
import type { UserGoals, UserProfile } from "@/lib/types";
import { MACRO_LABELS } from "@/lib/types";
import { MACRO_KEYS } from "@/lib/macros";

const emptyGoals: UserGoals = {
  protein: 150,
  fat: 65,
  carb: 200,
  calories: 2000,
  fiber: 30,
  water: 3000,
};

export default function OnboardingPage() {
  const [name, setName] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [age, setAge] = useState("");
  const [biologicalSex, setBiologicalSex] = useState<UserProfile["biologicalSex"]>();
  const [activityLevel, setActivityLevel] = useState<UserProfile["activityLevel"]>();
  const [goalIntent, setGoalIntent] = useState<UserProfile["goalIntent"]>();
  const [goals, setGoals] = useState<UserGoals>(emptyGoals);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const profile: UserProfile = {
    name: name.trim(),
    weightKg: weightKg ? Number(weightKg) : undefined,
    heightCm: heightCm ? Number(heightCm) : undefined,
    age: age ? Number(age) : undefined,
    biologicalSex,
    activityLevel,
    goalIntent,
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profile,
        goals,
      }),
    });

    setLoading(false);
    if (!res.ok) {
      const json = await res.json();
      setError(json.error ?? "Failed to save");
      return;
    }

    window.location.href = "/today";
  }

  return (
    <main className="mx-auto min-h-full max-w-lg px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Welcome to MacroTrack</h1>
        <p className="mt-2 text-muted">
          Tell us about yourself and set your daily macro goals.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6 animate-fade-in">
        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="mb-4 font-semibold">Profile</h2>
          <div className="flex flex-col gap-4">
            <div>
              <label className="mb-1.5 block text-sm text-muted">Name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
                placeholder="Your name"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-sm text-muted">Weight (kg)</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm text-muted">Height (cm)</label>
                <input
                  type="number"
                  min="0"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
                  placeholder="Optional"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="mb-4 font-semibold">Daily goals</h2>
          <GoalWizard
            profile={profile}
            onApply={(nextProfile, recommendedGoals) => {
              setWeightKg(nextProfile.weightKg ? String(nextProfile.weightKg) : "");
              setHeightCm(nextProfile.heightCm ? String(nextProfile.heightCm) : "");
              setAge(nextProfile.age ? String(nextProfile.age) : "");
              setBiologicalSex(nextProfile.biologicalSex);
              setActivityLevel(nextProfile.activityLevel);
              setGoalIntent(nextProfile.goalIntent);
              setGoals(recommendedGoals);
            }}
          />
          <div className="grid grid-cols-2 gap-3">
            {MACRO_KEYS.map((key) => (
              <div key={key}>
                <label className="mb-1.5 block text-sm text-muted">
                  {MACRO_LABELS[key].label} ({MACRO_LABELS[key].unit})
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={goals[key]}
                  onChange={(e) =>
                    setGoals((g) => ({ ...g, [key]: Number(e.target.value) }))
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
                />
              </div>
            ))}
          </div>
        </section>

        {error && <p className="text-sm text-danger">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-accent py-3.5 font-semibold text-on-accent disabled:opacity-50"
        >
          {loading ? "Saving..." : "Start tracking"}
        </button>
      </form>
    </main>
  );
}
