import { z } from "zod";

export const OBJECT_ID_HEX_REGEX = /^[0-9a-fA-F]{24}$/;

export const guestPlayerSchema = z.object({
  body: z.object({
    displayName: z.string().trim().min(2).max(24).optional(),
  }),
});

export const registerPlayerSchema = z.object({
  body: z.object({
    username: z
      .string()
      .trim()
      .min(3)
      .max(24)
      .regex(/^[a-zA-Z0-9_-]+$/, "Username may only contain letters, numbers, _ and -"),
    displayName: z.string().trim().min(2).max(28),
    password: z.string().min(8).max(72),
  }),
});

export const loginPlayerSchema = z.object({
  body: z.object({
    username: z.string().trim().min(3).max(24),
    password: z.string().min(8).max(72),
  }),
});

export const saveProgressSchema = z.object({
  body: z.object({
    level: z.coerce.number().int().min(1).max(5),
    completed: z.boolean(),
    durationMs: z.coerce.number().int().min(500).max(3_600_000),
    actionsUsed: z.coerce.number().int().min(1).max(10_000),
    inkDamage: z.coerce.number().min(0).max(100),
    gravityShifts: z.coerce.number().int().min(0).max(2_000).optional().default(0),
    difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  }),
});

export const leaderboardQuerySchema = z.object({
  query: z.object({
    level: z.coerce.number().int().min(1).max(5).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  }),
});

/** Coerce untrusted values to safe primitives so MongoDB filter objects never receive $-operators. */
export function asSafeString(value) {
  return typeof value === "string" ? value.trim() : String(value ?? "").trim();
}

export function asSafeInt(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}
