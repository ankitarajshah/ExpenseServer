// server/index.ts or server/app.ts
import express, { Express, Request, Response } from "express";

import sequelize from "./config/sequelize"; // Import the correctly configured sequelize instance

const app: Express = express();

app.use(express.json());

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
// Error handling middleware
app.use((err: any, req: Request, res: Response, next: Function) => {
  console.error(err.stack);
  res.status(500).json({
    message: "Something went wrong!",
    error: err.message,
  });
});
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
