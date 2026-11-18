import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { aiService } from "./ai.service";
import { sendSuccess } from "../../utils/response";

const AIChatSchema = z.object({
  question: z.string().min(1, "Question cannot be empty"),
  conversation_id: z.string().optional(),
});

const GenerateReplySchema = z.object({
  enquiry_id: z.string().optional(),
  customer_query: z.string().min(1, "Customer query is required"),
});

export class AIController {
  async chat(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = AIChatSchema.parse(req.body);
      const result = await aiService.chat(validated, req.businessId!);
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  }

  async generateReply(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = GenerateReplySchema.parse(req.body);
      const result = await aiService.generateCustomerReply(validated, req.businessId!);
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  }

  async getInsights(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await aiService.getInventoryInsights(req.businessId!);
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  }
}

export const aiController = new AIController();
