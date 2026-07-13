"use client";

import { THEMES } from "@/lib/themes";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();

  if (compact) {
    return (
      <div className="flex gap-1.5">
        {THEMES.map((t) => {
          const active = theme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              title={t.label}
              aria-label={`Theme: ${t.label}`}
              aria-pressed={active}
              onClick={() => setTheme(t.id)}
              className={`h-8 w-8 rounded-full border-2 transition-all duration-200 ${
                active
                  ? "scale-105 border-accent ring-2 ring-accent/30"
                  : "border-border opacity-80 hover:scale-105 hover:opacity-100"
              }`}
              style={{ background: t.swatch }}
            />
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {THEMES.map((t) => {
        const active = theme === t.id;
        return (
          <button
            key={t.id}
            type="button"
            aria-pressed={active}
            onClick={() => setTheme(t.id)}
            className={`flex items-center gap-2 rounded-xl border px-3 py-3 text-left text-sm font-medium transition-all duration-200 ${
              active
                ? "scale-[1.02] border-accent bg-accent/10 text-accent shadow-sm"
                : "border-border bg-background text-foreground hover:bg-card-hover"
            }`}
          >
            <span
              className="h-5 w-5 shrink-0 rounded-full border border-border"
              style={{ background: t.swatch }}
            />
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
