// Persistent local + optional cloud progression manager so guest single-player always works offline.

const STORAGE_KEY = "chronicle_commutator_progress_v1";

const LEVEL_PARS = {
  1: { parTimeMs: 45_000, parActions: 6, baseScore: 1000 },
  2: { parTimeMs: 75_000, parActions: 10, baseScore: 1500 },
  3: { parTimeMs: 110_000, parActions: 14, baseScore: 2200 },
  4: { parTimeMs: 145_000, parActions: 18, baseScore: 3000 },
  5: { parTimeMs: 195_000, parActions: 24, baseScore: 4500 },
};

export function computeLocalResult({ level, durationMs, actionsUsed, inkDamage }) {
  const rule = LEVEL_PARS[level] || LEVEL_PARS[1];
  const timeFactor = Math.max(0, 1 - Math.max(0, durationMs - rule.parTimeMs) / (rule.parTimeMs * 2));
  const actionPenalty = Math.max(0, actionsUsed - rule.parActions) * 28;
  const inkPenalty = Math.round(inkDamage * 12);

  const score = Math.max(
    300,
    Math.round(rule.baseScore + timeFactor * 800 - actionPenalty - inkPenalty),
  );

  let stars = 1;
  if (inkDamage <= 45 && durationMs <= rule.parTimeMs * 1.65 && actionsUsed <= rule.parActions * 1.8) {
    stars = 2;
  }
  if (inkDamage <= 18 && durationMs <= rule.parTimeMs * 1.25 && actionsUsed <= rule.parActions * 1.35) {
    stars = 3;
  }
  return { score, stars };
}

export class ProgressService {
  constructor(apiService) {
    this.api = apiService;
    this.progress = this._loadLocal();
    this.player = { displayName: "Chronicle Apprentice", isGuest: true };
    this.cloudConnected = false;
  }

  _loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
    return {
      unlockedLevel: 1,
      totalScore: 0,
      levels: {},
      settings: {
        masterVolume: 0.8,
        musicVolume: 0.45,
        sfxVolume: 0.75,
        muted: false,
      },
    };
  }

  _saveLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
    } catch {
      // ignore quota errors
    }
  }

  async syncInitialSession() {
    const health = await this.api.checkHealth();
    if (!health.online) {
      this.cloudConnected = false;
      return { online: false, database: "offline", progress: this.progress };
    }

    try {
      const data = await this.api.ensureGuestSession(this.player.displayName);
      this.cloudConnected = true;
      if (data.player) this.player = data.player;
      if (data.progress) {
        this._mergeCloudProgress(data.progress);
      }
      return { online: true, database: health.database, progress: this.progress };
    } catch {
      this.cloudConnected = false;
      return { online: false, database: "offline", progress: this.progress };
    }
  }

  _mergeCloudProgress(cloud) {
    this.progress.unlockedLevel = Math.max(
      this.progress.unlockedLevel || 1,
      cloud.unlockedLevel || 1,
    );
    for (const [lvl, info] of Object.entries(cloud.levels || {})) {
      const local = this.progress.levels[lvl];
      this.progress.levels[lvl] = {
        level: Number(lvl),
        completed: Boolean(local?.completed || info.completed),
        bestScore: Math.max(local?.bestScore || 0, info.bestScore || 0),
        bestStars: Math.max(local?.bestStars || 0, info.bestStars || 0),
        bestTimeMs:
          local?.bestTimeMs != null && info.bestTimeMs != null
            ? Math.min(local.bestTimeMs, info.bestTimeMs)
            : local?.bestTimeMs ?? info.bestTimeMs,
      };
    }
    this.progress.totalScore = Object.values(this.progress.levels).reduce(
      (sum, item) => sum + (item.bestScore || 0),
      0,
    );
    this._saveLocal();
  }

  async recordLevelCompletion(payload) {
    const localEval = computeLocalResult(payload);
    const lvlKey = String(payload.level);
    const prev = this.progress.levels[lvlKey];

    this.progress.levels[lvlKey] = {
      level: payload.level,
      completed: true,
      bestScore: Math.max(prev?.bestScore || 0, localEval.score),
      bestStars: Math.max(prev?.bestStars || 0, localEval.stars),
      bestTimeMs:
        prev?.bestTimeMs != null
          ? Math.min(prev.bestTimeMs, payload.durationMs)
          : payload.durationMs,
    };
    this.progress.unlockedLevel = Math.min(
      5,
      Math.max(this.progress.unlockedLevel || 1, payload.level + 1),
    );
    this.progress.totalScore = Object.values(this.progress.levels).reduce(
      (sum, item) => sum + (item.bestScore || 0),
      0,
    );
    this._saveLocal();

    let cloudResponse = null;
    if (this.cloudConnected) {
      try {
        cloudResponse = await this.api.saveRun({
          ...payload,
          completed: true,
        });
        if (cloudResponse?.progress) {
          this._mergeCloudProgress(cloudResponse.progress);
        }
      } catch {
        // Offline / transient network error never blocks single-player progression
      }
    }

    return {
      score: cloudResponse?.result?.score ?? localEval.score,
      stars: cloudResponse?.result?.stars ?? localEval.stars,
      newAchievements: cloudResponse?.newAchievements ?? [],
      progress: this.progress,
    };
  }

  updateSettings(partial) {
    this.progress.settings = {
      ...this.progress.settings,
      ...partial,
    };
    this._saveLocal();
  }
}
