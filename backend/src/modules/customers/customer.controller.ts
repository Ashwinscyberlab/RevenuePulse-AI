import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { customerService } from "./customer.service";
import { sendSuccess } from "../../utils/response";

const CreateCustomerSchema = z.object({
  name: z.string().min(1, "Customer name is required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
});

const UpdateCustomerSchema = CreateCustomerSchema.partial();

export class CustomerController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const search = req.query.search as string;
      const customers = await customerService.list(req.businessId!, search);
      sendSuccess(res, customers, "Customers retrieved successfully");
    } catch (err) {
      next(err);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const customer = await customerService.getById(id, req.businessId!);
      sendSuccess(res, customer);
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = CreateCustomerSchema.parse(req.body);
      const customer = await customerService.create(validated, req.businessId!);
      sendSuccess(res, customer, "Customer created successfully", 201);
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const validated = UpdateCustomerSchema.parse(req.body);
      const customer = await customerService.update(id, validated, req.businessId!);
      sendSuccess(res, customer, "Customer updated successfully");
    } catch (err) {
      next(err);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      await customerService.delete(id, req.businessId!);
      sendSuccess(res, { id }, "Customer deleted successfully");
    } catch (err) {
      next(err);
    }
  }
}

export const customerController = new CustomerController();
