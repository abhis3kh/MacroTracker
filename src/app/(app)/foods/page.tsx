"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ConfirmDialog, SuccessToast } from "@/components/ConfirmDialog";
import { emptyFoodForm, FoodForm } from "@/components/FoodForm";
import { calcCaloriesFromMacros } from "@/lib/macros";
import type { Food, FoodInput } from "@/lib/types";

export default function FoodsPage() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<FoodInput>(emptyFoodForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [foodToDelete, setFoodToDelete] = useState<Food | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/foods");
    if (res.ok) {
      const data = await res.json();
      setFoods(data.foods);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...foods].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return sorted;
    return sorted.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.id.toLowerCase().includes(q) ||
        f.servingSize.label.toLowerCase().includes(q),
    );
  }, [foods, search]);

  function selectFood(food: Food) {
    setSelectedId(food.id);
    setForm({
      name: food.name,
      protein: food.protein,
      fat: food.fat,
      carb: food.carb,
      calories: food.calories,
      fiber: food.fiber,
      water: food.water,
      servingSize: food.servingSize,
      caloriesAuto: food.caloriesAuto ?? false,
    });
    setMessage("");
    setError("");
  }

  function startNewFood() {
    setSelectedId(null);
    setForm(emptyFoodForm);
    setMessage("");
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const payload = { ...form };
    if (payload.caloriesAuto) {
      payload.calories = calcCaloriesFromMacros(payload);
    }

    const res = await fetch("/api/foods", {
      method: selectedId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(selectedId ? { ...payload, id: selectedId } : payload),
    });

    setSaving(false);
    if (!res.ok) {
      const json = await res.json();
      setError(json.error ?? "Failed to save");
      return;
    }

    const json = await res.json();
    setMessage(selectedId ? `"${json.food.name}" updated` : `"${json.food.name}" added`);
    setSelectedId(json.food.id);
    load();
  }

  function requestDelete(food: Food) {
    setFoodToDelete(food);
    setDeleteError("");
  }

  async function handleDelete() {
    if (!foodToDelete) return;
    setDeleting(true);
    setError("");
    setDeleteError("");

    try {
      const res = await fetch(`/api/foods?id=${foodToDelete.id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json();
        setDeleteError(json.error ?? "Failed to delete");
        return;
      }

      if (selectedId === foodToDelete.id) startNewFood();
      setFoodToDelete(null);
      setToast(`"${foodToDelete.name}" deleted from your food library`);
      await load();
    } catch {
      setDeleteError("Failed to delete");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="px-4 py-6">
      <header className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Food Library</h1>
          <p className="text-sm text-muted">Add new foods or tap to edit existing ones</p>
        </div>
        <button
          type="button"
          onClick={startNewFood}
          className="shrink-0 rounded-xl bg-accent/15 px-3 py-2 text-sm font-medium text-accent"
        >
          + New
        </button>
      </header>

      {message && (
        <p className="mb-4 rounded-xl bg-success/10 px-4 py-2 text-sm text-success">{message}</p>
      )}
      {error && (
        <p className="mb-4 rounded-xl bg-danger/10 px-4 py-2 text-sm text-danger">{error}</p>
      )}

      <div className="mb-4">
        <input
          type="search"
          placeholder="Search foods..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:border-accent"
        />
      </div>

      <section className="mb-6 rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="font-semibold">Your foods ({foods.length})</h2>
          {selectedId && (
            <span className="text-xs text-accent">Editing selected</span>
          )}
        </div>

        {loading ? (
          <p className="px-4 py-8 text-center text-sm text-muted">Loading...</p>
        ) : filteredFoods.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted">
            {search ? "No foods match your search" : "No foods yet — add one below"}
          </p>
        ) : (
          <ul className="max-h-64 divide-y divide-border overflow-y-auto">
            {filteredFoods.map((food) => {
              const selected = selectedId === food.id;
              return (
                <li key={food.id}>
                  <button
                    type="button"
                    onClick={() => selectFood(food)}
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
                      selected
                        ? "bg-accent/10 ring-2 ring-inset ring-accent"
                        : "hover:bg-card-hover"
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-medium">{food.name}</p>
                      <p className="text-xs text-muted">
                        {food.protein}g P · {food.calories} kcal · {food.servingSize.label}
                      </p>
                    </div>
                    {selected && (
                      <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs text-on-accent">
                        Selected
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <FoodForm
        value={form}
        onChange={setForm}
        onSubmit={handleSubmit}
        onCancel={selectedId ? startNewFood : undefined}
        editId={selectedId}
        loading={saving}
      />

      {selectedId && (
        <button
          type="button"
          onClick={() => {
            const food = foods.find((f) => f.id === selectedId);
            if (food) requestDelete(food);
          }}
          className="mt-4 w-full rounded-xl border border-danger/30 py-3 text-sm text-danger hover:bg-danger/10"
        >
          Delete selected food
        </button>
      )}

      <ConfirmDialog
        open={Boolean(foodToDelete)}
        title="Delete this food?"
        description={
          foodToDelete
            ? `Delete "${foodToDelete.name}" from your food library? This cannot be undone.`
            : ""
        }
        loading={deleting}
        error={deleteError}
        onCancel={() => {
          if (deleting) return;
          setFoodToDelete(null);
          setDeleteError("");
        }}
        onConfirm={handleDelete}
      />

      {toast && <SuccessToast message={toast} onDismiss={() => setToast(null)} />}
    </main>
  );
}
