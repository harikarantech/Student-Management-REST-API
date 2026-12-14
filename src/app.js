import cors from "cors";
import express from "express";
import { getHealth } from "./controllers/health.controller.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import studentRoutes from "./routes/student.routes.js";

export function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.disable("x-powered-by");
  app.use(cors({ origin: allowedOrigins }));
  app.use(express.json({ limit: "10kb" }));

  app.get("/api/health", getHealth);
  app.use("/api/students", studentRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
