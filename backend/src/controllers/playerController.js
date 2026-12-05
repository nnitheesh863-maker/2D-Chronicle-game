import { asyncHandler } from "../middleware/errorHandler.js";
import {
  fetchPlayerProfile,
  issueGuestSession,
  loginPlayerAccount,
  registerPlayerAccount,
} from "../services/gameService.js";

export const createGuest = asyncHandler(async (req, res) => {
  const data = await issueGuestSession(req.body.displayName);
  res.status(201).json({ status: "ok", data });
});

export const register = asyncHandler(async (req, res) => {
  const data = await registerPlayerAccount(req.body);
  res.status(201).json({ status: "ok", data });
});

export const login = asyncHandler(async (req, res) => {
  const data = await loginPlayerAccount(req.body);
  res.status(200).json({ status: "ok", data });
});

export const getProfile = asyncHandler(async (req, res) => {
  const data = await fetchPlayerProfile(req.user.playerId);
  res.status(200).json({ status: "ok", data });
});
