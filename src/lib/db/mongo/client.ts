import { MongoClient, type Db } from "mongodb";

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME ?? "macrotrack";

let clientPromise: Promise<MongoClient> | null = null;

function createClientPromise(): Promise<MongoClient> {
  if (!uri) {
    throw new Error("MONGODB_URI is not set");
  }

  const client = new MongoClient(uri);

  if (process.env.NODE_ENV === "development") {
    if (!global._mongoClientPromise) {
      global._mongoClientPromise = client.connect();
    }
    return global._mongoClientPromise;
  }

  return client.connect();
}

export function isMongoEnabled(): boolean {
  return Boolean(uri);
}

export async function getMongoClient(): Promise<MongoClient> {
  if (!clientPromise) {
    clientPromise = createClientPromise();
  }
  return clientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(dbName);
}

export async function ensureMongoIndexes(): Promise<void> {
  const db = await getMongoDb();

  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("foods").createIndex({ id: 1 }, { unique: true }),
    db.collection("day_logs").createIndex({ userId: 1, date: 1 }, { unique: true }),
  ]);
}

let indexesReady = false;

export async function initMongo(): Promise<void> {
  if (!isMongoEnabled() || indexesReady) return;
  await ensureMongoIndexes();
  indexesReady = true;
}
