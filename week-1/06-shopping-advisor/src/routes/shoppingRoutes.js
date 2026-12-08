import { Router } from "express";
import { validateChatBody } from "../validation/validatePrompt.js";
import { chat } from "../controllers/shoppingController.js";

const router = Router();

router.post("/chat", validateChatBody, chat);

export default router;
