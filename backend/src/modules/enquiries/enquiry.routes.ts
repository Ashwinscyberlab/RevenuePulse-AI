import { Router } from "express";
import { enquiryController } from "./enquiry.controller";
import { requireBusiness } from "../../middleware/auth.middleware";

const router = Router();

router.use(requireBusiness);

router.get("/", (req, res, next) => enquiryController.list(req, res, next));
router.get("/:id", (req, res, next) => enquiryController.getById(req, res, next));
router.post("/", (req, res, next) => enquiryController.create(req, res, next));
router.patch("/:id/status", (req, res, next) => enquiryController.updateStatus(req, res, next));
router.post("/:id/messages", (req, res, next) => enquiryController.addMessage(req, res, next));

export default router;
