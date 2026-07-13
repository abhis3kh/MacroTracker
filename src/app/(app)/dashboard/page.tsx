"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AdherenceInsights,
  type InsightDay,
  type MacroInsight,
} from "@/components/AdherenceInsights";
import { MacroBar, MacroRing } from "@/components/MacroProgress";
import { DateNavigator } from "@/components/DateNavigator";
import type { MacroKey, MacroProgress, MacroValues } from "@/lib/types";
import { MACRO_LABELS } from "@/lib/types";
import { formatDateKey, formatMacro, parseDateKey, startOfWeek } from "@/lib/macros";

type Period = "day" | "week" | "month";

interface DashboardData {
  period: Period;
  date: string;
  totals?: MacroValues;
  progress?: MacroProgress;
  dailyBreakdown?: InsightDay[];
  periodTotals?: MacroValues;
  periodGoals?: MacroValues;
  periodProgress?: MacroProgress;
  averageDaily?: MacroValues;
  daysWithLogs?: number;
  macroInsights?: MacroInsight[];
  goals: MacroValues;
}

const PERIOD_TABS: { id: Period; label: string }[] = [
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
];

const HIGHLIGHT_MACROS: MacroKey[] = ["protein", "calories", "carb", "fat"];

export default function DashboardPage() {
  const [period, setPeriod] = useState<Period>("day");
  const [date, setDate] = useState(formatDateKey(new Date()));
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/dashboard?period=${period}&date=${date}`);
    if (res.ok) {
      setData(await res.json());
    }
    setLoading(false);
  }, [period, date]);

  useEffect(() => {
    load();
  }, [load]);

  const periodLabel =
    period === "day"
      ? "Daily"
      : period === "week"
        ? `Week of ${startOfWeek(parseDateKey(date)).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
          })}`
        : parseDateKey(date).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  return (
    <main className="px-4 py-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted">{periodLabel} progress vs goals</p>
      </header>

      <div className="mb-4 flex rounded-xl border border-border bg-card p-1">
        {PERIOD_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPeriod(tab.id)}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
              period === tab.id ? "bg-accent text-on-accent" : "text-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mb-6">
        <DateNavigator date={date} onChange={setDate} maxDaysBack={null} />
      </div>

      {loading || !data ? (
        <div className="py-12 text-center text-muted">Loading...</div>
      ) : period === "day" && data.progress ? (
        <div className="flex flex-col gap-6 animate-fade-in">
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-4 text-center text-sm font-medium text-muted">Today&apos;s overview</h2>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              {HIGHLIGHT_MACROS.map((key) => (
                <MacroRing
                  key={key}
                  macro={key}
                  current={data.progress![key]}
                  goal={data.progress!.goals[key]}
                  remaining={data.progress!.remaining[key]}
                  status={data.progress!.status[key]}
                />
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-3">
            {(["protein", "fat", "carb", "calories", "fiber", "water"] as MacroKey[]).map(
              (key) => (
                <MacroBar
                  key={key}
                  macro={key}
                  current={data.progress![key]}
                  goal={data.progress!.goals[key]}
                  remaining={data.progress!.remaining[key]}
                  status={data.progress!.status[key]}
                />
              ),
            )}
          </section>
        </div>
      ) : data.periodProgress && data.dailyBreakdown ? (
        <div className="flex flex-col gap-6 animate-fade-in">
          <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="mb-3 font-semibold">Period summary</h2>
            <div className="grid grid-cols-2 gap-3">
              {HIGHLIGHT_MACROS.map((key) => {
                const status = data.periodProgress!.status[key];
                return (
                  <div
                    key={key}
                    className={`rounded-xl p-3 ${
                      status === "over"
                        ? "bg-danger/10"
                        : status === "met"
                          ? "bg-success/10"
                          : "bg-background"
                    }`}
                  >
                    <p className="text-xs text-muted">{MACRO_LABELS[key].label}</p>
                    <p className="text-lg font-bold">
                      {formatMacro(data.periodTotals![key])}
                      <span className="text-sm font-normal text-muted">
                        /{formatMacro(data.periodGoals![key])} {MACRO_LABELS[key].unit}
                      </span>
                    </p>
                    <p className={`text-xs ${status === "over" ? "text-danger" : "text-accent"}`}>
                      {status === "over"
                        ? `${formatMacro(Math.abs(data.periodProgress!.remaining[key]))} over`
                        : `${formatMacro(data.periodProgress!.remaining[key])} remaining`}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Avg/day: {formatMacro(data.averageDaily![key])} {MACRO_LABELS[key].unit}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <AdherenceInsights
            days={data.dailyBreakdown}
            daysWithLogs={data.daysWithLogs ?? 0}
            goals={data.goals}
            macroInsights={data.macroInsights ?? []}
          />

          <section>
            <h2 className="mb-3 font-semibold">Daily breakdown</h2>
            <div className="flex flex-col gap-2">
              {data.dailyBreakdown.map((day) => {
                const d = parseDateKey(day.date);
                const label = d.toLocaleDateString("en-IN", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                });
                const proteinPct =
                  day.progress.goals.protein > 0
                    ? Math.min(100, (day.totals.protein / day.progress.goals.protein) * 100)
                    : 0;

                return (
                  <div
                    key={day.date}
                    className="rounded-xl border border-border bg-card p-3"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-medium">{label}</span>
                      <span className="text-xs text-muted">
                        {formatMacro(day.totals.calories)} kcal · {formatMacro(day.totals.protein)}g protein
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-border">
                      <div
                        className="h-full rounded-full bg-accent transition-all"
                        style={{ width: `${proteinPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
