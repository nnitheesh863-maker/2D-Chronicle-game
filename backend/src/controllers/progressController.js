import { asyncHandler } from "../middleware/errorHandler.js";
import { getPlayerAchievements, getPlayerProgress } from "../repositories/progressRepository.js";
import { submitLevelRun } from "../services/gameService.js";

export const getProgress = asyncHandler(async (req, res) => {
  const progress = await getPlayerProgress(req.user.playerId);
  res.status(200).json({ status: "ok", data: { progress } });
});

export const saveProgress = asyncHandler(async (req, res) => {
  const io = req.app.get("io");
  const data = await submitLevelRun(req.user.playerId, req.body, io);
  res.status(200).json({ status: "ok", data });
});

export const getAchievements = asyncHandler(async (req, res) => {
  const achievements = await getPlayerAchievements(req.user.playerId);
  res.status(200).json({ status: "ok", data: { achievements } });
});
