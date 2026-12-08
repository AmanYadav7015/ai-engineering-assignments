import { Router } from "express";
import { chatWithExpenseAssistant } from "../controllers/expenseController.js";

const router = Router();

router.post("/chat", chatWithExpenseAssistant);

export default router;
