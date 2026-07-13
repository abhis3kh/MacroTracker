import { v4 as uuidv4 } from "uuid";
import type { User, UserGoals, UserProfile } from "../../types";
import type { UserRepository } from "../interfaces";
import { getMongoDb, initMongo } from "./client";

const EMPTY_GOALS: UserGoals = {
  protein: 0,
  fat: 0,
  carb: 0,
  calories: 0,
  fiber: 0,
  water: 0,
};

export class MongoUserRepository implements UserRepository {
  private async collection() {
    await initMongo();
    return (await getMongoDb()).collection<User>("users");
  }

  async findByEmail(email: string): Promise<User | null> {
    const col = await this.collection();
    return col.findOne({ email: email.toLowerCase() });
  }

  async findById(id: string): Promise<User | null> {
    const col = await this.collection();
    return col.findOne({ id });
  }

  async create(data: { email: string; passwordHash: string }): Promise<User> {
    const col = await this.collection();
    const email = data.email.toLowerCase();

    const existing = await col.findOne({ email });
    if (existing) {
      throw new Error("Email already registered");
    }

    const user: User = {
      id: uuidv4(),
      email,
      passwordHash: data.passwordHash,
      profile: { name: "" },
      goals: { ...EMPTY_GOALS },
      onboardingComplete: false,
      createdAt: new Date().toISOString(),
    };

    await col.insertOne(user);
    return user;
  }

  async updateProfile(id: string, profile: UserProfile, goals: UserGoals): Promise<User> {
    const col = await this.collection();
    const result = await col.findOneAndUpdate(
      { id },
      { $set: { profile, goals } },
      { returnDocument: "after" },
    );

    if (!result) throw new Error("User not found");
    return result;
  }

  async updateGoals(id: string, goals: UserGoals): Promise<User> {
    const col = await this.collection();
    const result = await col.findOneAndUpdate(
      { id },
      { $set: { goals } },
      { returnDocument: "after" },
    );

    if (!result) throw new Error("User not found");
    return result;
  }

  async completeOnboarding(id: string, profile: UserProfile, goals: UserGoals): Promise<User> {
    const col = await this.collection();
    const result = await col.findOneAndUpdate(
      { id },
      { $set: { profile, goals, onboardingComplete: true } },
      { returnDocument: "after" },
    );

    if (!result) throw new Error("User not found");
    return result;
  }
}
