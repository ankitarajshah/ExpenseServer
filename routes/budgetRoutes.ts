import { Router } from "express";
import * as BudgetController from "../controllers/budgetController";
import { authenticate } from "../middlewares/authenticate";
import { validateRequest } from "../utils/validateRequest";
import { createBudgetSchema, updateBudgetSchema } from "../validators/budgetValidators";

const router = Router();

router.use(authenticate);

router.get("/", BudgetController.listBudgets);
router.post("/", validateRequest(createBudgetSchema), BudgetController.createBudget);
router.get("/:id", BudgetController.getBudget);
router.patch("/:id", validateRequest(updateBudgetSchema), BudgetController.updateBudget);
router.delete("/:id", BudgetController.deleteBudget);

export default router;
