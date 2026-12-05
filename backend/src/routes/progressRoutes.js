import { Router } from "express";
import { getProgress, saveProgress } from "../controllers/progressController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validation.js";
import { saveProgressSchema } from "../models/schemas.js";

const router = Router();

router.get("/", authenticate, getProgress);
router.post("/save", authenticate, validate(saveProgressSchema), saveProgress);

export default router;
