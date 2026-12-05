import {
  createGuestPlayer,
  createRegisteredPlayer,
  findPlayerById,
  findPlayerByUsername,
  sanitizePlayer,
  verifyPassword,
} from "../repositories/playerRepository.js";
import {
  getPlayerAchievements,
  getPlayerProgress,
  grantAchievements,
  upsertLevelProgress,
} from "../repositories/progressRepository.js";
import { recordLeaderboardRun } from "../repositories/leaderboardRepository.js";
import { signPlayerToken } from "../middleware/auth.js";
import { ForbiddenError, NotFoundError, UnauthorizedError } from "../utils/errors.js";

const LEVEL_RULES = {
  1: { difficulty: "easy", parTimeMs: 45_000, parActions: 6, baseScore: 1000 },
  2: { difficulty: "easy", parTimeMs: 75_000, parActions: 12, baseScore: 1500 },
  3: { difficulty: "medium", parTimeMs: 110_000, parActions: 18, baseScore: 2200 },
  4: { difficulty: "hard", parTimeMs: 150_000, parActions: 24, baseScore: 3000 },
  5: { difficulty: "hard", parTimeMs: 210_000, parActions: 32, baseScore: 4500 },
};

export function computeAuthoritativeResult({ level, completed, durationMs, actionsUsed, inkDamage }) {
  const rule = LEVEL_RULES[level];
  if (!completed) {
    return {
      difficulty: rule.difficulty,
      score: Math.max(50, Math.round(actionsUsed * 25)),
      stars: 0,
    };
  }

  const timeFactor = Math.max(0, 1 - Math.max(0, durationMs - rule.parTimeMs) / (rule.parTimeMs * 2));
  const actionPenalty = Math.max(0, actionsUsed - rule.parActions) * 28;
  const inkPenalty = Math.round(inkDamage * 12);

  const score = Math.max(
    300,
    Math.round(rule.baseScore + timeFactor * 800 - actionPenalty - inkPenalty),
  );

  let stars = 1;
  if (inkDamage <= 45 && durationMs <= rule.parTimeMs * 1.65 && actionsUsed <= rule.parActions * 1.8) {
    stars = 2;
  }
  if (inkDamage <= 18 && durationMs <= rule.parTimeMs * 1.25 && actionsUsed <= rule.parActions * 1.35) {
    stars = 3;
  }

  return {
    difficulty: rule.difficulty,
    score,
    stars,
  };
}

function evaluateBadges({ level, completed, stars, inkDamage, gravityShifts, updatedProgress }) {
  const earned = [];
  if (completed && level === 1) {
    earned.push({
      key: "first_spark",
      title: "First Spark",
      description: "Restored current to the Ancient Workshop.",
    });
  }
  if (completed && stars === 3) {
    earned.push({
      key: `master_l${level}`,
      title: `Illuminator III (Ch. ${level})`,
      description: `Earned 3 stars in Chapter ${level}.`,
    });
  }
  if (completed && inkDamage === 0) {
    earned.push({
      key: "stainless_parchment",
      title: "Stainless Parchment",
      description: "Completed a chapter with zero ink corruption.",
    });
  }
  if (gravityShifts >= 3) {
    earned.push({
      key: "gravity_acrobat",
      title: "Gravity Acrobat",
      description: "Navigated three or more clockwise gravity shifts in one trial.",
    });
  }
  if (completed && level === 5) {
    earned.push({
      key: "chronicle_restored",
      title: "Chronicle Restored",
      description: "Activated the Sovereign Commutator in Chapter 5.",
    });
  }
  const allCompleted = [1, 2, 3, 4, 5].every((lvl) => updatedProgress?.levels?.[lvl]?.completed);
  if (allCompleted) {
    earned.push({
      key: "grand_illuminator",
      title: "Grand Illuminator",
      description: "Completed every chapter of the Chronicle Commutator.",
    });
  }
  return earned;
}

export async function issueGuestSession(displayName) {
  const player = await createGuestPlayer(displayName);
  const token = signPlayerToken({
    playerId: player.id,
    username: player.username,
    isGuest: true,
  });
  const progress = await getPlayerProgress(player.id);
  return { player, token, progress };
}

export async function registerPlayerAccount(payload) {
  const player = await createRegisteredPlayer(payload);
  const token = signPlayerToken({
    playerId: player.id,
    username: player.username,
    isGuest: false,
  });
  const progress = await getPlayerProgress(player.id);
  return { player, token, progress };
}

export async function loginPlayerAccount({ username, password }) {
  const doc = await findPlayerByUsername(username);
  if (!doc || doc.isGuest || !doc.passwordHash) {
    throw new UnauthorizedError("Invalid username or password");
  }
  const ok = verifyPassword(password, doc.passwordHash);
  if (!ok) {
    throw new UnauthorizedError("Invalid username or password");
  }
  const player = sanitizePlayer(doc);
  const token = signPlayerToken({
    playerId: player.id,
    username: player.username,
    isGuest: false,
  });
  const progress = await getPlayerProgress(player.id);
  return { player, token, progress };
}

export async function fetchPlayerProfile(playerId) {
  const doc = await findPlayerById(playerId);
  if (!doc) {
    throw new NotFoundError("Player profile not found");
  }
  const [progress, achievements] = await Promise.all([
    getPlayerProgress(playerId),
    getPlayerAchievements(playerId),
  ]);
  return {
    player: sanitizePlayer(doc),
    progress,
    achievements,
  };
}

export async function submitLevelRun(playerId, input, io) {
  const doc = await findPlayerById(playerId);
  if (!doc) {
    throw new NotFoundError("Player profile not found");
  }

  const currentProgress = await getPlayerProgress(playerId);
  if (input.level > (currentProgress?.unlockedLevel ?? 1)) {
    throw new ForbiddenError(`Chapter ${input.level} is still locked`);
  }

  const authoritative = computeAuthoritativeResult(input);
  const nextUnlocked = input.completed ? Math.min(5, Math.max(currentProgress.unlockedLevel, input.level + 1)) : currentProgress.unlockedLevel;

  const updatedProgress = await upsertLevelProgress(
    playerId,
    {
      level: input.level,
      completed: input.completed,
      score: authoritative.score,
      stars: authoritative.stars,
      durationMs: input.durationMs,
      actionsUsed: input.actionsUsed,
    },
    nextUnlocked,
  );

  let leaderboardEntry = null;
  if (input.completed) {
    leaderboardEntry = await recordLeaderboardRun({
      playerId,
      displayName: doc.displayName,
      level: input.level,
      difficulty: authoritative.difficulty,
      score: authoritative.score,
      stars: authoritative.stars,
      durationMs: input.durationMs,
      actionsUsed: input.actionsUsed,
      inkDamage: input.inkDamage,
    });
  }

  const candidateBadges = evaluateBadges({
    level: input.level,
    completed: input.completed,
    stars: authoritative.stars,
    inkDamage: input.inkDamage,
    gravityShifts: input.gravityShifts || 0,
    updatedProgress,
  });
  const newAchievements = await grantAchievements(playerId, candidateBadges);

  if (io && input.completed && leaderboardEntry) {
    io.emit("leaderboard:update", {
      displayName: doc.displayName,
      level: input.level,
      score: authoritative.score,
      stars: authoritative.stars,
      difficulty: authoritative.difficulty,
    });
  }

  return {
    result: authoritative,
    progress: updatedProgress,
    newAchievements,
    leaderboardEntry,
  };
}
