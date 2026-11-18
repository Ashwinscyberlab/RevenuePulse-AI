import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { invoiceService } from "./invoice.service";
import { sendSuccess } from "../../utils/response";
import { mockStore } from "../../mockData";
import { supabase, isSupabaseConfigured } from "../../config/supabase";

const InvoiceItemSchema = z.object({
  product_id: z.string().optional(),
  product_name: z.string().min(1, "Product name is required"),
  quantity: z.number().int().min(1),
  unit_price: z.number().min(0),
  gst_rate: z.number().min(0).default(18),
});

const CreateInvoiceSchema = z.object({
  order_id: z.string().optional(),
  customer_id: z.string().optional(),
  items: z.array(InvoiceItemSchema).optional(),
  discount: z.number().min(0).default(0),
  due_date: z.string().optional(),
  notes: z.string().optional(),
});

const RecordPaymentSchema = z.object({
  amount: z.number().min(1, "Payment amount must be greater than 0"),
  payment_method: z.enum(["cash", "upi", "bank_transfer", "cheque", "card", "other"]),
  transaction_ref: z.string().optional(),
  notes: z.string().optional(),
});

export class InvoiceController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.query.status as string;
      const invoices = await invoiceService.list(req.businessId!, status);
      sendSuccess(res, invoices);
    } catch (err) {
      next(err);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const invoice = await invoiceService.getById(id, req.businessId!);
      sendSuccess(res, invoice);
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = CreateInvoiceSchema.parse(req.body);
      const invoice = await invoiceService.create(validated, req.businessId!);
      sendSuccess(res, invoice, "Invoice generated successfully", 201);
    } catch (err) {
      next(err);
    }
  }

  async recordPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const validated = RecordPaymentSchema.parse(req.body);
      const invoice = await invoiceService.recordPayment(
        id,
        validated,
        req.businessId!,
        req.user?.id
      );
      sendSuccess(res, invoice, "Payment recorded successfully");
    } catch (err) {
      next(err);
    }
  }

  async downloadPdf(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const invoice = await invoiceService.getById(id, req.businessId!);

      let business: any = {
        name: "ABC Electronics",
        address: "102 Tech Park, Indiranagar, Bangalore, KA - 560038",
        tax_gst_number: "29AAAAA0000A1Z5",
        phone: "+91 80 1234 5678",
        email: "owner@abcelectronics.com",
      };

      if (isSupabaseConfigured) {
        const { data } = await supabase
          .from("businesses")
          .select("*")
          .eq("id", req.businessId!)
          .single();
        if (data) business = data;
      } else {
        const b = mockStore.businesses.find((x) => x.id === req.businessId!);
        if (b) business = b;
      }

      const pdfBuffer = await invoiceService.generatePdf(invoice, business);

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${invoice.invoice_number || "invoice"}.pdf"`
      );
      res.send(pdfBuffer);
    } catch (err) {
      next(err);
    }
  }
}

export const invoiceController = new InvoiceController();
