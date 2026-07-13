import {
  isHydrationEntry,
  type Food,
  type LogEntry,
  type MacroKey,
  type MacroProgress,
  type MacroValues,
  type UserGoals,
} from './types';

export const MACRO_KEYS: MacroKey[] = [
  'protein',
  'fat',
  'carb',
  'calories',
  'fiber',
  'water',
];

export function calcCaloriesFromMacros(
  macros: Pick<MacroValues, 'protein' | 'fat' | 'carb'>,
): number {
  return Math.round(macros.protein * 4 + macros.carb * 4 + macros.fat * 9);
}

export function getQuantityMultiplier(food: Food, quantity: number): number {
  if (food.servingSize.unit === 'serving') {
    return quantity;
  }
  return quantity / food.servingSize.amount;
}

export function calcFoodMacros(food: Food, quantity: number): MacroValues {
  const multiplier = getQuantityMultiplier(food, quantity);
  return {
    protein: roundMacro(food.protein * multiplier),
    fat: roundMacro(food.fat * multiplier),
    carb: roundMacro(food.carb * multiplier),
    calories: roundMacro(food.calories * multiplier),
    fiber: roundMacro(food.fiber * multiplier),
    water: roundMacro(food.water * multiplier),
  };
}

export function sumMacros(entries: MacroValues[]): MacroValues {
  const sum = entries.reduce(
    (acc, item) => ({
      protein: acc.protein + item.protein,
      fat: acc.fat + item.fat,
      carb: acc.carb + item.carb,
      calories: acc.calories + item.calories,
      fiber: acc.fiber + item.fiber,
      water: acc.water + item.water,
    }),
    emptyMacros(),
  );

  return {
    protein: roundMacro(sum.protein),
    fat: roundMacro(sum.fat),
    carb: roundMacro(sum.carb),
    calories: roundMacro(sum.calories),
    fiber: roundMacro(sum.fiber),
    water: roundMacro(sum.water),
  };
}

export function emptyMacros(): MacroValues {
  return { protein: 0, fat: 0, carb: 0, calories: 0, fiber: 0, water: 0 };
}

export function calcProgress(
  totals: MacroValues,
  goals: UserGoals,
): MacroProgress {
  const remaining = {} as MacroValues;
  const percent = {} as MacroValues;
  const status = {} as MacroProgress['status'];

  for (const key of MACRO_KEYS) {
    const goal = goals[key];
    const total = totals[key];
    remaining[key] = roundMacro(goal - total);
    percent[key] =
      goal > 0 ? Math.min(150, Math.round((total / goal) * 100)) : 0;
    if (total < goal) status[key] = 'under';
    else if (total === goal) status[key] = 'met';
    else status[key] = 'over';
  }

  return { ...totals, goals, remaining, percent, status };
}

export function calcLogTotals(
  entries: LogEntry[],
  foods: Record<string, Food>,
): MacroValues {
  const macros = entries
    .map((entry) => {
      if (isHydrationEntry(entry)) {
        return { ...emptyMacros(), water: entry.waterMl };
      }

      const food = foods[entry.foodId];
      if (!food) return emptyMacros();
      return calcFoodMacros(food, entry.quantity);
    })
    .filter(Boolean);

  return sumMacros(macros);
}

/** Round to a whole number (avoids float junk like 62.99999999999999). */
export function roundMacro(value: number): number {
  return Math.round(value);
}

/** Display helper — whole numbers only. */
export function formatMacro(value: number): string {
  return String(roundMacro(value));
}

// export function formatDateKey(date: Date): string {
//   const year = date.getFullYear();
//   const month = String(date.getMonth() + 1).padStart(2, "0");
//   const day = String(date.getDate()).padStart(2, "0");
//   return `${year}-${month}-${day}`;
// }

export function formatDateKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfWeek(date: Date): Date {
  const start = startOfWeek(date);
  return addDays(start, 6);
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function getWeekDates(date: Date): string[] {
  const start = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => formatDateKey(addDays(start, i)));
}

export function getMonthDates(date: Date): string[] {
  const start = startOfMonth(date);
  const end = endOfMonth(date);
  const dates: string[] = [];
  for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
    dates.push(formatDateKey(d));
  }
  return dates;
}

// export function isWithinLast7Days(dateKey: string): boolean {
//   const today = new Date();
//   today.setHours(0, 0, 0, 0);
//   const target = parseDateKey(dateKey);
//   target.setHours(0, 0, 0, 0);
//   const diff = (today.getTime() - target.getTime()) / (1000 * 60 * 60 * 24);
//   return diff >= 0 && diff <= 6;
// }
export function isWithinLast7Days(dateKey: string): boolean {
  const today = parseDateKey(formatDateKey(new Date()));
  const target = parseDateKey(dateKey);

  const diff = (today.getTime() - target.getTime()) / (1000 * 60 * 60 * 24);

  return diff >= 0 && diff <= 6;
}
