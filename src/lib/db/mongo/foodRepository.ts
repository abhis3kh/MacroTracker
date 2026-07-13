import type { Food, FoodInput } from "../../types";
import type { FoodRepository } from "../interfaces";
import { foodToRecord, normalizeFood, slugify } from "../foodUtils";
import { getMongoDb, initMongo } from "./client";
import { seedFoodsIfEmpty } from "./seed";

export class MongoFoodRepository implements FoodRepository {
  private async collection() {
    await initMongo();
    await seedFoodsIfEmpty();
    return (await getMongoDb()).collection<Food>("foods");
  }

  async findAll(): Promise<Record<string, Food>> {
    const col = await this.collection();
    const foods = await col.find().sort({ name: 1 }).toArray();
    return foodToRecord(foods);
  }

  async findById(id: string): Promise<Food | null> {
    const col = await this.collection();
    return col.findOne({ id });
  }

  async create(input: FoodInput): Promise<Food> {
    const col = await this.collection();
    const id = input.id ?? slugify(input.name);

    const existing = await col.findOne({ id });
    if (existing) {
      throw new Error("Food with this id already exists");
    }

    const food = normalizeFood(input, id);
    await col.insertOne(food);
    return food;
  }

  async update(id: string, input: FoodInput): Promise<Food> {
    const col = await this.collection();
    const food = normalizeFood({ ...input, id }, id);

    const result = await col.findOneAndReplace({ id }, food, { returnDocument: "after" });
    if (!result) throw new Error("Food not found");
    return result;
  }

  async delete(id: string): Promise<void> {
    const col = await this.collection();
    const result = await col.deleteOne({ id });
    if (result.deletedCount === 0) throw new Error("Food not found");
  }
}
