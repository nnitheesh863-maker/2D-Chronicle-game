import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { UnauthorizedError } from "../utils/errors.js";

export function signPlayerToken(payload) {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "7d" });
}

export function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length).trim()
      : null;

    if (!token) {
      return next(new UnauthorizedError("Authentication token required"));
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    req.user = {
      playerId: String(decoded.playerId),
      username: String(decoded.username),
      isGuest: Boolean(decoded.isGuest),
    };
    return next();
  } catch {
    return next(new UnauthorizedError("Invalid or expired authentication token"));
  }
}

export function optionalAuthenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : null;

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    req.user = {
      playerId: String(decoded.playerId),
      username: String(decoded.username),
      isGuest: Boolean(decoded.isGuest),
    };
  } catch {
    req.user = undefined;
  }
  return next();
}
