import { Router } from "express";
import { authController } from "./auth.controller";
import { requireBusiness, requireBusinessRole } from "../../middleware/auth.middleware";

const router = Router();

router.get("/me", (req, res, next) => authController.getMe(req, res, next));
router.post("/businesses", (req, res, next) => authController.createBusiness(req, res, next));
router.patch("/business", requireBusiness, requireBusinessRole(["owner", "admin"]), (req, res, next) =>
  authController.updateBusiness(req, res, next)
);

export default router;
