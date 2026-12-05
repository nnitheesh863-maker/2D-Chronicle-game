import http from "node:http";
import { env } from "./src/config/env.js";
import { closeDatabase, connectDatabase } from "./src/config/database.js";
import { configureSocket } from "./src/config/socket.js";
import { ensureIndexes } from "./src/scripts/initIndexes.js";
import { createApp } from "./src/app.js";
import { logger } from "./src/utils/logger.js";

const app = createApp();
const server = http.createServer(app);
const io = configureSocket(server);
app.set("io", io);

async function start() {
  await connectDatabase();
  await ensureIndexes();

  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, "Chronicle Commutator backend listening");
  });
}

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "Shutting down gracefully");

  io.close();
  server.close(async () => {
    await closeDatabase();
    process.exit(0);
  });

  setTimeout(async () => {
    await closeDatabase();
    process.exit(1);
  }, 8_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

if (!process.env.VERCEL) {
  start();
}

export default app;
