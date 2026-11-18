import { Router } from "express";
import { orderController } from "./order.controller";
import { requireBusiness } from "../../middleware/auth.middleware";

const router = Router();

router.use(requireBusiness);

router.get("/", (req, res, next) => orderController.list(req, res, next));
router.get("/:id", (req, res, next) => orderController.getById(req, res, next));
router.post("/", (req, res, next) => orderController.create(req, res, next));
router.post("/:id/confirm", (req, res, next) => orderController.confirm(req, res, next));

export default router;
