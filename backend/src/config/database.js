import { MongoClient, ServerApiVersion } from "mongodb";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const POOL_SIZE_MAX = isServerless ? 5 : 20;
const POOL_SIZE_MIN = isServerless ? 0 : 2;
const SERVER_SELECTION_TIMEOUT_MS = 5_000;
const MAX_IDLE_TIME_MS = 30_000;

/**
 * Single shared MongoClient per process (and cached promise across serverless invocations
 * per api-database-mongodb Pattern 5).
 */
let client = null;
let clientPromise = null;
let dbConnected = false;

export async function connectDatabase() {
  if (!env.MONGODB_URI) {
    if (!isServerless) {
      logger.warn("MONGODB_URI not set; running with in-memory fallback store");
    }
    return null;
  }

  if (clientPromise) {
    return clientPromise;
  }

  client = new MongoClient(env.MONGODB_URI, {
    maxPoolSize: POOL_SIZE_MAX,
    minPoolSize: POOL_SIZE_MIN,
    ...(isServerless ? { maxIdleTimeMS: MAX_IDLE_TIME_MS } : {}),
    serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
  });

  clientPromise = client
    .connect()
    .then(async (connectedClient) => {
      await connectedClient.db(env.MONGODB_DB_NAME).command({ ping: 1 });
      dbConnected = true;
      logger.info({ db: env.MONGODB_DB_NAME, serverless: isServerless }, "Connected to MongoDB via native driver");
      return connectedClient;
    })
    .catch((err) => {
      dbConnected = false;
      clientPromise = null;
      logger.error({ err: err.message }, "MongoDB connection failed; using in-memory fallback");
      return null;
    });

  return clientPromise;
}

export function getDb() {
  if (!client || !dbConnected) {
    return null;
  }
  return client.db(env.MONGODB_DB_NAME);
}

export function isDatabaseConnected() {
  return dbConnected;
}

export async function pingDatabase() {
  const db = getDb();
  if (!db) return false;
  try {
    await db.command({ ping: 1 });
    return true;
  } catch {
    return false;
  }
}

export async function closeDatabase() {
  if (client) {
    await client.close();
    client = null;
    clientPromise = null;
    dbConnected = false;
    logger.info("MongoClient closed cleanly");
  }
}
