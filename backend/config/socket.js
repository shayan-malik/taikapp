import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { User } from "../model.js";
import { addOnline, removeOnline, getOnlineIds } from "./presence.js";

// Reads the "token" value from the raw Cookie header
const getTokenFromCookie = (cookieHeader = "") => {
  const part = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith("token="));
  return part ? decodeURIComponent(part.slice("token=".length)) : null;
};

export const initSocket = (httpServer, app) => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL,
      credentials: true,
    },
  });

  // Authentication: only logged-in users can connect
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        getTokenFromCookie(socket.handshake.headers.cookie);
      if (!token) return next(new Error("Authentication required"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await User.findById(decoded.id).select("_id firstName lastName");
      if (!user) return next(new Error("User not found"));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = String(socket.user._id);

    socket.join(userId);
    const cameOnline = addOnline(userId);
socket.emit("online-users", getOnlineIds());
if (cameOnline) socket.broadcast.emit("user-online", String(userId));

console.log(`Socket connected: ${socket.user.firstName} (${userId})`);

// Typing indicator: forward to the other user's room
socket.on("typing", ({ to } = {}) => {
  if (typeof to !== "string" || to.length > 50) return;
  socket.to(to).emit("typing", String(userId));
});

socket.on("stop-typing", ({ to } = {}) => {
  if (typeof to !== "string" || to.length > 50) return;
  socket.to(to).emit("stop-typing", String(userId));
});

    socket.on("disconnect", () => {
  if (removeOnline(userId)) socket.broadcast.emit("user-offline", String(userId));
      console.log(`Socket disconnected: ${socket.user.firstName} (${userId})`);
    });
  });

  app.set("io", io);

  return io;
};