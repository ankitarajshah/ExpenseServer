import express, { Express, Request, Response } from "express";
import sequelize from "./config/sequelize"; // Import the correctly configured sequelize instance

const app: Express = express();

app.use(express.json());

// Health check route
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

// Sync the models with the database
const syncDatabase = async () => {
  try {
    await sequelize.sync({ alter: true }); // Use `alter: true` cautiously in development
    console.log("Models are in sync with the database.");
  } catch (error) {
    console.error("Error syncing models:", error);
  }
};

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: Function) => {
  console.error(err.stack);
  res.status(500).json({
    message: "Something went wrong!",
    error: err.message,
  });
});

const PORT = process.env.PORT || 3000;

// Start the server and sync the database
const startServer = async () => {
  await syncDatabase(); // Wait for the database to sync before starting the server
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
};

startServer();
