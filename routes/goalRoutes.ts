import { Router } from "express";
import * as GoalController from "../controllers/goalController";
import { authenticate } from "../middlewares/authenticate";
import { validateRequest } from "../utils/validateRequest";
import {
  createGoalSchema,
  updateGoalSchema,
  createContributionSchema,
} from "../validators/goalValidators";

const router = Router();

router.use(authenticate);

router.get("/", GoalController.listGoals);
router.post("/", validateRequest(createGoalSchema), GoalController.createGoal);
router.get("/:id", GoalController.getGoal);
router.patch("/:id", validateRequest(updateGoalSchema), GoalController.updateGoal);
router.delete("/:id", GoalController.deleteGoal);

router.post(
  "/:goalId/contributions",
  validateRequest(createContributionSchema),
  GoalController.addContribution
);
router.delete("/:goalId/contributions/:id", GoalController.deleteContribution);

export default router;
