import { Router } from "express";
import { dashboardController } from "./dashboard.controller";
import { requireBusiness } from "../../middleware/auth.middleware";

const router = Router();

router.use(requireBusiness);

router.get("/summary", (req, res, next) => dashboardController.getSummary(req, res, next));

export default router;
