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
import { getMongoDb, initMongo } from "./client";

interface DayLogDoc {
  userId: string;
  date: string;
  entries: LogEntry[];
}

export class MongoLogRepository implements LogRepository {
  private async collection() {
    await initMongo();
    return (await getMongoDb()).collection<DayLogDoc>("day_logs");
  }

  async getDayLog(userId: string, date: string): Promise<DayLog> {
    const col = await this.collection();
    const doc = await col.findOne({ userId, date });
    return { date, entries: doc?.entries ?? [] };
  }

  async getLogsInRange(userId: string, startDate: string, endDate: string): Promise<DayLog[]> {
    const col = await this.collection();
    const docs = await col
      .find({ userId, date: { $gte: startDate, $lte: endDate } })
      .sort({ date: 1 })
      .toArray();

    return docs.map((doc) => ({ date: doc.date, entries: doc.entries }));
  }

  async addEntry(
    userId: string,
    date: string,
    entry: Omit<FoodLogEntry, "id" | "createdAt">,
  ): Promise<FoodLogEntry> {
    const col = await this.collection();
    const newEntry: FoodLogEntry = {
      ...entry,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
    };

    await col.updateOne(
      { userId, date },
      { $push: { entries: newEntry }, $setOnInsert: { userId, date } },
      { upsert: true },
    );

    return newEntry;
  }

  async addHydration(userId: string, date: string, waterMl: number): Promise<HydrationLogEntry> {
    const col = await this.collection();
    const newEntry: HydrationLogEntry = {
      id: uuidv4(),
      waterMl,
      kind: "hydration",
      createdAt: new Date().toISOString(),
    };

    await col.updateOne(
      { userId, date },
      { $push: { entries: newEntry }, $setOnInsert: { userId, date } },
      { upsert: true },
    );

    return newEntry;
  }

  async removeHydration(userId: string, date: string, waterMl: number): Promise<number> {
    const col = await this.collection();
    const doc = await col.findOne({ userId, date });
    if (!doc) return 0;

    const loggedWater = doc.entries
      .filter(isHydrationEntry)
      .reduce((total, entry) => total + entry.waterMl, 0);
    if (loggedWater < waterMl) return 0;

    let remaining = waterMl;
    const entries = [...doc.entries];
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

    await col.updateOne({ userId, date }, { $set: { entries } });
    return waterMl;
  }

  async updateEntry(
    userId: string,
    date: string,
    entryId: string,
    updates: Partial<Pick<FoodLogEntry, "foodId" | "quantity" | "meal">>,
  ): Promise<FoodLogEntry> {
    const col = await this.collection();
    const doc = await col.findOne({ userId, date });
    if (!doc) throw new Error("Entry not found");

    const index = doc.entries.findIndex((e) => e.id === entryId);
    if (index === -1) throw new Error("Entry not found");
    if (isHydrationEntry(doc.entries[index])) {
      throw new Error("Hydration entries cannot be edited here");
    }

    const updated = { ...doc.entries[index], ...updates };
    doc.entries[index] = updated;

    await col.updateOne({ userId, date }, { $set: { entries: doc.entries } });
    return updated;
  }

  async deleteEntry(userId: string, date: string, entryId: string): Promise<void> {
    const col = await this.collection();
    const result = await col.updateOne(
      { userId, date },
      { $pull: { entries: { id: entryId } } },
    );

    if (result.matchedCount === 0) throw new Error("Entry not found");
  }

  async clearMeal(userId: string, date: string, meal: MealType): Promise<number> {
    const col = await this.collection();
    const previous = await col.findOneAndUpdate(
      { userId, date },
      { $pull: { entries: { meal } } },
      { returnDocument: "before" },
    );

    return (
      previous?.entries.filter(
        (entry) => !isHydrationEntry(entry) && entry.meal === meal,
      ).length ?? 0
    );
  }
}
