"use client";

import { useEffect, useMemo, useState } from "react";
import type { Food, FoodLogEntry, LogEntry, MealType, MacroProgress } from "@/lib/types";
import { MEALS } from "@/lib/types";
import { calcFoodMacros, formatMacro } from "@/lib/macros";

interface AddFoodModalProps {
  open: boolean;
  onClose: () => void;
  foods: Food[];
  meal: MealType;
  date: string;
  editEntry?: FoodLogEntry | null;
  onSaved: () => void;
}

export function AddFoodModal({
  open,
  onClose,
  foods,
  meal,
  date,
  editEntry,
  onSaved,
}: AddFoodModalProps) {
  const [foodId, setFoodId] = useState("");
  const [foodSearch, setFoodSearch] = useState("");
  const [quantity, setQuantity] = useState("");
  const [selectedMeal, setSelectedMeal] = useState<MealType>(meal);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Reset form whenever the modal opens so the meal matches the section tapped.
  useEffect(() => {
    if (!open) return;
    setFoodId(editEntry?.foodId ?? "");
    setFoodSearch("");
    setQuantity(editEntry ? String(editEntry.quantity) : "");
    setSelectedMeal(editEntry?.meal ?? meal);
    setError("");
    setLoading(false);
  }, [open, meal, editEntry]);

  const selectedFood = foods.find((f) => f.id === foodId);
  const filteredFoods = useMemo(() => {
    const search = foodSearch.trim().toLowerCase();

    return [...foods]
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter(
        (food) =>
          !search ||
          food.name.toLowerCase().includes(search) ||
          food.servingSize.label.toLowerCase().includes(search),
      );
  }, [foods, foodSearch]);

  if (!open) return null;

  const preview =
    selectedFood && quantity
      ? calcFoodMacros(selectedFood, Number(quantity))
      : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const qty = Number(quantity);
    if (!foodId || !qty || qty <= 0) {
      setError("Select a food and enter a valid quantity");
      setLoading(false);
      return;
    }

    const isEdit = Boolean(editEntry);
    const res = await fetch("/api/logs", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        isEdit
          ? { date, entryId: editEntry!.id, foodId, quantity: qty, meal: selectedMeal }
          : { date, foodId, quantity: qty, meal: selectedMeal },
      ),
    });

    setLoading(false);
    if (!res.ok) {
      const json = await res.json();
      setError(json.error ?? "Failed to save");
      return;
    }

    onSaved();
    onClose();
  }

  const qtyLabel = selectedFood?.servingSize.unit === "g" ? "Grams" : "Quantity";

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <div className="animate-fade-in max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{editEntry ? "Edit entry" : "Add food"}</h2>
          <button type="button" onClick={onClose} className="text-muted hover:text-foreground">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="mb-1.5 block text-sm text-muted">Meal</label>
            <select
              value={selectedMeal}
              onChange={(e) => setSelectedMeal(e.target.value as MealType)}
              className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
            >
              {MEALS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-muted">Food</label>
            <input
              type="search"
              value={foodSearch}
              onChange={(e) => setFoodSearch(e.target.value)}
              placeholder="Search foods..."
              aria-label="Search foods"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
            />
            <div className="mt-2 overflow-hidden rounded-xl border border-border bg-background">
              <p className="border-b border-border px-4 py-2 text-xs text-muted">
                {filteredFoods.length} {filteredFoods.length === 1 ? "food" : "foods"}
                {foodSearch && " matching your search"}
              </p>
              {filteredFoods.length === 0 ? (
                <p className="px-4 py-3 text-sm text-muted">No foods match your search</p>
              ) : (
                <ul className="max-h-56 divide-y divide-border overflow-y-auto" aria-label="Foods">
                  {filteredFoods.map((food) => {
                    const selected = food.id === foodId;

                    return (
                      <li key={food.id}>
                        <button
                          type="button"
                          onClick={() => setFoodId(food.id)}
                          aria-pressed={selected}
                          className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition ${
                            selected
                              ? "bg-accent/10"
                              : "hover:bg-card-hover"
                          }`}
                        >
                          <span className="min-w-0">
                            <span className={`block truncate font-medium ${selected ? "text-accent" : ""}`}>
                              {food.name}
                            </span>
                            <span className="block text-xs text-muted">
                              {formatMacro(food.protein)}g protein · {formatMacro(food.calories)} kcal
                            </span>
                          </span>
                          {selected ? (
                            <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-on-accent">
                              Selected
                            </span>
                          ) : (
                            <span className="shrink-0 text-xs text-muted">{food.servingSize.label}</span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-muted">{qtyLabel}</label>
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
              placeholder={selectedFood?.servingSize.unit === "g" ? "e.g. 200" : "e.g. 2"}
              className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent"
            />
            {selectedFood && (
              <p className="mt-1 text-xs text-muted">Per {selectedFood.servingSize.label}</p>
            )}
          </div>

          {preview && (
            <div className="rounded-xl bg-background p-3 text-sm text-muted">
              Preview: {formatMacro(preview.protein)}g protein · {formatMacro(preview.calories)} kcal
            </div>
          )}

          {error && <p className="text-sm text-danger">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-accent py-3.5 font-semibold text-on-accent disabled:opacity-50"
          >
            {loading ? "Saving..." : editEntry ? "Update" : "Add"}
          </button>
        </form>
      </div>
    </div>
  );
}

interface MealSectionProps {
  meal: MealType;
  label: string;
  entries: LogEntry[];
  foods: Record<string, Food>;
  onAdd: () => void;
  onEdit: (entry: FoodLogEntry) => void;
  onDelete: (entry: FoodLogEntry) => void;
}

export function MealSection({
  meal,
  label,
  entries,
  foods,
  onAdd,
  onEdit,
  onDelete,
}: MealSectionProps) {
  const mealEntries = entries.filter(
    (entry): entry is FoodLogEntry => entry.kind !== "hydration" && entry.meal === meal,
  );

  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2.5 sm:px-4">
        <h3 className="font-semibold">{label}</h3>
        <button
          type="button"
          onClick={onAdd}
          className="min-h-11 min-w-[5.5rem] touch-manipulation rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent shadow-sm active:scale-[0.98] active:opacity-90"
        >
          + Add
        </button>
      </div>
      {mealEntries.length === 0 ? (
        <button
          type="button"
          onClick={onAdd}
          className="flex w-full touch-manipulation flex-col items-center gap-1 px-4 py-8 text-center transition hover:bg-card-hover active:bg-card-hover"
        >
          <span className="text-sm text-muted">No items logged</span>
          <span className="text-sm font-semibold text-accent">Tap to add food</span>
        </button>
      ) : (
        <ul className="divide-y divide-border">
          {mealEntries.map((entry) => {
            const food = foods[entry.foodId];
            if (!food) return null;
            const macros = calcFoodMacros(food, entry.quantity);
            const qtyLabel =
              food.servingSize.unit === "g"
                ? `${entry.quantity}g`
                : `${entry.quantity}× ${food.servingSize.label}`;

            return (
              <li key={entry.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex-1 min-w-0">
                  <p className="truncate font-medium">{food.name}</p>
                  <p className="text-xs text-muted">
                    {qtyLabel} · {formatMacro(macros.protein)}g P · {formatMacro(macros.calories)} kcal
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEdit(entry)}
                  className="text-xs text-muted hover:text-accent"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(entry)}
                  className="text-xs text-muted hover:text-danger"
                >
                  Delete
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function DaySummary({ progress }: { progress: MacroProgress }) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
      {(["protein", "calories", "carb", "fat", "fiber", "water"] as const).map((key) => {
        const remaining = progress.remaining[key];
        const status = progress.status[key];
        return (
          <div
            key={key}
            className={`rounded-xl border p-3 text-center ${
              status === "over"
                ? "border-danger/40 bg-danger/10"
                : status === "met"
                  ? "border-success/40 bg-success/10"
                  : "border-border bg-card"
            }`}
          >
            <p className="text-xs capitalize text-muted">{key}</p>
            <p className="text-lg font-bold">{formatMacro(progress[key])}</p>
            <p className={`text-xs ${status === "over" ? "text-danger" : "text-accent"}`}>
              {status === "over"
                ? `${formatMacro(Math.abs(remaining))} over`
                : `${formatMacro(remaining)} left`}
            </p>
          </div>
        );
      })}
    </div>
  );
}

interface HydrationQuickLogProps {
  current: number;
  goal: number;
  loading: boolean;
  error?: string;
  onAdd: (waterMl: number) => Promise<boolean>;
  onRemove: (waterMl: number) => Promise<boolean>;
}

export function HydrationQuickLog({
  current,
  goal,
  loading,
  error,
  onAdd,
  onRemove,
}: HydrationQuickLogProps) {
  const percent = goal > 0 ? Math.min(100, (current / goal) * 100) : 0;
  const remaining = Math.max(0, goal - current);

  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Hydration</h2>
          <p className="text-sm text-muted">
            {formatMacro(current)} / {formatMacro(goal)} ml
            {remaining > 0 ? ` · ${formatMacro(remaining)} ml left` : " · Goal reached"}
          </p>
        </div>
        <span
          className="rounded-full px-2.5 py-1 text-xs font-medium"
          style={{
            color: "var(--water)",
            backgroundColor: "color-mix(in srgb, var(--water) 10%, transparent)",
          }}
        >
          {Math.round(percent)}%
        </span>
      </div>

      <div className="mb-4 h-2 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${percent}%`, backgroundColor: "var(--water)" }}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={() => onRemove(250)}
          className="rounded-xl border border-danger/30 bg-background py-2.5 text-sm font-semibold text-danger transition hover:bg-danger/10 disabled:opacity-50"
        >
          −250 ml
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => onAdd(250)}
          className="rounded-xl border border-border bg-background py-2.5 text-sm font-semibold transition hover:bg-card-hover disabled:opacity-50"
          style={{ color: "var(--water)" }}
        >
          +250 ml
        </button>
      </div>

      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </section>
  );
}
