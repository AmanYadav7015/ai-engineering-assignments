import { Router } from "express";
import { analyzeCareerHandler } from "../controllers/careerController.js";

const router = Router();

router.post("/analyze", analyzeCareerHandler);

export default router;
