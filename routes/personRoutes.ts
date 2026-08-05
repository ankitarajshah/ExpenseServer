import { Router } from "express";
import * as PersonController from "../controllers/personController";
import { authenticate } from "../middlewares/authenticate";

const router = Router();

router.use(authenticate);

router.get("/", PersonController.getAllPerson);
router.post("/", PersonController.createPerson);
router.delete("/:id", PersonController.deletePerson);

export default router;
