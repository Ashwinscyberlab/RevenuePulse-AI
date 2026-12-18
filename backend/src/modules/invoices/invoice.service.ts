import PDFDocument from "pdfkit";
import { supabase, isSupabaseConfigured } from "../../config/supabase";
import { mockStore } from "../../mockData";
import { AppError } from "../../middleware/error.middleware";
import { orderService } from "../orders/order.service";

export interface InvoiceItemDTO {
  product_id?: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  gst_rate?: number; // default 18
}

export interface CreateInvoiceDTO {
  order_id?: string;
  customer_id?: string;
  items?: InvoiceItemDTO[];
  discount?: number;
  due_date?: string;
  notes?: string;
}

export interface RecordPaymentDTO {
  amount: number;
  payment_method: "cash" | "upi" | "bank_transfer" | "cheque" | "card" | "other";
  transaction_ref?: string;
  notes?: string;
}

export class InvoiceService {
  async list(businessId: string, status?: string) {
    if (isSupabaseConfigured) {
      let query = supabase
        .from("invoices")
        .select("*, customer:customers(id, name, email, phone), items:invoice_items(*), payments:payments(*)")
        .eq("business_id", businessId)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (status) query = query.eq("status", status);

      const { data, error } = await query;
      if (error) throw new AppError(error.message, 500);
      return data || [];
    }

    let list = mockStore.invoices.filter(
      (inv) => inv.business_id === businessId && !inv.deleted_at
    );
    if (status) list = list.filter((inv) => inv.status === status);

    return list.map((inv) => {
      const cust = mockStore.customers.find((c) => c.id === inv.customer_id);
      const items = mockStore.invoice_items.filter((i) => i.invoice_id === inv.id);
      const payments = mockStore.payments.filter((p) => p.invoice_id === inv.id);
      return {
        ...inv,
        customer: cust
          ? { id: cust.id, name: cust.name, email: cust.email, phone: cust.phone }
          : null,
        items,
        payments,
      };
    });
  }

  async getById(id: string, businessId: string) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("invoices")
        .select("*, customer:customers(id, name, email, phone, address), items:invoice_items(*), payments:payments(*)")
        .eq("id", id)
        .eq("business_id", businessId)
        .is("deleted_at", null)
        .single();

      if (error || !data) throw new AppError("Invoice not found", 404);
      return data;
    }

    const inv = mockStore.invoices.find(
      (i) => i.id === id && i.business_id === businessId && !i.deleted_at
    );
    if (!inv) throw new AppError("Invoice not found", 404);

    const cust = mockStore.customers.find((c) => c.id === inv.customer_id);
    const items = mockStore.invoice_items.filter((i) => i.invoice_id === inv.id);
    const payments = mockStore.payments.filter((p) => p.invoice_id === inv.id);

    return {
      ...inv,
      customer: cust
        ? { id: cust.id, name: cust.name, email: cust.email, phone: cust.phone, address: cust.address }
        : null,
      items,
      payments,
    };
  }

  async create(dto: CreateInvoiceDTO, businessId: string) {
    let customerId = dto.customer_id;
    let itemsToProcess = dto.items || [];
    let discount = dto.discount || 0;

    // If generated from existing order
    if (dto.order_id) {
      const order = await orderService.getById(dto.order_id, businessId);
      customerId = customerId || order.customer_id;
      discount = discount || order.discount;

      if (itemsToProcess.length === 0 && order.items) {
        itemsToProcess = order.items.map((i: any) => ({
          product_id: i.product_id,
          product_name: i.product_name,
          quantity: i.quantity,
          unit_price: i.unit_price,
          gst_rate: 18,
        }));
      }
    }

    if (itemsToProcess.length === 0) {
      throw new AppError("Invoice must contain at least one line item", 400);
    }

    // Backend calculations
    let subtotal = 0;
    let totalTax = 0;
    const computedItems = [];

    for (const item of itemsToProcess) {
      const itemSubtotal = item.quantity * item.unit_price;
      const gstRate = item.gst_rate !== undefined ? item.gst_rate : 18;
      const gstAmount = Math.round(((itemSubtotal * gstRate) / 100) * 100) / 100;
      const totalItemPrice = itemSubtotal + gstAmount;

      subtotal += itemSubtotal;
      totalTax += gstAmount;

      computedItems.push({
        product_id: item.product_id || null,
        product_name: item.product_name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        gst_rate: gstRate,
        gst_amount: gstAmount,
        total_price: totalItemPrice,
      });
    }

    const total = Math.max(0, subtotal - discount) + totalTax;
    const balanceDue = total;

    if (isSupabaseConfigured) {
      const { data: numData, error: numErr } = await supabase.rpc("generate_next_invoice_number", {
        p_business_id: businessId,
      });
      if (numErr || !numData) {
        throw new AppError(numErr?.message || "Failed to generate invoice number", 500);
      }
      const invoiceNumber = numData;

      const { data: newInv, error: invErr } = await supabase
        .from("invoices")
        .insert({
          business_id: businessId,
          invoice_number: invoiceNumber,
          order_id: dto.order_id,
          customer_id: customerId,
          status: "issued",
          subtotal,
          discount,
          tax: totalTax,
          total,
          amount_paid: 0,
          balance_due: balanceDue,
          due_date: dto.due_date,
          notes: dto.notes,
        })
        .select()
        .single();

      if (invErr) throw new AppError(invErr.message, 500);

      const itemsWithInv = computedItems.map((item) => ({
        ...item,
        invoice_id: newInv.id,
      }));

      const { error: itemsErr } = await supabase.from("invoice_items").insert(itemsWithInv);
      if (itemsErr) throw new AppError(itemsErr.message, 500);

      return this.getById(newInv.id, businessId);
    }

    // Mock store
    const maxSeq = mockStore.invoices
      .filter((i) => i.business_id === businessId)
      .reduce((max, i) => {
        const digits = String(i.invoice_number || "").replace(/\D/g, "");
        return Math.max(max, digits ? parseInt(digits, 10) : 0);
      }, 0);
    const invoiceNumber = `INV-${String(maxSeq + 1).padStart(5, "0")}`;
    const newInvId = "inv-" + Date.now();

    const newInv = {
      id: newInvId,
      business_id: businessId,
      invoice_number: invoiceNumber,
      order_id: dto.order_id || null,
      customer_id: customerId || null,
      status: "issued",
      subtotal,
      discount,
      tax: totalTax,
      total,
      amount_paid: 0,
      balance_due: balanceDue,
      due_date: dto.due_date || new Date().toISOString().slice(0, 10),
      notes: dto.notes || "",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };

    mockStore.invoices.unshift(newInv);

    const insertedItems = computedItems.map((item, idx) => ({
      id: `ii-${Date.now()}-${idx}`,
      invoice_id: newInvId,
      ...item,
      created_at: new Date().toISOString(),
    }));

    mockStore.invoice_items.push(...insertedItems);

    return this.getById(newInvId, businessId);
  }

  async recordPayment(invoiceId: string, dto: RecordPaymentDTO, businessId: string, userId?: string) {
    const invoice = await this.getById(invoiceId, businessId);

    if (invoice.status === "paid") {
      throw new AppError("Invoice is already fully paid", 400);
    }

    if (dto.amount <= 0) {
      throw new AppError("Payment amount must be greater than 0", 400);
    }

    if (dto.amount > invoice.balance_due) {
      throw new AppError(
        `Payment amount (₹${dto.amount}) exceeds outstanding balance (₹${invoice.balance_due})`,
        400
      );
    }

    const newAmountPaid = invoice.amount_paid + dto.amount;
    const newBalanceDue = Math.max(0, invoice.total - newAmountPaid);
    const newStatus = newBalanceDue === 0 ? "paid" : "partially_paid";

    if (isSupabaseConfigured) {
      const paymentNumber = `PAY-${Date.now().toString().slice(-6)}`;
      const { data: payment, error: payErr } = await supabase
        .from("payments")
        .insert({
          business_id: businessId,
          invoice_id: invoiceId,
          payment_number: paymentNumber,
          amount: dto.amount,
          payment_method: dto.payment_method,
          transaction_ref: dto.transaction_ref,
          notes: dto.notes,
          recorded_by: userId,
        })
        .select()
        .single();

      if (payErr) throw new AppError(payErr.message, 500);

      const { error: invoiceUpdateError } = await supabase
        .from("invoices")
        .update({
          amount_paid: newAmountPaid,
          balance_due: newBalanceDue,
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", invoiceId)
        .eq("business_id", businessId);

      if (invoiceUpdateError) {
        // Avoid leaving a payment recorded against an unchanged invoice.
        await supabase.from("payments").delete().eq("id", payment.id);
        throw new AppError(invoiceUpdateError.message, 500);
      }

      return this.getById(invoiceId, businessId);
    }

    // Mock
    const payment = {
      id: "pay-" + Date.now(),
      business_id: businessId,
      invoice_id: invoiceId,
      payment_number: `PAY-${Date.now().toString().slice(-6)}`,
      amount: dto.amount,
      payment_method: dto.payment_method,
      transaction_ref: dto.transaction_ref || "",
      notes: dto.notes || "",
      payment_date: new Date().toISOString(),
      recorded_by: userId || null,
      created_at: new Date().toISOString(),
    };
    mockStore.payments.push(payment);

    const invIdx = mockStore.invoices.findIndex((i) => i.id === invoiceId);
    mockStore.invoices[invIdx].amount_paid = newAmountPaid;
    mockStore.invoices[invIdx].balance_due = newBalanceDue;
    mockStore.invoices[invIdx].status = newStatus;
    mockStore.invoices[invIdx].updated_at = new Date().toISOString();

    return this.getById(invoiceId, businessId);
  }

  generatePdf(invoice: any, business: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 40 });
        const buffers: Buffer[] = [];

        doc.on("data", buffers.push.bind(buffers));
        doc.on("end", () => resolve(Buffer.concat(buffers)));

        // Header
        doc.fontSize(22).text(business.name || "Business Tax Invoice", { align: "left" });
        doc.fontSize(10).fillColor("#555555").text(business.address || "", { align: "left" });
        if (business.tax_gst_number) {
          doc.text(`GSTIN: ${business.tax_gst_number}`);
        }
        doc.text(`Phone: ${business.phone || ""} | Email: ${business.email || ""}`);
        doc.moveDown();

        // Invoice info bar
        doc.rect(40, doc.y, 520, 28).fill("#f1f5f9");
        doc.fillColor("#0f172a").fontSize(12).text(
          `TAX INVOICE: ${invoice.invoice_number}`,
          50,
          doc.y + 7,
          { continued: true }
        );
        doc.text(`Date: ${new Date(invoice.created_at).toLocaleDateString()}`, {
          align: "right",
        });
        doc.moveDown(2);

        // Bill To section
        doc.fontSize(11).fillColor("#0f172a").text("BILLED TO:", { underline: true });
        if (invoice.customer) {
          doc.fontSize(10).text(invoice.customer.name);
          if (invoice.customer.phone) doc.text(`Phone: ${invoice.customer.phone}`);
          if (invoice.customer.email) doc.text(`Email: ${invoice.customer.email}`);
          if (invoice.customer.address) doc.text(`Address: ${invoice.customer.address}`);
        } else {
          doc.fontSize(10).text("Counter / Cash Sale");
        }
        doc.moveDown();

        // Items Table
        const tableTop = doc.y;
        doc.fontSize(10).fillColor("#334155");
        doc.text("Item / Description", 45, tableTop);
        doc.text("Qty", 280, tableTop, { width: 40, align: "right" });
        doc.text("Rate", 340, tableTop, { width: 60, align: "right" });
        doc.text("GST", 410, tableTop, { width: 50, align: "right" });
        doc.text("Total", 470, tableTop, { width: 80, align: "right" });

        doc.moveTo(40, tableTop + 15).lineTo(560, tableTop + 15).strokeColor("#cbd5e1").stroke();

        let yPos = tableTop + 22;
        if (invoice.items) {
          for (const item of invoice.items) {
            doc.text(item.product_name, 45, yPos, { width: 220 });
            doc.text(String(item.quantity), 280, yPos, { width: 40, align: "right" });
            doc.text(`₹${Number(item.unit_price).toLocaleString()}`, 340, yPos, { width: 60, align: "right" });
            doc.text(`${item.gst_rate || 18}%`, 410, yPos, { width: 50, align: "right" });
            doc.text(`₹${Number(item.total_price).toLocaleString()}`, 470, yPos, { width: 80, align: "right" });
            yPos += 20;
          }
        }

        doc.moveTo(40, yPos).lineTo(560, yPos).strokeColor("#cbd5e1").stroke();
        yPos += 15;

        // Totals summary
        doc.fontSize(10).text("Subtotal:", 350, yPos, { width: 100, align: "right" });
        doc.text(`₹${Number(invoice.subtotal).toLocaleString()}`, 470, yPos, { width: 80, align: "right" });
        yPos += 16;

        if (invoice.discount > 0) {
          doc.text("Discount:", 350, yPos, { width: 100, align: "right" });
          doc.text(`-₹${Number(invoice.discount).toLocaleString()}`, 470, yPos, { width: 80, align: "right" });
          yPos += 16;
        }

        doc.text("Applicable GST:", 350, yPos, { width: 100, align: "right" });
        doc.text(`₹${Number(invoice.tax).toLocaleString()}`, 470, yPos, { width: 80, align: "right" });
        yPos += 16;

        doc.fontSize(12).fillColor("#0f172a").text("Grand Total:", 350, yPos, { width: 100, align: "right" });
        doc.text(`₹${Number(invoice.total).toLocaleString()}`, 470, yPos, { width: 80, align: "right" });
        yPos += 22;

        doc.fontSize(10).fillColor("#16a34a").text("Amount Paid:", 350, yPos, { width: 100, align: "right" });
        doc.text(`₹${Number(invoice.amount_paid).toLocaleString()}`, 470, yPos, { width: 80, align: "right" });
        yPos += 16;

        doc.fillColor("#dc2626").text("Balance Due:", 350, yPos, { width: 100, align: "right" });
        doc.text(`₹${Number(invoice.balance_due).toLocaleString()}`, 470, yPos, { width: 80, align: "right" });

        // Footer
        doc.moveDown(4);
        doc.fontSize(9).fillColor("#64748b").text(
          "Thank you for your business! This is a computer-generated tax invoice.",
          40,
          720,
          { align: "center", width: 520 }
        );

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}

export const invoiceService = new InvoiceService();
