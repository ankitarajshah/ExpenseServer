
import express from "express";
import TagController from "../controllers/tagController";

const router = express.Router();


router.post("/", TagController.createTag);         
router.get("/", TagController.getTags);             
router.get("/:id", TagController.getTagById);       
router.put("/:id", TagController.updateTag);         
router.delete("/:id", TagController.deleteTag);      

export default router;
