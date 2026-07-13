import { v4 as uuidv4 } from "uuid";
import type { DayLog, LogEntry, MealType } from "../../types";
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
    entry: Omit<LogEntry, "id" | "createdAt">,
  ): Promise<LogEntry> {
    const logs = await this.readUserLogs(userId);
    const newEntry: LogEntry = {
      ...entry,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
    };

    if (!logs[date]) logs[date] = [];
    logs[date].push(newEntry);
    await this.writeUserLogs(userId, logs);
    return newEntry;
  }

  async updateEntry(
    userId: string,
    date: string,
    entryId: string,
    updates: Partial<Pick<LogEntry, "foodId" | "quantity" | "meal">>,
  ): Promise<LogEntry> {
    const logs = await this.readUserLogs(userId);
    const entries = logs[date] ?? [];
    const index = entries.findIndex((e) => e.id === entryId);

    if (index === -1) throw new Error("Entry not found");

    entries[index] = { ...entries[index], ...updates };
    logs[date] = entries;
    await this.writeUserLogs(userId, logs);
    return entries[index];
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
    const remainingEntries = entries.filter((entry) => entry.meal !== meal);
    const clearedCount = entries.length - remainingEntries.length;

    logs[date] = remainingEntries;
    await this.writeUserLogs(userId, logs);
    return clearedCount;
  }
}
