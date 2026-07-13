"use client";

import { useCallback, useEffect, useState } from "react";
import { ConfirmDialog, SuccessToast } from "@/components/ConfirmDialog";
import { DateNavigator } from "@/components/DateNavigator";
import { AddFoodModal, DaySummary, HydrationQuickLog, MealSection } from "@/components/FoodLog";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { Food, FoodLogEntry, LogEntry, MealType, MacroProgress } from "@/lib/types";
import { MEALS } from "@/lib/types";
import { formatDateKey } from "@/lib/macros";

export default function TodayPage() {
  const [date, setDate] = useState(formatDateKey(new Date()));
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [foods, setFoods] = useState<Record<string, Food>>({});
  const [progress, setProgress] = useState<MacroProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeMeal, setActiveMeal] = useState<MealType>("breakfast");
  const [editEntry, setEditEntry] = useState<FoodLogEntry | null>(null);
  const [hydrating, setHydrating] = useState(false);
  const [hydrationError, setHydrationError] = useState("");
  const [entryToDelete, setEntryToDelete] = useState<FoodLogEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const loadDay = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/logs?date=${date}`);
    if (res.ok) {
      const data = await res.json();
      setEntries(data.entries);
      setFoods(data.foods);
      setProgress(data.progress);
    }
    setLoading(false);
  }, [date]);

  useEffect(() => {
    loadDay();
  }, [loadDay]);

  function openAdd(meal: MealType) {
    setActiveMeal(meal);
    setEditEntry(null);
    setModalOpen(true);
  }

  function openEdit(entry: FoodLogEntry) {
    setActiveMeal(entry.meal);
    setEditEntry(entry);
    setModalOpen(true);
  }

  function requestDelete(entry: FoodLogEntry) {
    setEntryToDelete(entry);
    setDeleteError("");
  }

  async function handleDelete() {
    if (!entryToDelete) return;
    setDeleting(true);
    setDeleteError("");

    try {
      const res = await fetch(`/api/logs?date=${date}&entryId=${entryToDelete.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json();
        setDeleteError(json.error ?? "Failed to remove this item");
        return;
      }

      const foodName = foods[entryToDelete.foodId]?.name ?? "Item";
      const mealName = MEALS.find((meal) => meal.id === entryToDelete.meal)?.label ?? "meal";
      setEntryToDelete(null);
      setToast(`${foodName} removed from ${mealName}`);
      await loadDay();
    } catch {
      setDeleteError("Failed to remove this item");
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddHydration(waterMl: number) {
    setHydrating(true);
    setHydrationError("");

    try {
      const res = await fetch("/api/hydration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, waterMl }),
      });

      if (!res.ok) {
        const json = await res.json();
        setHydrationError(json.error ?? "Failed to add water");
        return false;
      }

      await loadDay();
      return true;
    } catch {
      setHydrationError("Failed to add water");
      return false;
    } finally {
      setHydrating(false);
    }
  }

  async function handleRemoveHydration(waterMl: number) {
    setHydrating(true);
    setHydrationError("");

    try {
      const res = await fetch(`/api/hydration?date=${date}&waterMl=${waterMl}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json();
        setHydrationError(json.error ?? "Failed to decrease water");
        return false;
      }

      setToast(`${waterMl} ml water removed`);
      await loadDay();
      return true;
    } catch {
      setHydrationError("Failed to decrease water");
      return false;
    } finally {
      setHydrating(false);
    }
  }

  return (
    <main className="px-4 py-6">
      <header className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Today</h1>
          <p className="text-sm text-muted">Log meals for today or past 6 days</p>
        </div>
        <ThemeToggle compact />
      </header>

      <div className="mb-6">
        <DateNavigator date={date} onChange={setDate} />
      </div>

      {loading ? (
        <div className="py-12 text-center text-muted">Loading...</div>
      ) : (
        <>
          {progress && (
            <>
              <div className="mb-4">
                <DaySummary progress={progress} />
              </div>
              <div className="mb-6">
                <HydrationQuickLog
                  current={progress.water}
                  goal={progress.goals.water}
                  loading={hydrating}
                  error={hydrationError}
                  onAdd={handleAddHydration}
                  onRemove={handleRemoveHydration}
                />
              </div>
            </>
          )}

          <div className="flex flex-col gap-4">
            {MEALS.map((m) => (
              <MealSection
                key={m.id}
                meal={m.id}
                label={m.label}
                entries={entries}
                foods={foods}
                onAdd={() => openAdd(m.id)}
                onEdit={openEdit}
                onDelete={requestDelete}
              />
            ))}
          </div>
        </>
      )}

      <AddFoodModal
        key={
          editEntry
            ? `edit-${editEntry.id}`
            : modalOpen
              ? `add-${activeMeal}`
              : "closed"
        }
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditEntry(null);
        }}
        foods={Object.values(foods)}
        meal={activeMeal}
        date={date}
        editEntry={editEntry}
        onSaved={loadDay}
      />

      <ConfirmDialog
        open={Boolean(entryToDelete)}
        title="Remove this food item?"
        description={
          entryToDelete
            ? `Remove ${foods[entryToDelete.foodId]?.name ?? "this item"} from your ${
                MEALS.find((meal) => meal.id === entryToDelete.meal)?.label.toLowerCase() ?? "meal"
              }?`
            : ""
        }
        loading={deleting}
        error={deleteError}
        onCancel={() => {
          if (deleting) return;
          setEntryToDelete(null);
          setDeleteError("");
        }}
        onConfirm={handleDelete}
      />

      {toast && <SuccessToast message={toast} onDismiss={() => setToast(null)} />}
    </main>
  );
}
