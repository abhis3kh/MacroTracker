import type {
  DayLog,
  Food,
  FoodInput,
  LogEntry,
  MealType,
  User,
  UserGoals,
  UserProfile,
} from "../types";

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(data: {
    email: string;
    passwordHash: string;
  }): Promise<User>;
  updateProfile(id: string, profile: UserProfile, goals: UserGoals): Promise<User>;
  updateGoals(id: string, goals: UserGoals): Promise<User>;
  completeOnboarding(id: string, profile: UserProfile, goals: UserGoals): Promise<User>;
}

export interface FoodRepository {
  findAll(): Promise<Record<string, Food>>;
  findById(id: string): Promise<Food | null>;
  create(input: FoodInput): Promise<Food>;
  update(id: string, input: FoodInput): Promise<Food>;
  delete(id: string): Promise<void>;
}

export interface LogRepository {
  getDayLog(userId: string, date: string): Promise<DayLog>;
  getLogsInRange(userId: string, startDate: string, endDate: string): Promise<DayLog[]>;
  addEntry(userId: string, date: string, entry: Omit<LogEntry, "id" | "createdAt">): Promise<LogEntry>;
  updateEntry(
    userId: string,
    date: string,
    entryId: string,
    updates: Partial<Pick<LogEntry, "foodId" | "quantity" | "meal">>,
  ): Promise<LogEntry>;
  deleteEntry(userId: string, date: string, entryId: string): Promise<void>;
  clearMeal(userId: string, date: string, meal: MealType): Promise<number>;
}

export interface Database {
  users: UserRepository;
  foods: FoodRepository;
  logs: LogRepository;
}
