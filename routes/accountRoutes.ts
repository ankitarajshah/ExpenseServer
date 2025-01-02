// routes/accountRoutes.ts
import { Router } from "express";
import { AccountController } from "../controllers/accountController";

const router = Router();

router.get("/", AccountController.getAllAccount);

router.post("/", AccountController.createAccount);

router.delete("/:id", AccountController.deleteAccount);
router.get("/:id", AccountController.getAccountById)
export default router;