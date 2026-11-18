import { Router } from "express";
import { categoryController } from "./category.controller";
import { requireBusiness } from "../../middleware/auth.middleware";

const router = Router();

router.use(requireBusiness);

router.get("/", (req, res, next) => categoryController.list(req, res, next));
router.post("/", (req, res, next) => categoryController.create(req, res, next));

export default router;
