import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { authService } from "./auth.service";
import { sendSuccess } from "../../utils/response";

const CreateBusinessSchema = z.object({
  name: z.string().min(1, "Business name is required"),
  currency: z.string().default("INR"),
  tax_gst_number: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
});

export class AuthController {
  async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      const me = await authService.getMe(req.user?.id || "dev-user", req.businessId);
      sendSuccess(res, me);
    } catch (err) {
      next(err);
    }
  }

  async createBusiness(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = CreateBusinessSchema.parse(req.body);
      const biz = await authService.createBusiness(validated, req.user?.id || "dev-user");
      sendSuccess(res, biz, "Business workspace created successfully", 201);
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();
