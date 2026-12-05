import express from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import { env } from "./config/env.js";
import {
  connectDatabase,
  isDatabaseConnected,
  pingDatabase,
} from "./config/database.js";
import { apiLimiter } from "./middleware/rateLimiter.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { authenticate } from "./middleware/auth.js";
import { getAchievements } from "./controllers/progressController.js";
import playerRoutes from "./routes/playerRoutes.js";
import progressRoutes from "./routes/progressRoutes.js";
import leaderboardRoutes from "./routes/leaderboardRoutes.js";
import { fetchLeaderboard } from "./repositories/leaderboardRepository.js";
import { logger } from "./utils/logger.js";
import { NotFoundError } from "./utils/errors.js";

function isOriginAllowed(origin) {
  if (!origin) return true;
  if (env.allowedOrigins.includes(origin)) return true;
  // Allow Vercel preview/production subdomains if explicitly configured with *.vercel.app
  if (env.allowedOrigins.includes("https://*.vercel.app") && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
    return true;
  }
  return false;
}

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(new Error("CORS policy blocked request origin"));
      },
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  // Ensure cached MongoClient is connected on serverless cold/warm invocations
  app.use(async (_req, _res, next) => {
    await connectDatabase();
    next();
  });

  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      logger.info({
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - start,
      });
    });
    next();
  });

  app.get("/", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "G1665: Chronicle Commutator API",
      runtime: process.env.VERCEL ? "vercel-serverless" : "node-server",
    });
  });

  app.get("/api/health", async (_req, res) => {
    const dbOk = await pingDatabase();
    res.status(200).json({
      status: "ok",
      game: "G1665: Chronicle Commutator",
      runtime: process.env.VERCEL ? "vercel-serverless" : "node-server",
      socketMode: process.env.VERCEL ? "rest-polling-fallback" : "socket.io",
      database: isDatabaseConnected() ? (dbOk ? "connected" : "degraded") : "in-memory-fallback",
      uptimeSec: Math.round(process.uptime()),
    });
  });

  // Lightweight live-realm endpoint used on Vercel serverless where persistent Socket.IO is unavailable
  app.get("/api/realm/pulse", async (_req, res, next) => {
    try {
      const latest = await fetchLeaderboard({ limit: 1 });
      res.status(200).json({
        status: "ok",
        data: {
          mode: process.env.VERCEL ? "vercel-rest" : "socket.io",
          latestRun: latest[0] || null,
          timestamp: Date.now(),
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.use("/api", apiLimiter);
  app.use("/api/players", playerRoutes);
  app.use("/api/progress", progressRoutes);
  app.get("/api/achievements", authenticate, getAchievements);
  app.use("/api/leaderboard", leaderboardRoutes);

  app.use((req, _res, next) => {
    next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
  });

  app.use(errorHandler);
  return app;
}
