import { Router } from "express";
import {
  createGuest,
  getProfile,
  login,
  register,
} from "../controllers/playerController.js";
import { authenticate } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import { validate } from "../middleware/validation.js";
import {
  guestPlayerSchema,
  loginPlayerSchema,
  registerPlayerSchema,
} from "../models/schemas.js";

const router = Router();

router.post("/guest", authLimiter, validate(guestPlayerSchema), createGuest);
router.post("/register", authLimiter, validate(registerPlayerSchema), register);
router.post("/login", authLimiter, validate(loginPlayerSchema), login);
router.get("/profile", authenticate, getProfile);

export default router;
