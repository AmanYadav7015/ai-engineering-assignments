import { Router } from "express";
import { createSupportReply } from "../controllers/supportController.js";

const router = Router();

router.post("/reply", createSupportReply);

export default router;
