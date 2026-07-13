"use client";

import { calcCaloriesFromMacros } from "@/lib/macros";
import type { FoodInput } from "@/lib/types";
import { MACRO_LABELS } from "@/lib/types";

export const emptyFoodForm: FoodInput = {
  name: "",
  protein: 0,
  fat: 0,
  carb: 0,
  calories: 0,
  fiber: 0,
  water: 0,
  servingSize: { amount: 100, unit: "g", label: "100g" },
  caloriesAuto: false,
};

interface FoodFormProps {
  value: FoodInput;
  onChange: (value: FoodInput) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel?: () => void;
  editId?: string | null;
  loading?: boolean;
}

export function FoodForm({
  value,
  onChange,
  onSubmit,
  onCancel,
  editId,
  loading,
}: FoodFormProps) {
  const previewCalories = value.caloriesAuto
    ? calcCaloriesFromMacros(value)
    : value.calories;

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-border bg-card p-4">
      <h2 className="mb-1 font-semibold">{editId ? "Edit food" : "Add new food"}</h2>
      <p className="mb-4 text-xs text-muted">
        Values are per serving size below (e.g. per 100g or per 1 egg).
      </p>

      <div className="flex flex-col gap-3">
        <div>
          <label className="mb-1.5 block text-sm text-muted">Name *</label>
          <input
            placeholder="e.g. Chicken breast"
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
            required
            className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm text-muted">Serving size</label>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={value.servingSize.unit}
              onChange={(e) => {
                const unit = e.target.value as "serving" | "g";
                onChange({
                  ...value,
                  servingSize: {
                    ...value.servingSize,
                    unit,
                    label: unit === "g" ? `${value.servingSize.amount}g` : "1 serving",
                  },
                });
              }}
              className="rounded-xl border border-border bg-background px-3 py-3 outline-none focus:border-accent"
            >
              <option value="g">Per grams</option>
              <option value="serving">Per serving</option>
            </select>
            <input
              type="number"
              min="1"
              step="0.1"
              value={value.servingSize.amount}
              onChange={(e) => {
                const amount = Number(e.target.value);
                onChange({
                  ...value,
                  servingSize: {
                    ...value.servingSize,
                    amount,
                    label:
                      value.servingSize.unit === "g"
                        ? `${amount}g`
                        : value.servingSize.label,
                  },
                });
              }}
              className="rounded-xl border border-border bg-background px-3 py-3 outline-none focus:border-accent"
            />
            <input
              placeholder="Label e.g. 1 egg"
              value={value.servingSize.label}
              onChange={(e) =>
                onChange({
                  ...value,
                  servingSize: { ...value.servingSize, label: e.target.value },
                })
              }
              className="rounded-xl border border-border bg-background px-3 py-3 outline-none focus:border-accent"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm text-muted">Macros (per serving)</label>
          <div className="grid grid-cols-3 gap-2">
            {(["protein", "fat", "carb", "fiber", "water"] as const).map((key) => (
              <input
                key={key}
                type="number"
                min="0"
                step="0.1"
                placeholder={MACRO_LABELS[key].label}
                value={value[key] || ""}
                onChange={(e) =>
                  onChange({ ...value, [key]: Number(e.target.value) || 0 })
                }
                className="rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-accent"
              />
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={value.caloriesAuto}
            onChange={(e) => onChange({ ...value, caloriesAuto: e.target.checked })}
          />
          Auto-calculate calories (P×4 + C×4 + F×9)
        </label>

        {!value.caloriesAuto && (
          <div>
            <label className="mb-1.5 block text-sm text-muted">Calories (kcal)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={value.calories || ""}
              onChange={(e) =>
                onChange({ ...value, calories: Number(e.target.value) || 0 })
              }
              className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
            />
          </div>
        )}

        <div className="rounded-xl bg-background px-4 py-3 text-sm text-muted">
          Preview: <span className="font-medium text-foreground">{previewCalories} kcal</span>
          {" · "}
          {value.protein}g protein · {value.fat}g fat · {value.carb}g carbs
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 rounded-xl bg-accent py-3 font-semibold text-on-accent disabled:opacity-50"
          >
            {loading ? "Saving..." : editId ? "Update food" : "Add to library"}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-border px-4 py-3 text-muted hover:text-foreground"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
