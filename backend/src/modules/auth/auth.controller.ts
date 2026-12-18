import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { authService } from "./auth.service";
import { sendSuccess } from "../../utils/response";

const LoginSchema = z.object({
  email: z.string().trim().min(1, "Email or username is required"),
  password: z.string().min(1, "Password is required"),
});

const CreateBusinessSchema = z.object({
  name: z.string().trim().min(1, "Business name is required"),
  currency: z.string().default("INR"),
  tax_gst_number: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
});

const UpdateBusinessSchema = z.object({
  name: z.string().trim().min(1, "Business name is required").optional(),
  currency: z.string().optional(),
  tax_gst_number: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
});

export class AuthController {
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = LoginSchema.parse(req.body);
      const session = await authService.login(validated.email, validated.password);
      sendSuccess(res, session, "Signed in successfully");
    } catch (err) {
      next(err);
    }
  }

  async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      const me = await authService.getMe(
        req.user?.id || "dev-user",
        req.businessId,
        req.user?.email
      );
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

  async updateBusiness(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = UpdateBusinessSchema.parse(req.body);
      const updated = await authService.updateBusiness(req.businessId!, validated);
      sendSuccess(res, updated, "Business settings updated successfully");
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();
