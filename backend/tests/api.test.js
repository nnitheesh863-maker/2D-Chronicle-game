import test from "node:test";
import assert from "node:assert/strict";
import { computeAuthoritativeResult } from "../src/services/gameService.js";

test("Authoritative scoring awards 3 stars for fast, clean Level 1 run", () => {
  const res = computeAuthoritativeResult({
    level: 1,
    completed: true,
    durationMs: 28_000,
    actionsUsed: 4,
    inkDamage: 5,
  });
  assert.equal(res.difficulty, "easy");
  assert.equal(res.stars, 3);
  assert.ok(res.score >= 1500);
});

test("Authoritative scoring drops stars when ink damage and duration are high", () => {
  const res = computeAuthoritativeResult({
    level: 4,
    completed: true,
    durationMs: 280_000,
    actionsUsed: 48,
    inkDamage: 75,
  });
  assert.equal(res.difficulty, "hard");
  assert.equal(res.stars, 1);
  assert.ok(res.score >= 300);
});

test("Incomplete run yields 0 stars", () => {
  const res = computeAuthoritativeResult({
    level: 3,
    completed: false,
    durationMs: 60_000,
    actionsUsed: 10,
    inkDamage: 100,
  });
  assert.equal(res.stars, 0);
});
