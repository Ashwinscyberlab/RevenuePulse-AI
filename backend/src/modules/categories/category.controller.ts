import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { categoryService } from "./category.service";
import { sendSuccess } from "../../utils/response";

const CreateCategorySchema = z.object({
  name: z.string().min(1, "Category name is required"),
  description: z.string().optional().or(z.literal("")),
});

export class CategoryController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const categories = await categoryService.list(req.businessId!);
      sendSuccess(res, categories);
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = CreateCategorySchema.parse(req.body);
      const category = await categoryService.create(validated, req.businessId!);
      sendSuccess(res, category, "Category created successfully", 201);
    } catch (err) {
      next(err);
    }
  }
}

export const categoryController = new CategoryController();
