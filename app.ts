import express, { Express, Request, Response } from "express";
import helmet from "helmet";
import cors from "cors";
import sequelize from "./config/sequelize";

import { initModels } from "./models/index";
import categoryRoutes from "./routes/categoryRoutes";
import personRoutes from "./routes/personRoutes";
import accountRoutes from "./routes/accountRoutes";
import transactionRoutes from "./routes/transactionRoutes";
import tagRoutes from "./routes/tagRoutes";

import { requestLogger } from "./middlewares/requestLogger";
import { apiLimiter } from "./middlewares/rateLimiter";
import { notFoundHandler } from "./middlewares/notFoundHandler";
import { errorHandler } from "./middlewares/errorHandler";
import { logger } from "./utils/logger";

const app: Express = express();
initModels(sequelize);

app.use(helmet());
app.use(cors());
app.use(express.json());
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

app.use("/api/tags", tagRoutes);
app.use("/api/persons", personRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/transactions", transactionRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await syncDatabase();
  app.listen(PORT, () => {
    logger.info(`Server listening on port ${PORT}`);
  });
};

startServer().catch((err) => {
  logger.error("Failed to start the server", { error: err });
});
