import { hudEvents } from "../ui/hudEvents.js";

const isLocalDev =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

const DEFAULT_API_BASE =
  window.__CHRONICLE_CONFIG__?.API_URL ||
  document.querySelector('meta[name="chronicle-api-url"]')?.content?.trim() ||
  (isLocalDev ? "http://localhost:4000" : window.location.origin);

const DEFAULT_SOCKET_URL =
  window.__CHRONICLE_CONFIG__?.SOCKET_URL ||
  document.querySelector('meta[name="chronicle-socket-url"]')?.content?.trim() ||
  DEFAULT_API_BASE;

// Dual-mode real-time service:
// - Uses Socket.IO WebSockets when connected to a persistent Node server.
// - Automatically switches to lightweight REST polling (/api/realm/pulse) when backend is on Vercel Serverless.

export class SocketService {
  constructor() {
    this.socket = null;
    this.connected = false;
    this.onlineReaders = 1;
    this.activeRoom = null;
    this.pollTimer = null;
    this.lastPulseScoreKey = null;
  }

  async connect(healthInfo = null) {
    let mode = healthInfo?.socketMode;
    if (!mode) {
      try {
        const res = await fetch(`${DEFAULT_API_BASE.replace(/\/$/, "")}/api/health`);
        if (res.ok) {
          const json = await res.json();
          mode = json.socketMode;
        }
      } catch {
        mode = null;
      }
    }

    if (!mode) {
      hudEvents.emit("realm:status", { connected: false, onlineReaders: 1, label: "Local Sanctuary Mode" });
      return;
    }

    if (mode === "rest-polling-fallback") {
      this.connected = true;
      hudEvents.emit("realm:status", {
        connected: true,
        onlineReaders: 1,
        label: "Cloud Sanctuary · Vercel Live",
      });
      this._startRestPulsePolling();
      return;
    }

    if (typeof window.io !== "function") {
      hudEvents.emit("realm:status", { connected: true, onlineReaders: 1, label: "Cloud Sanctuary · REST" });
      return;
    }

    try {
      this.socket = window.io(DEFAULT_SOCKET_URL, {
        transports: ["websocket", "polling"],
        reconnectionAttempts: 3,
        timeout: 4000,
      });

      this.socket.on("connect", () => {
        this.connected = true;
        hudEvents.emit("realm:status", {
          connected: true,
          onlineReaders: this.onlineReaders,
        });
      });

      this.socket.on("disconnect", () => {
        this.connected = false;
        hudEvents.emit("realm:status", {
          connected: false,
          onlineReaders: 1,
        });
      });

      this.socket.on("realm:presence", (data) => {
        this.onlineReaders = Math.max(1, Number(data?.onlineReaders) || 1);
        hudEvents.emit("realm:status", {
          connected: this.connected,
          onlineReaders: this.onlineReaders,
        });
      });

      this.socket.on("leaderboard:update", (entry) => {
        hudEvents.emit("realm:toast", {
          text: `${entry.displayName} restored Chapter ${entry.level} (${entry.score} pts)`,
        });
      });
    } catch {
      this.connected = false;
    }
  }

  _startRestPulsePolling() {
    if (this.pollTimer) return;
    const base = DEFAULT_API_BASE.replace(/\/$/, "");
    const poll = async () => {
      try {
        const res = await fetch(`${base}/api/realm/pulse`);
        if (!res.ok) return;
        const json = await res.json();
        const latest = json?.data?.latestRun;
        if (latest) {
          const key = `${latest.playerId}:${latest.level}:${latest.score}`;
          if (this.lastPulseScoreKey && this.lastPulseScoreKey !== key) {
            hudEvents.emit("realm:toast", {
              text: `${latest.displayName} restored Chapter ${latest.level} (${latest.score} pts)`,
            });
          }
          this.lastPulseScoreKey = key;
        }
      } catch {
        // ignore transient polling failure
      }
    };
    poll();
    this.pollTimer = window.setInterval(poll, 25_000);
  }

  emitAction(payload) {
    if (this.connected && this.activeRoom && this.socket) {
      this.socket.emit("room:action", { ...payload, roomCode: this.activeRoom });
    }
  }
}
