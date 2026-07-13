"use client";

import { useCallback, useEffect, useState } from "react";
import { DateNavigator } from "@/components/DateNavigator";
import { AddFoodModal, DaySummary, MealSection } from "@/components/FoodLog";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { Food, LogEntry, MealType, MacroProgress } from "@/lib/types";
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
  const [editEntry, setEditEntry] = useState<LogEntry | null>(null);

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

  function openEdit(entry: LogEntry) {
    setActiveMeal(entry.meal);
    setEditEntry(entry);
    setModalOpen(true);
  }

  async function handleDelete(entryId: string) {
    if (!confirm("Remove this entry?")) return;
    await fetch(`/api/logs?date=${date}&entryId=${entryId}`, { method: "DELETE" });
    loadDay();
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
            <div className="mb-6">
              <DaySummary progress={progress} />
            </div>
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
                onDelete={handleDelete}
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
    </main>
  );
}
