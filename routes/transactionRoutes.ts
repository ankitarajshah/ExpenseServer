import { Router } from "express";
import * as TransactionController from "../controllers/transactionController";
import { authenticate } from "../middlewares/authenticate";

const router = Router();

router.use(authenticate);

router.get("/", TransactionController.getTransactions);
router.post("/", TransactionController.createTransaction);
router.get("/:id", TransactionController.getTransactionById);
router.put("/:id", TransactionController.updateTransaction);
router.delete("/:id", TransactionController.deleteTransaction);
router.post("/bulk", TransactionController.bulkInsertTransactions);


export default router;
