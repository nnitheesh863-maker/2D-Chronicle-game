import { Server } from "socket.io";
import { z } from "zod";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

const roomJoinSchema = z.object({
  roomCode: z.string().trim().min(3).max(24),
  displayName: z.string().trim().min(2).max(28),
  level: z.coerce.number().int().min(1).max(5),
});

const roomActionSchema = z.object({
  roomCode: z.string().trim().min(3).max(24),
  contactId: z.string().trim().min(1).max(40),
  orientation: z.coerce.number().int().min(0).max(3),
  level: z.coerce.number().int().min(1).max(5),
});

export function configureSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  const broadcastPresence = () => {
    io.emit("realm:presence", {
      onlineReaders: io.engine.clientsCount,
      timestamp: Date.now(),
    });
  };

  io.on("connection", (socket) => {
    logger.debug({ socketId: socket.id }, "Socket connected");
    broadcastPresence();

    socket.on("room:join", (payload) => {
      const parsed = roomJoinSchema.safeParse(payload);
      if (!parsed.success) return;

      const roomKey = `chronicle:${parsed.data.roomCode.toUpperCase()}`;
      socket.join(roomKey);
      socket.to(roomKey).emit("room:peer_joined", {
        displayName: parsed.data.displayName,
        level: parsed.data.level,
      });
    });

    socket.on("room:action", (payload) => {
      const parsed = roomActionSchema.safeParse(payload);
      if (!parsed.success) return;

      const roomKey = `chronicle:${parsed.data.roomCode.toUpperCase()}`;
      socket.to(roomKey).emit("room:peer_action", {
        contactId: parsed.data.contactId,
        orientation: parsed.data.orientation,
        level: parsed.data.level,
      });
    });

    socket.on("room:leave", (roomCode) => {
      if (typeof roomCode !== "string" || !roomCode.trim()) return;
      socket.leave(`chronicle:${roomCode.trim().toUpperCase()}`);
    });

    socket.on("disconnect", () => {
      logger.debug({ socketId: socket.id }, "Socket disconnected");
      broadcastPresence();
    });
  });

  return io;
}
