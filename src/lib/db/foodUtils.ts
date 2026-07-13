import { calcCaloriesFromMacros } from "../macros";
import type { Food, FoodInput } from "../types";

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export function normalizeFood(input: FoodInput, id: string): Food {
  const caloriesAuto = input.caloriesAuto ?? false;
  const calories = caloriesAuto ? calcCaloriesFromMacros(input) : input.calories;

  return {
    id,
    name: input.name,
    protein: input.protein,
    fat: input.fat,
    carb: input.carb,
    calories,
    fiber: input.fiber,
    water: input.water,
    servingSize: input.servingSize,
    caloriesAuto,
  };
}

export function foodToRecord(foods: Food[]): Record<string, Food> {
  return Object.fromEntries(foods.map((f) => [f.id, f]));
}
