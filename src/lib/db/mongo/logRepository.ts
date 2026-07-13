import { v4 as uuidv4 } from "uuid";
import type { DayLog, LogEntry, MealType } from "../../types";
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
    entry: Omit<LogEntry, "id" | "createdAt">,
  ): Promise<LogEntry> {
    const col = await this.collection();
    const newEntry: LogEntry = {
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

  async updateEntry(
    userId: string,
    date: string,
    entryId: string,
    updates: Partial<Pick<LogEntry, "foodId" | "quantity" | "meal">>,
  ): Promise<LogEntry> {
    const col = await this.collection();
    const doc = await col.findOne({ userId, date });
    if (!doc) throw new Error("Entry not found");

    const index = doc.entries.findIndex((e) => e.id === entryId);
    if (index === -1) throw new Error("Entry not found");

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

    return previous?.entries.filter((entry) => entry.meal === meal).length ?? 0;
  }
}
