import type { Food, FoodInput } from "../../types";
import type { FoodRepository } from "../interfaces";
import { normalizeFood, slugify } from "../foodUtils";
import { dataPath, readJsonFile, writeJsonFile } from "./client";

type FoodsStore = Record<string, Food>;

export class JsonFoodRepository implements FoodRepository {
  private foodsFile = dataPath("foods.json");

  private async readFoods(): Promise<FoodsStore> {
    return readJsonFile<FoodsStore>(this.foodsFile, {});
  }

  private async writeFoods(foods: FoodsStore): Promise<void> {
    await writeJsonFile(this.foodsFile, foods);
  }

  async findAll(): Promise<Record<string, Food>> {
    return this.readFoods();
  }

  async findById(id: string): Promise<Food | null> {
    const foods = await this.readFoods();
    return foods[id] ?? null;
  }

  async create(input: FoodInput): Promise<Food> {
    const foods = await this.readFoods();
    const id = input.id ?? slugify(input.name);

    if (foods[id]) {
      throw new Error("Food with this id already exists");
    }

    const food = normalizeFood(input, id);
    foods[id] = food;
    await this.writeFoods(foods);
    return food;
  }

  async update(id: string, input: FoodInput): Promise<Food> {
    const foods = await this.readFoods();
    if (!foods[id]) throw new Error("Food not found");

    const food = normalizeFood({ ...input, id }, id);
    foods[id] = food;
    await this.writeFoods(foods);
    return food;
  }

  async delete(id: string): Promise<void> {
    const foods = await this.readFoods();
    if (!foods[id]) throw new Error("Food not found");
    delete foods[id];
    await this.writeFoods(foods);
  }
}
