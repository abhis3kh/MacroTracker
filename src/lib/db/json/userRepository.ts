import { v4 as uuidv4 } from "uuid";
import type { User, UserGoals, UserProfile } from "../../types";
import type { UserRepository } from "../interfaces";
import { dataPath, readJsonFile, writeJsonFile } from "./client";

type UsersStore = Record<string, User>;
type EmailIndex = Record<string, string>;

const EMPTY_GOALS: UserGoals = {
  protein: 0,
  fat: 0,
  carb: 0,
  calories: 0,
  fiber: 0,
  water: 0,
};

export class JsonUserRepository implements UserRepository {
  private usersFile = dataPath("users.json");
  private emailFile = dataPath("email-index.json");

  private async readUsers(): Promise<UsersStore> {
    return readJsonFile<UsersStore>(this.usersFile, {});
  }

  private async readEmailIndex(): Promise<EmailIndex> {
    return readJsonFile<EmailIndex>(this.emailFile, {});
  }

  private async writeUsers(users: UsersStore): Promise<void> {
    await writeJsonFile(this.usersFile, users);
  }

  private async writeEmailIndex(index: EmailIndex): Promise<void> {
    await writeJsonFile(this.emailFile, index);
  }

  async findByEmail(email: string): Promise<User | null> {
    const index = await this.readEmailIndex();
    const userId = index[email.toLowerCase()];
    if (!userId) return null;
    return this.findById(userId);
  }

  async findById(id: string): Promise<User | null> {
    const users = await this.readUsers();
    return users[id] ?? null;
  }

  async create(data: { email: string; passwordHash: string }): Promise<User> {
    const users = await this.readUsers();
    const index = await this.readEmailIndex();
    const email = data.email.toLowerCase();

    if (index[email]) {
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

    users[user.id] = user;
    index[email] = user.id;

    await this.writeUsers(users);
    await this.writeEmailIndex(index);
    return user;
  }

  async updateProfile(id: string, profile: UserProfile, goals: UserGoals): Promise<User> {
    const users = await this.readUsers();
    const user = users[id];
    if (!user) throw new Error("User not found");

    user.profile = profile;
    user.goals = goals;
    users[id] = user;
    await this.writeUsers(users);
    return user;
  }

  async updateGoals(id: string, goals: UserGoals): Promise<User> {
    const users = await this.readUsers();
    const user = users[id];
    if (!user) throw new Error("User not found");

    user.goals = goals;
    users[id] = user;
    await this.writeUsers(users);
    return user;
  }

  async completeOnboarding(id: string, profile: UserProfile, goals: UserGoals): Promise<User> {
    const users = await this.readUsers();
    const user = users[id];
    if (!user) throw new Error("User not found");

    user.profile = profile;
    user.goals = goals;
    user.onboardingComplete = true;
    users[id] = user;
    await this.writeUsers(users);
    return user;
  }
}
