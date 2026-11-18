import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { enquiryService } from "./enquiry.service";
import { sendSuccess } from "../../utils/response";

const CreateEnquirySchema = z.object({
  customer_id: z.string().optional(),
  customer_name: z.string().optional(),
  customer_contact: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  notes: z.string().optional(),
  initial_message: z.string().optional(),
});

const UpdateStatusSchema = z.object({
  status: z.enum(["new", "in_progress", "responded", "converted", "closed"]),
});

const AddMessageSchema = z.object({
  message: z.string().min(1, "Message text cannot be empty"),
  sender_type: z.enum(["customer", "business", "ai"]),
  is_ai_generated: z.boolean().optional(),
});

export class EnquiryController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.query.status as string;
      const enquiries = await enquiryService.list(req.businessId!, status);
      sendSuccess(res, enquiries);
    } catch (err) {
      next(err);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const enquiry = await enquiryService.getById(id, req.businessId!);
      sendSuccess(res, enquiry);
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = CreateEnquirySchema.parse(req.body);
      const enquiry = await enquiryService.create(validated, req.businessId!);
      sendSuccess(res, enquiry, "Enquiry created successfully", 201);
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const validated = UpdateStatusSchema.parse(req.body);
      const enquiry = await enquiryService.updateStatus(
        id,
        validated.status,
        req.businessId!
      );
      sendSuccess(res, enquiry, "Status updated successfully");
    } catch (err) {
      next(err);
    }
  }

  async addMessage(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const validated = AddMessageSchema.parse(req.body);
      const message = await enquiryService.addMessage(
        id,
        {
          ...validated,
          sender_id: req.user?.id,
        },
        req.businessId!
      );
      sendSuccess(res, message, "Message added successfully", 201);
    } catch (err) {
      next(err);
    }
  }
}

export const enquiryController = new EnquiryController();
