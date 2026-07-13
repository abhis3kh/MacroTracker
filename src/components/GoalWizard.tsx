"use client";

import { useMemo, useState } from "react";
import {
  ACTIVITY_OPTIONS,
  calculateGoalRecommendation,
  GOAL_INTENT_OPTIONS,
} from "@/lib/goals";
import type { BiologicalSex, UserGoals, UserProfile } from "@/lib/types";

interface GoalWizardProps {
  profile: UserProfile;
  onApply: (profile: UserProfile, goals: UserGoals) => void;
}

export function GoalWizard({ profile, onApply }: GoalWizardProps) {
  const [open, setOpen] = useState(false);
  const [age, setAge] = useState(profile.age ? String(profile.age) : "");
  const [biologicalSex, setBiologicalSex] = useState<BiologicalSex | "">(
    profile.biologicalSex ?? "",
  );
  const [activityLevel, setActivityLevel] = useState(profile.activityLevel ?? "moderate");
  const [goalIntent, setGoalIntent] = useState(profile.goalIntent ?? "maintain");

  function syncFromProfile() {
    setAge(profile.age ? String(profile.age) : "");
    setBiologicalSex(profile.biologicalSex ?? "");
    setActivityLevel(profile.activityLevel ?? "moderate");
    setGoalIntent(profile.goalIntent ?? "maintain");
  }

  function toggleWizard() {
    if (!open) syncFromProfile();
    setOpen((value) => !value);
  }

  const recommendation = useMemo(() => {
    if (!profile.weightKg || !profile.heightCm || !age || !biologicalSex) return null;

    return calculateGoalRecommendation({
      weightKg: profile.weightKg,
      heightCm: profile.heightCm,
      age: Number(age),
      biologicalSex,
      activityLevel,
      goalIntent,
    });
  }, [activityLevel, age, biologicalSex, goalIntent, profile.heightCm, profile.weightKg]);

  function applyRecommendation() {
    if (!recommendation || !biologicalSex) return;

    onApply(
      {
        ...profile,
        age: Number(age),
        biologicalSex,
        activityLevel,
        goalIntent,
      },
      recommendation.goals,
    );
    setOpen(false);
  }

  return (
    <div className="mb-4 rounded-xl border border-accent/25 bg-accent/5 p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">Goal wizard</p>
          <p className="text-xs text-muted">Estimate calories and macros from your profile</p>
        </div>
        <button
          type="button"
          onClick={toggleWizard}
          className="rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-on-accent"
        >
          {open ? "Close" : "Calculate"}
        </button>
      </div>

      {open && (
        <div className="mt-4 border-t border-accent/20 pt-4">
          {!profile.weightKg || !profile.heightCm || !profile.age || !profile.biologicalSex ? (
            <p className="mb-3 text-sm text-warning">
              Add any missing height, weight, age, or sex details in your profile. You can also
              adjust the estimate fields below before applying.
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-muted">Age</label>
              <input
                type="number"
                min="14"
                max="100"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Years"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Sex for estimate</label>
              <select
                value={biologicalSex}
                onChange={(e) => setBiologicalSex(e.target.value as BiologicalSex | "")}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
              >
                <option value="">Select</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>
          </div>

          <div className="mt-3">
            <label className="mb-1 block text-xs text-muted">Activity level</label>
            <select
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as typeof activityLevel)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
            >
              {ACTIVITY_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label} — {option.description}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3">
            <label className="mb-1 block text-xs text-muted">Goal</label>
            <div className="grid grid-cols-3 gap-2">
              {GOAL_INTENT_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setGoalIntent(option.id)}
                  className={`rounded-lg border px-2 py-2 text-xs font-medium transition ${
                    goalIntent === option.id
                      ? "border-accent bg-accent text-on-accent"
                      : "border-border bg-background text-muted hover:bg-card-hover"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {recommendation && (
            <div className="mt-4 rounded-xl border border-border bg-background p-3">
              <p className="text-xs text-muted">
                Estimated maintenance: {recommendation.tdee} kcal/day
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-lg font-bold">{recommendation.goals.calories}</p>
                  <p className="text-xs text-muted">kcal</p>
                </div>
                <div>
                  <p className="text-lg font-bold">{recommendation.goals.protein}g</p>
                  <p className="text-xs text-muted">protein</p>
                </div>
                <div>
                  <p className="text-lg font-bold">{recommendation.goals.carb}g</p>
                  <p className="text-xs text-muted">carbs</p>
                </div>
              </div>
            </div>
          )}

          <p className="mt-3 text-xs text-muted">
            This is an estimate, not medical advice. You can edit every target after applying it.
          </p>
          <button
            type="button"
            disabled={!recommendation}
            onClick={applyRecommendation}
            className="mt-3 w-full rounded-xl bg-accent py-2.5 text-sm font-semibold text-on-accent disabled:opacity-50"
          >
            Apply recommended goals
          </button>
        </div>
      )}
    </div>
  );
}
