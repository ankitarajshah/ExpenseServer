import { Router } from "express";
import * as TransactionController from "../controllers/transactionController";

const router = Router();


router.get("/", TransactionController.getTransactions);
router.post("/", TransactionController.createTransaction);
router.get("/:id", TransactionController.getTransactionById);
router.put("/:id", TransactionController.updateTransaction);
router.delete("/:id", TransactionController.deleteTransaction);
router.post("/bulk", TransactionController.bulkInsertTransactions);


export default router;
