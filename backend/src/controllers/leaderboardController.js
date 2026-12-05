import { asyncHandler } from "../middleware/errorHandler.js";
import { getLeaderboardEntries } from "../services/leaderboardService.js";

export const getLeaderboard = asyncHandler(async (req, res) => {
  const entries = await getLeaderboardEntries({
    level: req.query.level,
    limit: req.query.limit,
  });
  res.status(200).json({ status: "ok", data: { entries } });
});
