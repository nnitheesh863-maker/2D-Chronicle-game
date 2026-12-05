// HTTP REST service talking to the Express + MongoDB backend with offline graceful fallback.

const isLocalDev =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

const DEFAULT_API_BASE =
  window.__CHRONICLE_CONFIG__?.API_URL ||
  document.querySelector('meta[name="chronicle-api-url"]')?.content?.trim() ||
  (isLocalDev ? "http://localhost:4000" : window.location.origin);

export class ApiService {
  constructor() {
    this.baseUrl = DEFAULT_API_BASE.replace(/\/$/, "");
    this.token = localStorage.getItem("chronicle_token") || null;
  }

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem("chronicle_token", token);
    } else {
      localStorage.removeItem("chronicle_token");
    }
  }

  async _request(path, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      ...(options.headers || {}),
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        headers,
        signal: controller.signal,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.message || `HTTP ${res.status}`);
      }
      return json;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async checkHealth() {
    try {
      const res = await this._request("/api/health");
      return { online: true, ...res };
    } catch {
      return { online: false, database: "offline" };
    }
  }

  async ensureGuestSession(displayName = "Chronicle Apprentice") {
    if (this.token) {
      try {
        const profile = await this._request("/api/players/profile");
        return profile.data;
      } catch {
        this.setToken(null);
      }
    }
    const res = await this._request("/api/players/guest", {
      method: "POST",
      body: JSON.stringify({ displayName }),
    });
    this.setToken(res.data.token);
    return res.data;
  }

  async register(payload) {
    const res = await this._request("/api/players/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    this.setToken(res.data.token);
    return res.data;
  }

  async login(payload) {
    const res = await this._request("/api/players/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    this.setToken(res.data.token);
    return res.data;
  }

  async saveRun(runPayload) {
    const res = await this._request("/api/progress/save", {
      method: "POST",
      body: JSON.stringify(runPayload),
    });
    return res.data;
  }

  async getLeaderboard(level = null) {
    const qs = level ? `?level=${encodeURIComponent(level)}&limit=15` : "?limit=15";
    const res = await this._request(`/api/leaderboard${qs}`);
    return res.data.entries || [];
  }
}
