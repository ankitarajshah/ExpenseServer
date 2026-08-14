import express, { Express, Request, Response } from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import sequelize from "./config/sequelize";

import { initModels } from "./models/index";
import categoryRoutes from "./routes/categoryRoutes";
import personRoutes from "./routes/personRoutes";
import accountRoutes from "./routes/accountRoutes";
import transactionRoutes from "./routes/transactionRoutes";
import tagRoutes from "./routes/tagRoutes";
import authRoutes from "./routes/authRoutes";
import adminRoutes from "./routes/adminRoutes";
import budgetRoutes from "./routes/budgetRoutes";
import goalRoutes from "./routes/goalRoutes";
import plaidRoutes from "./routes/plaidRoutes";

import { requestLogger } from "./middlewares/requestLogger";
import { apiLimiter } from "./middlewares/rateLimiter";
import { maintenanceMode } from "./middlewares/maintenanceMode";
import { notFoundHandler } from "./middlewares/notFoundHandler";
import { errorHandler } from "./middlewares/errorHandler";
import { logger } from "./utils/logger";

const app: Express = express();
initModels(sequelize);

if (process.env.NODE_ENV === "production") {
  // Deployed behind a reverse proxy (nginx/load balancer). Without this,
  // express-rate-limit and req.ip both key off the proxy's own IP instead
  // of the real client's X-Forwarded-For — collapsing the auth rate limiter
  // into a single site-wide counter (a self-inflicted DoS) and corrupting
  // the ipAddress recorded against each session.
  app.set("trust proxy", 1);
}

app.use(helmet());
// A wildcard origin (the previous `cors()` default) cannot be combined with
// credentials — browsers silently refuse to send/accept cookies to a
// wildcard-CORS response, which would break the refresh-token cookie flow.
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use(requestLogger);
app.use("/api", apiLimiter);

app.get("/health", async (req: Request, res: Response) => {
  try {
    await sequelize.authenticate();
    res.status(200).json({
      message: "Server is running properly and database is connected",
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      res.status(500).json({
        message: "Unable to connect to the database",
        error: error.message,
      });
    } else {
      res.status(500).json({
        message: "Unknown error occurred",
        error: "An unknown error occurred",
      });
    }
  }
});

const syncDatabase = async () => {
  if (process.env.NODE_ENV === "development" && process.env.SYNC_DB === "true") {
    try {
      await sequelize.sync();
      logger.info("Models are in sync with the database.");
    } catch (error) {
      logger.error("Error syncing models", { error });
    }
  }
};

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
// maintenanceMode is applied only to these 5 legacy resource routers, not
// to /api/auth or /api/admin above — so an admin can always still log in
// and flip it back off.
app.use("/api/tags", maintenanceMode, tagRoutes);
app.use("/api/persons", maintenanceMode, personRoutes);
app.use("/api/accounts", maintenanceMode, accountRoutes);
app.use("/api/categories", maintenanceMode, categoryRoutes);
app.use("/api/transactions", maintenanceMode, transactionRoutes);
app.use("/api/budgets", maintenanceMode, budgetRoutes);
app.use("/api/goals", maintenanceMode, goalRoutes);
app.use("/api/plaid", maintenanceMode, plaidRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await syncDatabase();
  app.listen(PORT, () => {
    logger.info(`Server listening on port ${PORT}`);
  });
};

// Only auto-start when this file is run directly (`nodemon app.ts`, `node
// dist/app.js`) — not when it's `require`'d/imported as a module, which is
// exactly what supertest does in tests (it wants the bare Express app to
// attach its own ephemeral listener to, not a real server already bound to
// the configured PORT).
if (require.main === module) {
  startServer().catch((err) => {
    logger.error("Failed to start the server", { error: err });
  });
}

export default app;
