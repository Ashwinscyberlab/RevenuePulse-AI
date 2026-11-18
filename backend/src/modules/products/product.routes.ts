import { Router } from "express";
import { productController } from "./product.controller";
import { requireBusiness } from "../../middleware/auth.middleware";

const router = Router();

router.use(requireBusiness);

router.get("/", (req, res, next) => productController.list(req, res, next));
router.get("/:id", (req, res, next) => productController.getById(req, res, next));
router.post("/", (req, res, next) => productController.create(req, res, next));
router.put("/:id", (req, res, next) => productController.update(req, res, next));
router.post("/:id/stock", (req, res, next) => productController.adjustStock(req, res, next));
router.get("/:id/transactions", (req, res, next) => productController.getTransactions(req, res, next));

export default router;
