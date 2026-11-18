import { Router } from "express";
import { customerController } from "./customer.controller";
import { requireBusiness } from "../../middleware/auth.middleware";

const router = Router();

router.use(requireBusiness);

router.get("/", (req, res, next) => customerController.list(req, res, next));
router.get("/:id", (req, res, next) => customerController.getById(req, res, next));
router.post("/", (req, res, next) => customerController.create(req, res, next));
router.put("/:id", (req, res, next) => customerController.update(req, res, next));
router.delete("/:id", (req, res, next) => customerController.delete(req, res, next));

export default router;
