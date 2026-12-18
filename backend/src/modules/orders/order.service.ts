import { supabase, isSupabaseConfigured } from "../../config/supabase";
import { mockStore } from "../../mockData";
import { AppError } from "../../middleware/error.middleware";
import { productService } from "../products/product.service";

export interface OrderItemDTO {
  product_id?: string;
  product_name: string;
  sku?: string;
  quantity: number;
  unit_price: number;
}

export interface CreateOrderDTO {
  customer_id?: string;
  enquiry_id?: string;
  items: OrderItemDTO[];
  discount?: number;
  tax_rate?: number; // e.g. 18 for 18% GST
  notes?: string;
}

export class OrderService {
  async list(businessId: string, status?: string) {
    if (isSupabaseConfigured) {
      let query = supabase
        .from("orders")
        .select("*, customer:customers(id, name, email, phone), items:order_items(*)")
        .eq("business_id", businessId)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (status) query = query.eq("status", status);

      const { data, error } = await query;
      if (error) throw new AppError(error.message, 500);
      return data || [];
    }

    let list = mockStore.orders.filter(
      (o) => o.business_id === businessId && !o.deleted_at
    );
    if (status) list = list.filter((o) => o.status === status);

    return list.map((o) => {
      const cust = mockStore.customers.find((c) => c.id === o.customer_id);
      const items = mockStore.order_items.filter((i) => i.order_id === o.id);
      return {
        ...o,
        customer: cust
          ? { id: cust.id, name: cust.name, email: cust.email, phone: cust.phone }
          : null,
        items,
      };
    });
  }

  async getById(id: string, businessId: string) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("orders")
        .select("*, customer:customers(id, name, email, phone), items:order_items(*)")
        .eq("id", id)
        .eq("business_id", businessId)
        .is("deleted_at", null)
        .single();

      if (error || !data) throw new AppError("Order not found", 404);
      return data;
    }

    const order = mockStore.orders.find(
      (o) => o.id === id && o.business_id === businessId && !o.deleted_at
    );
    if (!order) throw new AppError("Order not found", 404);

    const cust = mockStore.customers.find((c) => c.id === order.customer_id);
    const items = mockStore.order_items.filter((i) => i.order_id === order.id);

    return {
      ...order,
      customer: cust
        ? { id: cust.id, name: cust.name, email: cust.email, phone: cust.phone }
        : null,
      items,
    };
  }

  async create(dto: CreateOrderDTO, businessId: string, userId?: string) {
    if (!dto.items || dto.items.length === 0) {
      throw new AppError("An order must contain at least one item", 400);
    }

    // 1. Calculate financial totals on the backend
    let subtotal = 0;
    const computedItems = [];

    for (const item of dto.items) {
      if (item.quantity <= 0) {
        throw new AppError(`Quantity for "${item.product_name}" must be greater than 0`, 400);
      }

      // If product_id is given, verify product exists and selling price
      let unitPrice = item.unit_price;
      let sku = item.sku;
      let name = item.product_name;

      if (item.product_id) {
        const product = await productService.getById(item.product_id, businessId);
        unitPrice = product.selling_price;
        sku = product.sku;
        name = product.name;
      }

      const totalItemPrice = unitPrice * item.quantity;
      subtotal += totalItemPrice;

      computedItems.push({
        product_id: item.product_id || null,
        product_name: name,
        sku: sku || "",
        quantity: item.quantity,
        unit_price: unitPrice,
        total_price: totalItemPrice,
      });
    }

    const discount = Math.min(dto.discount || 0, subtotal);
    const taxableAmount = Math.max(0, subtotal - discount);
    const taxRate = dto.tax_rate !== undefined ? dto.tax_rate : 18; // 18% default GST
    const tax = Math.round(((taxableAmount * taxRate) / 100) * 100) / 100;
    const total = taxableAmount + tax;

    if (isSupabaseConfigured) {
      // Get next order number
      const { data: numData, error: numErr } = await supabase.rpc("generate_next_order_number", {
        p_business_id: businessId,
      });
      if (numErr || !numData) {
        throw new AppError(numErr?.message || "Failed to generate order number", 500);
      }
      const orderNumber = numData;

      const { data: newOrder, error: orderErr } = await supabase
        .from("orders")
        .insert({
          business_id: businessId,
          order_number: orderNumber,
          customer_id: dto.customer_id,
          enquiry_id: dto.enquiry_id,
          status: "draft",
          subtotal,
          discount,
          tax,
          total,
          notes: dto.notes,
          created_by: userId,
        })
        .select()
        .single();

      if (orderErr) throw new AppError(orderErr.message, 500);

      // Insert line items
      const itemsToInsert = computedItems.map((item) => ({
        ...item,
        order_id: newOrder.id,
      }));

      const { error: itemsErr } = await supabase.from("order_items").insert(itemsToInsert);
      if (itemsErr) throw new AppError(itemsErr.message, 500);

      // If converted from enquiry, mark enquiry converted
      if (dto.enquiry_id) {
        await supabase
          .from("enquiries")
          .update({ status: "converted", updated_at: new Date().toISOString() })
          .eq("id", dto.enquiry_id);
      }

      return this.getById(newOrder.id, businessId);
    }

    // Mock store implementation
    const maxSeq = mockStore.orders
      .filter((o) => o.business_id === businessId)
      .reduce((max, o) => {
        const digits = String(o.order_number || "").replace(/\D/g, "");
        return Math.max(max, digits ? parseInt(digits, 10) : 0);
      }, 0);
    const orderNumber = `ORD-${String(maxSeq + 1).padStart(5, "0")}`;
    const newOrderId = "ord-" + Date.now();

    const newOrder = {
      id: newOrderId,
      business_id: businessId,
      order_number: orderNumber,
      customer_id: dto.customer_id || null,
      enquiry_id: dto.enquiry_id || null,
      status: "draft",
      subtotal,
      discount,
      tax,
      total,
      notes: dto.notes || "",
      created_by: userId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };

    mockStore.orders.unshift(newOrder);

    const insertedItems = computedItems.map((item, idx) => ({
      id: `oi-${Date.now()}-${idx}`,
      order_id: newOrderId,
      ...item,
      created_at: new Date().toISOString(),
    }));

    mockStore.order_items.push(...insertedItems);

    if (dto.enquiry_id) {
      const enq = mockStore.enquiries.find((e) => e.id === dto.enquiry_id);
      if (enq) enq.status = "converted";
    }

    return this.getById(newOrderId, businessId);
  }

  async confirmOrder(id: string, businessId: string, userId?: string) {
    const order = await this.getById(id, businessId);

    if (order.status === "confirmed") {
      throw new AppError("Order is already confirmed", 400);
    }

    if (isSupabaseConfigured) {
      const { data, error } = await supabase.rpc("confirm_order_and_deduct_stock", {
        p_order_id: id,
        p_business_id: businessId,
        p_user_id: userId,
      });

      if (error) throw new AppError(error.message, 400);
      return this.getById(id, businessId);
    }

    // Mock stock check and atomic deduction
    for (const item of order.items) {
      if (item.product_id) {
        const prod = mockStore.products.find((p) => p.id === item.product_id);
        if (!prod) {
          throw new AppError(`Product "${item.product_name}" not found in inventory`, 404);
        }
        if (prod.stock_quantity < item.quantity) {
          throw new AppError(
            `Insufficient stock for "${prod.name}". Available: ${prod.stock_quantity}, Required: ${item.quantity}`,
            400
          );
        }
      }
    }

    // Deduct stock safely
    for (const item of order.items) {
      if (item.product_id) {
        const prod = mockStore.products.find((p) => p.id === item.product_id)!;
        const prevStock = prod.stock_quantity;
        prod.stock_quantity -= item.quantity;
        prod.updated_at = new Date().toISOString();

        mockStore.inventory_transactions.push({
          id: "tx-" + Date.now(),
          business_id: businessId,
          product_id: prod.id,
          transaction_type: "sale",
          quantity_changed: -item.quantity,
          previous_stock: prevStock,
          new_stock: prod.stock_quantity,
          reference_id: id,
          notes: `Stock deducted for Order #${order.order_number}`,
          created_by: userId,
          created_at: new Date().toISOString(),
        });
      }
    }

    const oIdx = mockStore.orders.findIndex((o) => o.id === id);
    mockStore.orders[oIdx].status = "confirmed";
    mockStore.orders[oIdx].updated_at = new Date().toISOString();

    return this.getById(id, businessId);
  }
}

export const orderService = new OrderService();
