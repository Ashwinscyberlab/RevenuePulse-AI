import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { orderService } from "./order.service";
import { sendSuccess } from "../../utils/response";

const OrderItemSchema = z.object({
  product_id: z.string().optional(),
  product_name: z.string().min(1, "Product name is required"),
  sku: z.string().optional(),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
  unit_price: z.number().min(0, "Price must be >= 0"),
});

const CreateOrderSchema = z.object({
  customer_id: z.string().optional(),
  enquiry_id: z.string().optional(),
  items: z.array(OrderItemSchema).min(1, "At least one item is required"),
  discount: z.number().min(0).default(0),
  tax_rate: z.number().min(0).default(18),
  notes: z.string().optional(),
});

export class OrderController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.query.status as string;
      const orders = await orderService.list(req.businessId!, status);
      sendSuccess(res, orders);
    } catch (err) {
      next(err);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const order = await orderService.getById(id, req.businessId!);
      sendSuccess(res, order);
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = CreateOrderSchema.parse(req.body);
      const order = await orderService.create(validated, req.businessId!, req.user?.id);
      sendSuccess(res, order, "Order created successfully", 201);
    } catch (err) {
      next(err);
    }
  }

  async confirm(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const order = await orderService.confirmOrder(id, req.businessId!, req.user?.id);
      sendSuccess(res, order, "Order confirmed and inventory deducted successfully");
    } catch (err) {
      next(err);
    }
  }
}

export const orderController = new OrderController();
