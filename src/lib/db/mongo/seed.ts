import { readFile } from "fs/promises";
import path from "path";
import type { Food } from "../../types";
import { getMongoDb, initMongo } from "./client";

export async function seedFoodsIfEmpty(): Promise<void> {
  await initMongo();
  const db = await getMongoDb();
  const collection = db.collection<Food>("foods");

  const count = await collection.countDocuments();
  if (count > 0) return;

  const seedPath = path.join(process.cwd(), "data", "foods.json");
  const raw = await readFile(seedPath, "utf-8");
  const seedData = JSON.parse(raw) as Record<string, Food>;
  const foods = Object.values(seedData);

  if (foods.length === 0) return;

  await collection.insertMany(foods);
}
