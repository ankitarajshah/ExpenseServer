import { Router } from "express";
import * as AccountController from "../controllers/accountController";
import { authenticate } from "../middlewares/authenticate";

const router = Router();

router.use(authenticate);

router.get("/", AccountController.getAllAccount);
router.post("/", AccountController.createAccount);
router.patch("/:id", AccountController.updateAccount);
router.delete("/:id", AccountController.deleteAccount);
router.get("/:id", AccountController.getAccountById);

export default router;
