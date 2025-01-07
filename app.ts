import express, { Express, Request, Response } from "express";
import sequelize from "./config/sequelize";
import cors from "cors"; 

import { initModels } from "./models/index";
import categoryRoutes from "./routes/categoryRoutes";
import personRoutes from "./routes/personRoutes";
import accountRoutes from "./routes/accountRoutes";
import transactionRoutes from "./routes/transactionRoutes";
import tagRoutes from "./routes/tagRoutes";

const app: Express = express();
console.log("models/index.ts loaded");

console.log("typeof initModels:", typeof initModels);
initModels(sequelize);
app.use(cors());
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


const syncDatabase = async () => {
  try {
    await sequelize.sync(); 
    console.log("Models are in sync with the database.");
  } catch (error) {
    console.error("Error syncing models:", error);
  }
};
app.use("/api/tags", tagRoutes);
app.use("/api/persons", personRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/transactions", transactionRoutes);


app.use((err: any, req: Request, res: Response, next: Function) => {
  console.error(err.stack);
  res.status(500).json({
    message: "Something went wrong!",
    error: err.message,
  });
});

const PORT = process.env.PORT || 5000; 


const startServer = async () => {
  await syncDatabase(); 
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
};

startServer().catch((err) => {
  console.error("Failed to start the server:", err);
});
