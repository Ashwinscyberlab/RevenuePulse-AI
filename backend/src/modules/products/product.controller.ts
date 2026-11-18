import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { productService } from "./product.service";
import { sendSuccess } from "../../utils/response";

const CreateProductSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  sku: z.string().optional().or(z.literal("")),
  category_id: z.string().optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
  selling_price: z.number().min(0, "Selling price must be >= 0"),
  purchase_price: z.number().min(0, "Purchase price must be >= 0"),
  stock_quantity: z.number().int().min(0, "Stock quantity must be >= 0"),
  min_stock_level: z.number().int().min(0).default(5),
  unit: z.string().default("units"),
});

const UpdateProductSchema = CreateProductSchema.omit({ stock_quantity: true }).partial();

const AdjustStockSchema = z.object({
  quantity_changed: z.number().int().refine((val) => val !== 0, "Quantity changed cannot be 0"),
  transaction_type: z.enum(["purchase", "adjustment", "return"]),
  notes: z.string().optional().or(z.literal("")),
});

export class ProductController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const search = req.query.search as string;
      const lowStockOnly = req.query.low_stock === "true";
      const products = await productService.list(req.businessId!, search, lowStockOnly);
      sendSuccess(res, products);
    } catch (err) {
      next(err);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const product = await productService.getById(id, req.businessId!);
      sendSuccess(res, product);
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = CreateProductSchema.parse(req.body);
      const product = await productService.create(validated, req.businessId!);
      sendSuccess(res, product, "Product created successfully", 201);
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const validated = UpdateProductSchema.parse(req.body);
      const product = await productService.update(id, validated, req.businessId!);
      sendSuccess(res, product, "Product updated successfully");
    } catch (err) {
      next(err);
    }
  }

  async adjustStock(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const validated = AdjustStockSchema.parse(req.body);
      const product = await productService.adjustStock(
        id,
        {
          ...validated,
          user_id: req.user?.id,
        },
        req.businessId!
      );
      sendSuccess(res, product, "Inventory updated successfully");
    } catch (err) {
      next(err);
    }
  }

  async getTransactions(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const transactions = await productService.getTransactions(id, req.businessId!);
      sendSuccess(res, transactions);
    } catch (err) {
      next(err);
    }
  }
}

export const productController = new ProductController();
