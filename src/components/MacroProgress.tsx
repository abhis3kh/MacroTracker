"use client";

import type { MacroKey } from "@/lib/types";
import { MACRO_LABELS } from "@/lib/types";
import { formatMacro } from "@/lib/macros";

const MACRO_COLORS: Record<MacroKey, string> = {
  protein: "var(--protein)",
  fat: "var(--fat)",
  carb: "var(--carb)",
  calories: "var(--calories)",
  fiber: "var(--fiber)",
  water: "var(--water)",
};

interface MacroRingProps {
  macro: MacroKey;
  current: number;
  goal: number;
  remaining: number;
  status: "under" | "met" | "over";
  size?: "sm" | "md" | "lg";
  showProgressOutline?: boolean;
}

export function MacroRing({
  macro,
  current,
  goal,
  remaining,
  status,
  size = "md",
}: MacroRingProps) {
  const pct = goal > 0 ? Math.min(100, Math.max(0, (current / goal) * 100)) : 0;
  const color = MACRO_COLORS[macro];
  const { label, unit } = MACRO_LABELS[macro];

  const dims = size === "sm" ? 72 : size === "lg" ? 104 : 88;
  const stroke = size === "sm" ? 7 : 8;
  const radius = (dims - stroke) / 2;
  const center = dims / 2;

  const statusColor =
    status === "over" ? "var(--danger)" : status === "met" ? "var(--success)" : color;

  // pathLength=100 makes progress a simple 0–100 dash (one clean arc from the top).
  const progress = Math.round(pct * 100) / 100;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: dims, height: dims }}>
        <svg
          width={dims}
          height={dims}
          viewBox={`0 0 ${dims} ${dims}`}
          className="-rotate-90"
          aria-hidden
        >
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth={stroke}
          />
          {progress > 0 && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={statusColor}
              strokeWidth={stroke}
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${progress} ${100 - progress}`}
              className="transition-[stroke-dasharray] duration-500 ease-out"
            />
          )}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-bold">{Math.round(pct)}%</span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-xs font-medium text-muted">{label}</p>
        <p className="text-sm font-semibold">
          {formatMacro(current)}
          <span className="font-normal text-muted">
            /{formatMacro(goal)}
            {unit === "kcal" ? "" : unit}
          </span>
        </p>
        {status === "under" && remaining > 0 && (
          <p className="text-xs text-accent">
            {formatMacro(remaining)}
            {unit === "kcal" ? "" : unit} left
          </p>
        )}
        {status === "over" && (
          <p className="text-xs text-danger">
            {formatMacro(Math.abs(remaining))}
            {unit === "kcal" ? "" : unit} over
          </p>
        )}
        {status === "met" && <p className="text-xs text-success">Goal met</p>}
      </div>
    </div>
  );
}

interface MacroBarProps {
  macro: MacroKey;
  current: number;
  goal: number;
  remaining: number;
  status: "under" | "met" | "over";
}

export function MacroBar({ macro, current, goal, remaining, status }: MacroBarProps) {
  const pct = goal > 0 ? Math.min(100, (current / goal) * 100) : 0;
  const { label, unit } = MACRO_LABELS[macro];
  const color = MACRO_COLORS[macro];

  const barColor =
    status === "over" ? "var(--danger)" : status === "met" ? "var(--success)" : color;

  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-sm text-muted">
          {formatMacro(current)}/{formatMacro(goal)} {unit}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
      <p
        className={`mt-1.5 text-xs ${status === "over" ? "text-danger" : status === "met" ? "text-success" : "text-accent"}`}
      >
        {status === "under" && remaining > 0 && `${formatMacro(remaining)} ${unit} remaining`}
        {status === "over" && `${formatMacro(Math.abs(remaining))} ${unit} over goal`}
        {status === "met" && "Goal reached"}
      </p>
    </div>
  );
}
