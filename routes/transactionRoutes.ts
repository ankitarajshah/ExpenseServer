import { Router } from "express";
import { TransactionController } from "../controllers/transactionController";

const router = Router();

// Existing routes
router.get("/", TransactionController.getTransactions);
router.post("/", TransactionController.createTransaction);
router.get("/:id", TransactionController.getTransactionById);
// New routes for update and delete
router.put("/:id", TransactionController.updateTransaction); // Update transaction
router.delete("/:id", TransactionController.deleteTransaction); // Delete transaction
router.post("/bulk", TransactionController.bulkInsertTransactions);

export default router;
