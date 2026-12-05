import { getDb } from "../config/database.js";
import { asSafeInt, asSafeString } from "../models/schemas.js";

const memoryProgress = new Map();
const memoryAchievements = new Map();

function createDefaultProgress(playerId) {
  return {
    playerId,
    unlockedLevel: 1,
    totalScore: 0,
    totalActions: 0,
    levels: {},
    updatedAt: new Date(),
  };
}

export async function getPlayerProgress(playerId) {
  const safePlayerId = asSafeString(playerId);
  const db = getDb();
  if (!db) {
    return memoryProgress.get(safePlayerId) || createDefaultProgress(safePlayerId);
  }

  const doc = await db.collection("progress").findOne({ playerId: safePlayerId });
  return doc || createDefaultProgress(safePlayerId);
}

export async function upsertLevelProgress(playerId, levelRecord, nextUnlockedLevel) {
  const safePlayerId = asSafeString(playerId);
  const levelNum = asSafeInt(levelRecord.level, 1);
  const levelKey = `levels.${levelNum}`;
  const now = new Date();

  const db = getDb();
  if (!db) {
    const current = memoryProgress.get(safePlayerId) || createDefaultProgress(safePlayerId);
    const prevLevel = current.levels[levelNum];
    const mergedLevel = {
      level: levelNum,
      completed: Boolean(prevLevel?.completed || levelRecord.completed),
      bestScore: Math.max(prevLevel?.bestScore ?? 0, levelRecord.score),
      bestStars: Math.max(prevLevel?.bestStars ?? 0, levelRecord.stars),
      bestTimeMs:
        prevLevel?.bestTimeMs != null
          ? Math.min(prevLevel.bestTimeMs, levelRecord.durationMs)
          : levelRecord.durationMs,
      attempts: (prevLevel?.attempts ?? 0) + 1,
      lastPlayedAt: now,
    };

    const nextLevels = { ...current.levels, [levelNum]: mergedLevel };
    const totalScore = Object.values(nextLevels).reduce((sum, item) => sum + item.bestScore, 0);

    const updated = {
      ...current,
      unlockedLevel: Math.max(current.unlockedLevel, nextUnlockedLevel),
      totalScore,
      totalActions: current.totalActions + levelRecord.actionsUsed,
      levels: nextLevels,
      updatedAt: now,
    };
    memoryProgress.set(safePlayerId, updated);
    return updated;
  }

  const collection = db.collection("progress");
  const existing = await collection.findOne({ playerId: safePlayerId });
  const prevLevel = existing?.levels?.[String(levelNum)];

  const mergedLevel = {
    level: levelNum,
    completed: Boolean(prevLevel?.completed || levelRecord.completed),
    bestScore: Math.max(prevLevel?.bestScore ?? 0, levelRecord.score),
    bestStars: Math.max(prevLevel?.bestStars ?? 0, levelRecord.stars),
    bestTimeMs:
      prevLevel?.bestTimeMs != null
        ? Math.min(prevLevel.bestTimeMs, levelRecord.durationMs)
        : levelRecord.durationMs,
    attempts: (prevLevel?.attempts ?? 0) + 1,
    lastPlayedAt: now,
  };

  // Compute total best score across all 5 chapters atomically
  const allLevels = { ...(existing?.levels || {}), [String(levelNum)]: mergedLevel };
  const totalScore = Object.values(allLevels).reduce(
    (sum, entry) => sum + (Number(entry?.bestScore) || 0),
    0,
  );

  return collection.findOneAndUpdate(
    { playerId: safePlayerId },
    {
      $set: {
        [levelKey]: mergedLevel,
        totalScore,
        updatedAt: now,
      },
      $max: {
        unlockedLevel: nextUnlockedLevel,
      },
      $inc: {
        totalActions: levelRecord.actionsUsed,
      },
      $setOnInsert: {
        playerId: safePlayerId,
        createdAt: now,
      },
    },
    { upsert: true, returnDocument: "after" },
  );
}

export async function getPlayerAchievements(playerId) {
  const safePlayerId = asSafeString(playerId);
  const db = getDb();
  if (!db) {
    return memoryAchievements.get(safePlayerId) || [];
  }

  return db
    .collection("achievements")
    .find({ playerId: safePlayerId })
    .sort({ unlockedAt: -1 })
    .limit(50)
    .toArray();
}

export async function grantAchievements(playerId, badges) {
  if (!badges.length) return [];
  const safePlayerId = asSafeString(playerId);
  const now = new Date();
  const newlyUnlocked = [];

  const db = getDb();
  if (!db) {
    const existing = memoryAchievements.get(safePlayerId) || [];
    const existingKeys = new Set(existing.map((b) => b.key));
    for (const badge of badges) {
      if (!existingKeys.has(badge.key)) {
        const record = { playerId: safePlayerId, ...badge, unlockedAt: now };
        existing.unshift(record);
        newlyUnlocked.push(record);
      }
    }
    memoryAchievements.set(safePlayerId, existing);
    return newlyUnlocked;
  }

  const collection = db.collection("achievements");
  for (const badge of badges) {
    try {
      const doc = {
        playerId: safePlayerId,
        key: badge.key,
        title: badge.title,
        description: badge.description,
        unlockedAt: now,
      };
      await collection.insertOne(doc);
      newlyUnlocked.push(doc);
    } catch (err) {
      // Duplicate key (11000) means badge was already earned earlier; safe to skip.
      if (err?.code !== 11000) {
        throw err;
      }
    }
  }
  return newlyUnlocked;
}
