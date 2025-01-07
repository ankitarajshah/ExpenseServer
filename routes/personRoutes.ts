import { Router } from "express";
import { PersonController } from "../controllers/personController";

const router = Router();


router.get("/", PersonController.getAllPerson);
router.post("/", PersonController.createPerson);
router.delete("/:id", PersonController.deletePerson);

export default router;
