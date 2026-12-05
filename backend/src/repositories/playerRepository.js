import crypto from "node:crypto";
import { ObjectId } from "mongodb";
import { getDb } from "../config/database.js";
import { ConflictError } from "../utils/errors.js";
import { asSafeString, OBJECT_ID_HEX_REGEX } from "../models/schemas.js";

const memoryPlayers = new Map();

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, original] = String(storedHash).split(":");
  if (!salt || !original) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(original, "hex");
  if (candidate.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(candidate, originalBuf);
}

export function sanitizePlayer(doc) {
  if (!doc) return null;
  return {
    id: doc._id instanceof ObjectId ? doc._id.toHexString() : String(doc._id),
    username: doc.username,
    displayName: doc.displayName,
    isGuest: Boolean(doc.isGuest),
    createdAt: doc.createdAt,
  };
}

export async function createGuestPlayer(displayName) {
  const safeName = asSafeString(displayName || "Chronicle Apprentice").slice(0, 24);
  const guestSuffix = crypto.randomBytes(4).toString("hex");
  const username = `guest_${guestSuffix}`;
  const now = new Date();

  const db = getDb();
  if (!db) {
    const id = new ObjectId().toHexString();
    const record = {
      _id: id,
      username,
      displayName: safeName,
      isGuest: true,
      passwordHash: null,
      createdAt: now,
      updatedAt: now,
    };
    memoryPlayers.set(id, record);
    return sanitizePlayer(record);
  }

  const players = db.collection("players");
  const doc = {
    username,
    displayName: safeName,
    isGuest: true,
    passwordHash: null,
    createdAt: now,
    updatedAt: now,
  };

  const result = await players.insertOne(doc);
  return sanitizePlayer({ _id: result.insertedId, ...doc });
}

export async function createRegisteredPlayer({ username, displayName, password }) {
  const safeUsername = asSafeString(username).toLowerCase();
  const safeDisplayName = asSafeString(displayName);
  const passwordHash = hashPassword(password);
  const now = new Date();

  const db = getDb();
  if (!db) {
    for (const existing of memoryPlayers.values()) {
      if (existing.username === safeUsername) {
        throw new ConflictError("Username is already taken");
      }
    }
    const id = new ObjectId().toHexString();
    const record = {
      _id: id,
      username: safeUsername,
      displayName: safeDisplayName,
      isGuest: false,
      passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    memoryPlayers.set(id, record);
    return sanitizePlayer(record);
  }

  const players = db.collection("players");
  try {
    const doc = {
      username: safeUsername,
      displayName: safeDisplayName,
      isGuest: false,
      passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    const result = await players.insertOne(doc);
    return sanitizePlayer({ _id: result.insertedId, ...doc });
  } catch (err) {
    if (err?.code === 11000) {
      throw new ConflictError("Username is already taken");
    }
    throw err;
  }
}

export async function findPlayerByUsername(username) {
  const safeUsername = asSafeString(username).toLowerCase();
  const db = getDb();
  if (!db) {
    for (const player of memoryPlayers.values()) {
      if (player.username === safeUsername) return player;
    }
    return null;
  }

  return db.collection("players").findOne({ username: safeUsername });
}

export async function findPlayerById(playerId) {
  const safeId = asSafeString(playerId);
  const db = getDb();
  if (!db) {
    return memoryPlayers.get(safeId) || null;
  }

  if (!OBJECT_ID_HEX_REGEX.test(safeId)) {
    return null;
  }

  return db.collection("players").findOne({ _id: new ObjectId(safeId) });
}
