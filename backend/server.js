import "dotenv/config";
import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import { initSocket } from "./config/socket.js";
import authRouter from "./apis/auth.api.js";
import userRouter from "./apis/user.api.js";
import chatRouter from "./apis/chat.api.js";
import errorHandler from "./middleware/error.middleware.js";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
app.set("trust proxy", 1);
// Security headers (CSP allows only our own files + Cloudinary media)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
        mediaSrc: ["'self'", "blob:", "https://res.cloudinary.com"],
        connectSrc: ["'self'", "ws:", "wss:"],
        fontSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  })
);

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Try again after 15 minutes." },
});

app.use("/api/v1", apiLimiter);
app.use("/api/v1/login", authLimiter);
app.use("/api/v1/register", authLimiter);
const httpServer = createServer(app);

// ---------- Socket.IO ----------
const io = initSocket(httpServer, app);

// ---------- Middlewares ----------
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ---------- Test Routes ----------
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy",
  });
});

// ---------- API Routes ----------
app.use("/api/v1", authRouter);
app.use("/api/v1", userRouter);
app.use("/api/v1", chatRouter);

// ---------- Serve React build (optional) ----------
if (process.env.SERVE_FRONTEND === "true") {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const dist = path.join(__dirname, "..", "frontend", "dist");

  app.use(express.static(dist));
  app.get(/^\/(?!api|socket\.io).*/, (req, res) => {
    res.sendFile(path.join(dist, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.send("Chat API is running 🚀");
  });
}

// ---------- 404 Handler ----------
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ---------- Error Handler (must be LAST) ----------
app.use(errorHandler);

// ---------- Start Server ----------
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  httpServer.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
};

startServer();

export { app, httpServer, io };