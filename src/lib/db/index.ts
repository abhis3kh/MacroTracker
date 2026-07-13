import type { Database } from "./interfaces";
import { isMongoEnabled } from "./mongo/client";
import { MongoFoodRepository } from "./mongo/foodRepository";
import { MongoLogRepository } from "./mongo/logRepository";
import { MongoUserRepository } from "./mongo/userRepository";
import { JsonFoodRepository } from "./json/foodRepository";
import { JsonLogRepository } from "./json/logRepository";
import { JsonUserRepository } from "./json/userRepository";

let db: Database | null = null;

export function getDatabase(): Database {
  if (!db) {
    if (isMongoEnabled()) {
      db = {
        users: new MongoUserRepository(),
        foods: new MongoFoodRepository(),
        logs: new MongoLogRepository(),
      };
    } else {
      db = {
        users: new JsonUserRepository(),
        foods: new JsonFoodRepository(),
        logs: new JsonLogRepository(),
      };
    }
  }
  return db;
}

export function getStorageMode(): "mongodb" | "json" {
  return isMongoEnabled() ? "mongodb" : "json";
}
