"use client";

import { useMemo, useState } from "react";
import { formatMacro, parseDateKey } from "@/lib/macros";
import { MACRO_LABELS, type MacroKey, type MacroProgress, type MacroValues } from "@/lib/types";

export interface InsightDay {
  date: string;
  totals: MacroValues;
  progress: MacroProgress;
}

export interface MacroInsight {
  key: MacroKey;
  dailyGoal: number;
  periodTotal: number;
  periodGoal: number;
  dailyAverage: number;
  remainingToday: number;
  status: "under" | "met" | "over";
}

interface AdherenceInsightsProps {
  days: InsightDay[];
  daysWithLogs: number;
  goals: MacroValues;
  macroInsights: MacroInsight[];
}

const TREND_MACROS: MacroKey[] = ["calories", "protein", "carb", "fat", "fiber", "water"];

function hasLoggedDay(day: InsightDay): boolean {
  return Object.values(day.totals).some((value) => value > 0);
}

function heatClass(day: InsightDay, calorieGoal: number): string {
  if (!hasLoggedDay(day)) return "bg-border";

  const percent = calorieGoal > 0 ? day.totals.calories / calorieGoal : 0;
  if (percent >= 0.9) return "bg-accent";
  if (percent >= 0.6) return "bg-accent/70";
  if (percent > 0) return "bg-accent/35";
  return "bg-accent/20";
}

export function AdherenceInsights({
  days,
  daysWithLogs,
  goals,
  macroInsights,
}: AdherenceInsightsProps) {
  const [trendMacro, setTrendMacro] = useState<MacroKey>("protein");
  const selectedInsight = macroInsights.find((insight) => insight.key === trendMacro);
  const chartScale = useMemo(() => {
    const maximum = Math.max(
      goals[trendMacro],
      ...days.map((day) => day.totals[trendMacro]),
    );
    return maximum || 1;
  }, [days, goals, trendMacro]);
  const goalLine = Math.min(100, (goals[trendMacro] / chartScale) * 100);
  const monthOffset = days.length > 7 ? (parseDateKey(days[0].date).getDay() + 6) % 7 : 0;

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Logging consistency</h2>
            <p className="text-sm text-muted">{daysWithLogs} of {days.length} days logged</p>
          </div>
          <span className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">
            {Math.round((daysWithLogs / days.length) * 100)}%
          </span>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[10px] text-muted">
          {["M", "T", "W", "T", "F", "S", "S"].map((label, index) => (
            <span key={`${label}-${index}`}>{label}</span>
          ))}
          {Array.from({ length: monthOffset }).map((_, index) => (
            <span key={`empty-${index}`} />
          ))}
          {days.map((day) => {
            const date = parseDateKey(day.date);
            const logged = hasLoggedDay(day);
            return (
              <div
                key={day.date}
                title={`${date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}: ${
                  logged ? `${formatMacro(day.totals.calories)} kcal` : "not logged"
                }`}
                className={`flex aspect-square items-center justify-center rounded-lg text-xs font-medium ${heatClass(day, goals.calories)} ${
                  logged ? "text-foreground" : "text-muted"
                }`}
              >
                {date.getDate()}
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-end gap-2 text-[10px] text-muted">
          <span>Less</span>
          <span className="h-3 w-3 rounded bg-border" />
          <span className="h-3 w-3 rounded bg-accent/35" />
          <span className="h-3 w-3 rounded bg-accent" />
          <span>More logged</span>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Macro trend</h2>
            <p className="text-sm text-muted">Daily intake against your target</p>
          </div>
          <select
            value={trendMacro}
            onChange={(e) => setTrendMacro(e.target.value as MacroKey)}
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
          >
            {TREND_MACROS.map((macro) => (
              <option key={macro} value={macro}>
                {MACRO_LABELS[macro].label}
              </option>
            ))}
          </select>
        </div>

        <div className="relative mt-5 h-36 border-b border-border">
          <div
            className="pointer-events-none absolute left-0 right-0 z-10 border-t border-dashed border-accent/60"
            style={{ bottom: `${goalLine}%` }}
          />
          <div className="flex h-full items-end gap-1">
            {days.map((day) => {
              const amount = day.totals[trendMacro];
              const height = amount > 0 ? Math.max(4, (amount / chartScale) * 100) : 0;
              const label = days.length > 10
                ? String(parseDateKey(day.date).getDate())
                : parseDateKey(day.date).toLocaleDateString("en-IN", { weekday: "narrow" });

              return (
                <div key={day.date} className="flex min-w-0 flex-1 flex-col justify-end">
                  <div
                    title={`${parseDateKey(day.date).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}: ${formatMacro(amount)} ${MACRO_LABELS[trendMacro].unit}`}
                    className="rounded-t bg-accent/80 transition-all"
                    style={{ height: `${height}%` }}
                  />
                  <span className="mt-1 truncate text-center text-[9px] text-muted">{label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {selectedInsight && (
          <p className="mt-3 text-xs text-muted">
            Average: {formatMacro(selectedInsight.dailyAverage)} {MACRO_LABELS[trendMacro].unit}/day
            · Target: {formatMacro(selectedInsight.dailyGoal)} {MACRO_LABELS[trendMacro].unit}/day
          </p>
        )}
      </section>
    </div>
  );
}
