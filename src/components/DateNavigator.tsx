"use client";

import { addDays, formatDateKey, parseDateKey } from "@/lib/macros";

interface DateNavigatorProps {
  date: string;
  onChange: (date: string) => void;
  maxDaysBack?: number | null;
}

export function DateNavigator({ date, onChange, maxDaysBack }: DateNavigatorProps) {
  const today = formatDateKey(new Date());
  const current = parseDateKey(date);
  const todayDate = parseDateKey(today);
  const daysBack = Math.round((todayDate.getTime() - current.getTime()) / (86400000));
  const canGoForward = date < today;
  const backLimit = maxDaysBack === undefined ? 6 : maxDaysBack;
  const canGoBack = backLimit === null || daysBack < backLimit;

  const label =
    date === today
      ? "Today"
      : current.toLocaleDateString("en-IN", {
          weekday: "short",
          day: "numeric",
          month: "short",
        });

  return (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        disabled={!canGoBack}
        onClick={() => onChange(formatDateKey(addDays(current, -1)))}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-lg disabled:opacity-30"
        aria-label="Previous day"
      >
        ‹
      </button>

      <div className="flex flex-1 flex-col items-center">
        <span className="text-base font-semibold">{label}</span>
        {date !== today && (
          <button
            type="button"
            onClick={() => onChange(today)}
            className="text-xs text-accent"
          >
            Jump to Today
          </button>
        )}
      </div>

      <button
        type="button"
        disabled={!canGoForward}
        onClick={() => onChange(formatDateKey(addDays(current, 1)))}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-lg disabled:opacity-30"
        aria-label="Next day"
      >
        ›
      </button>
    </div>
  );
}
