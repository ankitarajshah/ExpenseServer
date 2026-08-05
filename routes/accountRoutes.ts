import { Router } from "express";
import * as AccountController from "../controllers/accountController";

const router = Router();

router.get("/", AccountController.getAllAccount);
router.post("/", AccountController.createAccount);
router.delete("/:id", AccountController.deleteAccount);
router.get("/:id", AccountController.getAccountById);

export default router;
