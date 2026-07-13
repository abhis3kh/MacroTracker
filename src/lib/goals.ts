import type {
  ActivityLevel,
  BiologicalSex,
  GoalIntent,
  UserGoals,
} from "./types";

export const ACTIVITY_OPTIONS: { id: ActivityLevel; label: string; description: string }[] = [
  { id: "sedentary", label: "Sedentary", description: "Little structured exercise" },
  { id: "light", label: "Light", description: "1–3 workouts weekly" },
  { id: "moderate", label: "Moderate", description: "3–5 workouts weekly" },
  { id: "active", label: "Active", description: "6–7 workouts weekly" },
  { id: "very_active", label: "Very active", description: "Physical job or twice-daily training" },
];

export const GOAL_INTENT_OPTIONS: { id: GoalIntent; label: string }[] = [
  { id: "lose", label: "Lose weight" },
  { id: "maintain", label: "Maintain weight" },
  { id: "gain", label: "Gain weight" },
];

export interface GoalRecommendationInput {
  weightKg: number;
  heightCm: number;
  age: number;
  biologicalSex: BiologicalSex;
  activityLevel: ActivityLevel;
  goalIntent: GoalIntent;
}

export interface GoalRecommendation {
  bmr: number;
  tdee: number;
  goals: UserGoals;
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const CALORIE_ADJUSTMENTS: Record<GoalIntent, number> = {
  lose: -400,
  maintain: 0,
  gain: 300,
};

export function calculateGoalRecommendation(
  input: GoalRecommendationInput,
): GoalRecommendation | null {
  const { weightKg, heightCm, age, biologicalSex, activityLevel, goalIntent } = input;

  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    !Number.isFinite(age) ||
    weightKg <= 0 ||
    heightCm <= 0 ||
    age < 14 ||
    age > 100
  ) {
    return null;
  }

  const bmr = Math.round(
    10 * weightKg +
      6.25 * heightCm -
      5 * age +
      (biologicalSex === "male" ? 5 : -161),
  );
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
  const calories = Math.max(1200, tdee + CALORIE_ADJUSTMENTS[goalIntent]);
  const proteinPerKg = goalIntent === "lose" ? 2 : 1.8;
  const protein = Math.round(weightKg * proteinPerKg);
  const fat = Math.round(weightKg * 0.8);
  const carb = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));

  return {
    bmr,
    tdee,
    goals: {
      calories,
      protein,
      fat,
      carb,
      fiber: Math.round((calories / 1000) * 14),
      water: Math.max(1500, Math.round((weightKg * 35) / 250) * 250),
    },
  };
}
