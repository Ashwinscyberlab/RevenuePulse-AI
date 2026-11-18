import { Router } from "express";
import { invoiceController } from "./invoice.controller";
import { requireBusiness } from "../../middleware/auth.middleware";

const router = Router();

router.use(requireBusiness);

router.get("/", (req, res, next) => invoiceController.list(req, res, next));
router.get("/:id", (req, res, next) => invoiceController.getById(req, res, next));
router.post("/", (req, res, next) => invoiceController.create(req, res, next));
router.post("/:id/payments", (req, res, next) => invoiceController.recordPayment(req, res, next));
router.get("/:id/pdf", (req, res, next) => invoiceController.downloadPdf(req, res, next));

export default router;
