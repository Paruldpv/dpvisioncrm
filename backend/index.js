import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import connectDB from "./config/db.js";
import seedDatabase from "./data/seedDatabase.js";
import contactRoutes from "./router/contact.routes.js";
import dealRoutes from "./router/deal.routes.js";
import invoiceRoutes from "./router/invoice.routes.js";
import profileRoutes from "./router/profile.routes.js";
import demoRoutes from "./router/demo.routes.js";
import authRoutes from "./router/auth.routes.js";
import userRoutes from "./router/user.routes.js";
import googleRoutes from "./router/google.routes.js";
import taskRoutes from "./router/task.routes.js";
import leaveRoutes from "./router/leave.routes.js";
import itRequestRoutes from "./router/itrequest.routes.js";
import attendanceRoutes from "./router/attendance.routes.js";

dotenv.config();

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Prefer serving the built frontend from the repo's `front/dist` folder.
// Keep backwards-compatibility with older folder names if they exist.
const distCandidates = [
  process.env.CLIENT_DIST_PATH,
  path.resolve(__dirname, "../front/dist"),
  path.resolve(__dirname, "../client/dist"),
  path.resolve(__dirname, "../frontend/dist"),
].filter(Boolean);

const clientDistPath = distCandidates.find((p) => fs.existsSync(p));

const defaultAllowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];

const configuredOrigins = [
  process.env.CORS_ORIGIN || "",
  process.env.CLIENT_APP_URL || "",
  process.env.FRONTEND_URL || "",
]
  .join(",")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = [...new Set([...defaultAllowedOrigins, ...configuredOrigins])];

// ✅ Log on startup so you can verify in Render logs
console.log("✅ Allowed CORS origins:", allowedOrigins);

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server requests (no origin header)
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // ✅ Log blocked origins to help debug
      console.warn(`🚫 CORS blocked origin: ${origin}`);
      return callback(new Error(`CORS origin not allowed: ${origin}`));
    },
    credentials: true, // ✅ THIS WAS MISSING — required for JWT/cookies
  }),
);

app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/deals", dealRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/demos", demoRoutes);
app.use("/api/google", googleRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/it-requests", itRequestRoutes);
app.use("/api/attendance", attendanceRoutes);

if (clientDistPath) {
  app.use(express.static(clientDistPath));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
}

const PORT = Number(process.env.PORT) || 5000;

const start = async () => {
  await connectDB();
  await seedDatabase();
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || "development"}`);
  });
};

start();
