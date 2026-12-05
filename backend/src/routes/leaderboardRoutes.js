import { Router } from "express";
import { getLeaderboard } from "../controllers/leaderboardController.js";
import { validate } from "../middleware/validation.js";
import { leaderboardQuerySchema } from "../models/schemas.js";

const router = Router();

router.get("/", validate(leaderboardQuerySchema), getLeaderboard);

export default router;
