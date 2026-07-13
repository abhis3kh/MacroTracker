import { v4 as uuidv4 } from "uuid";
import {
  isHydrationEntry,
  type DayLog,
  type FoodLogEntry,
  type HydrationLogEntry,
  type LogEntry,
  type MealType,
} from "../../types";
import type { LogRepository } from "../interfaces";
import { dataPath, readJsonFile, writeJsonFile } from "./client";

type UserLogsStore = Record<string, LogEntry[]>;

export class JsonLogRepository implements LogRepository {
  private logFile(userId: string): string {
    return dataPath("logs", `${userId}.json`);
  }

  private async readUserLogs(userId: string): Promise<UserLogsStore> {
    return readJsonFile<UserLogsStore>(this.logFile(userId), {});
  }

  private async writeUserLogs(userId: string, logs: UserLogsStore): Promise<void> {
    await writeJsonFile(this.logFile(userId), logs);
  }

  async getDayLog(userId: string, date: string): Promise<DayLog> {
    const logs = await this.readUserLogs(userId);
    return { date, entries: logs[date] ?? [] };
  }

  async getLogsInRange(userId: string, startDate: string, endDate: string): Promise<DayLog[]> {
    const logs = await this.readUserLogs(userId);
    const dates = Object.keys(logs)
      .filter((d) => d >= startDate && d <= endDate)
      .sort();

    return dates.map((date) => ({ date, entries: logs[date] }));
  }

  async addEntry(
    userId: string,
    date: string,
    entry: Omit<FoodLogEntry, "id" | "createdAt">,
  ): Promise<FoodLogEntry> {
    const logs = await this.readUserLogs(userId);
    const newEntry: FoodLogEntry = {
      ...entry,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
    };

    if (!logs[date]) logs[date] = [];
    logs[date].push(newEntry);
    await this.writeUserLogs(userId, logs);
    return newEntry;
  }

  async addHydration(userId: string, date: string, waterMl: number): Promise<HydrationLogEntry> {
    const logs = await this.readUserLogs(userId);
    const newEntry: HydrationLogEntry = {
      id: uuidv4(),
      waterMl,
      kind: "hydration",
      createdAt: new Date().toISOString(),
    };

    if (!logs[date]) logs[date] = [];
    logs[date].push(newEntry);
    await this.writeUserLogs(userId, logs);
    return newEntry;
  }

  async removeHydration(userId: string, date: string, waterMl: number): Promise<number> {
    const logs = await this.readUserLogs(userId);
    const entries = logs[date] ?? [];
    const loggedWater = entries
      .filter(isHydrationEntry)
      .reduce((total, entry) => total + entry.waterMl, 0);

    if (loggedWater < waterMl) return 0;

    let remaining = waterMl;
    for (let index = entries.length - 1; index >= 0 && remaining > 0; index -= 1) {
      const entry = entries[index];
      if (!isHydrationEntry(entry)) continue;

      if (entry.waterMl <= remaining) {
        remaining -= entry.waterMl;
        entries.splice(index, 1);
      } else {
        entries[index] = { ...entry, waterMl: entry.waterMl - remaining };
        remaining = 0;
      }
    }

    logs[date] = entries;
    await this.writeUserLogs(userId, logs);
    return waterMl;
  }

  async updateEntry(
    userId: string,
    date: string,
    entryId: string,
    updates: Partial<Pick<FoodLogEntry, "foodId" | "quantity" | "meal">>,
  ): Promise<FoodLogEntry> {
    const logs = await this.readUserLogs(userId);
    const entries = logs[date] ?? [];
    const index = entries.findIndex((e) => e.id === entryId);

    if (index === -1) throw new Error("Entry not found");
    if (isHydrationEntry(entries[index])) throw new Error("Hydration entries cannot be edited here");

    const updated = { ...entries[index], ...updates };
    entries[index] = updated;
    logs[date] = entries;
    await this.writeUserLogs(userId, logs);
    return updated;
  }

  async deleteEntry(userId: string, date: string, entryId: string): Promise<void> {
    const logs = await this.readUserLogs(userId);
    const entries = logs[date] ?? [];
    logs[date] = entries.filter((e) => e.id !== entryId);
    await this.writeUserLogs(userId, logs);
  }

  async clearMeal(userId: string, date: string, meal: MealType): Promise<number> {
    const logs = await this.readUserLogs(userId);
    const entries = logs[date] ?? [];
    const remainingEntries = entries.filter(
      (entry) => isHydrationEntry(entry) || entry.meal !== meal,
    );
    const clearedCount = entries.length - remainingEntries.length;

    logs[date] = remainingEntries;
    await this.writeUserLogs(userId, logs);
    return clearedCount;
  }
}
