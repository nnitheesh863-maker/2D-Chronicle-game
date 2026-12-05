import { fetchLeaderboard } from "../repositories/leaderboardRepository.js";

export async function getLeaderboardEntries({ level, limit }) {
  return fetchLeaderboard({ level, limit });
}
