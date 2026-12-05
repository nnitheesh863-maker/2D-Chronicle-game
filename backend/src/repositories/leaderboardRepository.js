import { getDb } from "../config/database.js";
import { asSafeInt, asSafeString } from "../models/schemas.js";

const memoryRuns = [];

export async function recordLeaderboardRun(entry) {
  const doc = {
    playerId: asSafeString(entry.playerId),
    displayName: asSafeString(entry.displayName).slice(0, 28),
    level: asSafeInt(entry.level, 1),
    difficulty: asSafeString(entry.difficulty),
    score: asSafeInt(entry.score, 0),
    stars: asSafeInt(entry.stars, 1),
    durationMs: asSafeInt(entry.durationMs, 1000),
    actionsUsed: asSafeInt(entry.actionsUsed, 1),
    inkDamage: Number(entry.inkDamage) || 0,
    createdAt: new Date(),
  };

  const db = getDb();
  if (!db) {
    memoryRuns.push(doc);
    return doc;
  }

  const result = await db.collection("leaderboard").insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function fetchLeaderboard({ level, limit = 20 }) {
  const safeLimit = Math.min(Math.max(asSafeInt(limit, 20), 1), 50);
  const hasLevel = level != null;
  const safeLevel = hasLevel ? asSafeInt(level, 1) : null;

  const db = getDb();
  if (!db) {
    return memoryRuns
      .filter((item) => (!hasLevel ? true : item.level === safeLevel))
      .sort((a, b) => b.score - a.score || a.durationMs - b.durationMs)
      .slice(0, safeLimit);
  }

  const collection = db.collection("leaderboard");
  if (hasLevel) {
    // Matches ESR compound index: { level: 1, score: -1, durationMs: 1 }
    return collection
      .find({ level: safeLevel })
      .project({
        _id: 0,
        playerId: 1,
        displayName: 1,
        level: 1,
        difficulty: 1,
        score: 1,
        stars: 1,
        durationMs: 1,
        createdAt: 1,
      })
      .sort({ score: -1, durationMs: 1 })
      .limit(safeLimit)
      .toArray();
  }

  // Aggregation pipeline with $match first (aggregate best per player across chapters)
  return collection
    .aggregate([
      { $match: { score: { $gt: 0 } } },
      { $sort: { score: -1, durationMs: 1 } },
      {
        $group: {
          _id: "$playerId",
          displayName: { $first: "$displayName" },
          bestScore: { $max: "$score" },
          totalStars: { $sum: "$stars" },
          runsCount: { $sum: 1 },
          fastestMs: { $min: "$durationMs" },
          latestLevel: { $max: "$level" },
        },
      },
      { $sort: { bestScore: -1, fastestMs: 1 } },
      { $limit: safeLimit },
      {
        $project: {
          _id: 0,
          playerId: "$_id",
          displayName: 1,
          score: "$bestScore",
          stars: "$totalStars",
          runsCount: 1,
          durationMs: "$fastestMs",
          level: "$latestLevel",
        },
      },
    ])
    .toArray();
}
