import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db";
import {
  calcLogTotals,
  calcProgress,
  formatDateKey,
  getMonthDates,
  getWeekDates,
  MACRO_KEYS,
  parseDateKey,
  roundMacro,
  sumMacros,
} from "@/lib/macros";
import type { MacroKey, MacroValues } from "@/lib/types";

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period") ?? "day";
  const dateParam = searchParams.get("date") ?? formatDateKey(new Date());
  const anchor = parseDateKey(dateParam);

  const db = getDatabase();
  const foods = await db.foods.findAll();

  if (period === "day") {
    const dayLog = await db.logs.getDayLog(session.id, dateParam);
    const totals = calcLogTotals(dayLog.entries, foods);
    const progress = calcProgress(totals, session.goals);
    return NextResponse.json({ period, date: dateParam, totals, progress, goals: session.goals });
  }

  const dates = period === "week" ? getWeekDates(anchor) : getMonthDates(anchor);
  const startDate = dates[0];
  const endDate = dates[dates.length - 1];
  const logs = await db.logs.getLogsInRange(session.id, startDate, endDate);
  const logMap = Object.fromEntries(logs.map((l) => [l.date, l.entries]));

  const dailyBreakdown = dates.map((date) => {
    const entries = logMap[date] ?? [];
    const totals = calcLogTotals(entries, foods);
    const progress = calcProgress(totals, session.goals);
    return { date, totals, progress };
  });

  const periodTotals = sumMacros(dailyBreakdown.map((d) => d.totals));
  const daysWithLogs = dailyBreakdown.filter((d) =>
    MACRO_KEYS.some((k) => d.totals[k] > 0),
  ).length;

  const dayCount = period === "week" ? 7 : dates.length;
  const averageDaily = {} as MacroValues;
  for (const key of MACRO_KEYS) {
    averageDaily[key] = roundMacro(periodTotals[key] / dayCount);
  }

  const goalMultiplier = period === "week" ? 7 : dayCount;
  const periodGoals = {} as MacroValues;
  for (const key of MACRO_KEYS) {
    periodGoals[key] = session.goals[key] * goalMultiplier;
  }

  const periodProgress = calcProgress(periodTotals, periodGoals);

  const macroInsights = MACRO_KEYS.map((key: MacroKey) => {
    const goal = session.goals[key];
    const avg = averageDaily[key];
    const remainingToday = Math.max(0, goal - (dailyBreakdown.find((d) => d.date === dateParam)?.totals[key] ?? 0));
    return {
      key,
      dailyGoal: goal,
      periodTotal: periodTotals[key],
      periodGoal: periodGoals[key],
      dailyAverage: avg,
      remainingToday,
      status: periodProgress.status[key],
    };
  });

  return NextResponse.json({
    period,
    date: dateParam,
    startDate,
    endDate,
    dailyBreakdown,
    periodTotals,
    periodGoals,
    periodProgress,
    averageDaily,
    daysWithLogs,
    macroInsights,
    goals: session.goals,
  });
}
