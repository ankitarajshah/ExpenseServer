import express from "express";
import * as TagController from "../controllers/tagController";
import { authenticate } from "../middlewares/authenticate";

const router = express.Router();

router.use(authenticate);

router.post("/", TagController.createTag);
router.get("/", TagController.getTags);
router.get("/:id", TagController.getTagById);
router.put("/:id", TagController.updateTag);
router.delete("/:id", TagController.deleteTag);

export default router;
