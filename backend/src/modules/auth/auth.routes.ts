import { Router } from "express";
import { authController } from "./auth.controller";

const router = Router();

router.get("/me", (req, res, next) => authController.getMe(req, res, next));
router.post("/businesses", (req, res, next) => authController.createBusiness(req, res, next));

export default router;
