// Deterministic 2D spring & kinematic helpers used by entities, sliders, and particles.

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

export function easeOutCubic(t) {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function stepSpring(state, target, stiffness = 240, damping = 22, dt = 1 / 60) {
  const safeDt = Math.min(dt, 0.05);
  const force = (target - state.value) * stiffness;
  state.velocity += (force - state.velocity * damping) * safeDt;
  state.value += state.velocity * safeDt;
  return state.value;
}

export function shortestAngleDelta(fromRad, toRad) {
  let diff = (toRad - fromRad) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}
