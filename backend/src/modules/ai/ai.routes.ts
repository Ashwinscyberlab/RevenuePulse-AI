import { Router } from "express";
import { aiController } from "./ai.controller";
import { requireBusiness } from "../../middleware/auth.middleware";
import { aiRateLimiter } from "../../middleware/rateLimiter";

const router = Router();

router.use(requireBusiness);
router.use(aiRateLimiter);

router.post("/chat", (req, res, next) => aiController.chat(req, res, next));
router.post("/generate-reply", (req, res, next) => aiController.generateReply(req, res, next));
router.get("/insights", (req, res, next) => aiController.getInsights(req, res, next));

export default router;
