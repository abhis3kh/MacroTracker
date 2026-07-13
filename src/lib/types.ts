export type MealType = "breakfast" | "lunch" | "dinner" | "snacks";
export type FoodUnit = "serving" | "g";
export type MacroKey = "protein" | "fat" | "carb" | "calories" | "fiber" | "water";
export type BiologicalSex = "female" | "male";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "very_active";
export type GoalIntent = "maintain" | "lose" | "gain";

export const MEALS: { id: MealType; label: string }[] = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "dinner", label: "Dinner" },
  { id: "snacks", label: "Snacks" },
];

export const MACRO_LABELS: Record<MacroKey, { label: string; unit: string }> = {
  protein: { label: "Protein", unit: "g" },
  fat: { label: "Fat", unit: "g" },
  carb: { label: "Carbs", unit: "g" },
  calories: { label: "Calories", unit: "kcal" },
  fiber: { label: "Fiber", unit: "g" },
  water: { label: "Water", unit: "ml" },
};

export interface ServingSize {
  amount: number;
  unit: FoodUnit;
  label: string;
}

export interface MacroValues {
  protein: number;
  fat: number;
  carb: number;
  calories: number;
  fiber: number;
  water: number;
}

export interface Food extends MacroValues {
  id: string;
  name: string;
  servingSize: ServingSize;
  caloriesAuto?: boolean;
}

export interface FoodInput extends Omit<Food, "id"> {
  id?: string;
}

export interface UserGoals extends MacroValues {}

export interface UserProfile {
  name: string;
  weightKg?: number;
  heightCm?: number;
  age?: number;
  biologicalSex?: BiologicalSex;
  activityLevel?: ActivityLevel;
  goalIntent?: GoalIntent;
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  profile: UserProfile;
  goals: UserGoals;
  onboardingComplete: boolean;
  createdAt: string;
}

export interface FoodLogEntry {
  id: string;
  foodId: string;
  quantity: number;
  meal: MealType;
  createdAt: string;
  kind?: "food";
}

export interface HydrationLogEntry {
  id: string;
  waterMl: number;
  createdAt: string;
  kind: "hydration";
}

export type LogEntry = FoodLogEntry | HydrationLogEntry;

export function isHydrationEntry(entry: LogEntry): entry is HydrationLogEntry {
  return entry.kind === "hydration";
}

export interface DayLog {
  date: string;
  entries: LogEntry[];
}

export interface SessionUser {
  id: string;
  email: string;
  profile: UserProfile;
  goals: UserGoals;
  onboardingComplete: boolean;
}

export interface MacroProgress extends MacroValues {
  goals: MacroValues;
  remaining: MacroValues;
  percent: MacroValues;
  status: Record<MacroKey, "under" | "met" | "over">;
}
