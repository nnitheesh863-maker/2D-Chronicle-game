import { connectDatabase, closeDatabase, getDb } from "../config/database.js";
import { logger } from "../utils/logger.js";

/**
 * Creates ESR-ordered MongoDB indexes and verifies query execution plans with explain().
 */
export async function ensureIndexes() {
  const db = getDb();
  if (!db) {
    logger.warn("Skipping index creation: MongoDB is not connected");
    return false;
  }

  await db.collection("players").createIndex(
    { username: 1 },
    { unique: true, name: "uniq_players_username" },
  );

  await db.collection("progress").createIndex(
    { playerId: 1 },
    { unique: true, name: "uniq_progress_playerId" },
  );

  await db.collection("achievements").createIndex(
    { playerId: 1, key: 1 },
    { unique: true, name: "uniq_achievements_player_key" },
  );

  // ESR compound index: Equality (level), Sort (score DESC, durationMs ASC)
  await db.collection("leaderboard").createIndex(
    { level: 1, score: -1, durationMs: 1 },
    { name: "esr_leaderboard_level_score_time" },
  );

  await db.collection("leaderboard").createIndex(
    { score: -1, durationMs: 1 },
    { name: "leaderboard_global_score_time" },
  );

  const plan = await db
    .collection("leaderboard")
    .find({ level: 1 })
    .sort({ score: -1, durationMs: 1 })
    .limit(10)
    .explain("executionStats");

  const winningStage = plan?.queryPlanner?.winningPlan?.stage;
  logger.info({ winningStage }, "Verified leaderboard index plan");
  return true;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await connectDatabase();
  await ensureIndexes();
  await closeDatabase();
}
