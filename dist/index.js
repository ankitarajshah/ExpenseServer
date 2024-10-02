"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const sequelize_1 = __importDefault(require("./config/sequelize")); // Import the correctly configured sequelize instance
const app = (0, express_1.default)();
app.use(express_1.default.json());
// Health check route
app.get("/health", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        yield sequelize_1.default.authenticate();
        res.status(200).json({
            message: "Server is running properly and database is connected",
        });
    }
    catch (error) {
        if (error instanceof Error) {
            res.status(500).json({
                message: "Unable to connect to the database",
                error: error.message,
            });
        }
        else {
            res.status(500).json({
                message: "Unknown error occurred",
                error: "An unknown error occurred",
            });
        }
    }
}));
// Sync the models with the database
const syncDatabase = () => __awaiter(void 0, void 0, void 0, function* () {
    try {
        yield sequelize_1.default.sync({ alter: true }); // Use `alter: true` cautiously in development
        console.log("Models are in sync with the database.");
    }
    catch (error) {
        console.error("Error syncing models:", error);
    }
});
// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        message: "Something went wrong!",
        error: err.message,
    });
});
const PORT = process.env.PORT || 3000;
// Start the server and sync the database
const startServer = () => __awaiter(void 0, void 0, void 0, function* () {
    yield syncDatabase(); // Wait for the database to sync before starting the server
    app.listen(PORT, () => {
        console.log(`Server listening on port ${PORT}`);
    });
});
startServer();
