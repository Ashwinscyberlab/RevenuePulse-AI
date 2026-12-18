import { supabase, isSupabaseConfigured } from "../../config/supabase";
import { mockStore } from "../../mockData";
import { AppError } from "../../middleware/error.middleware";
import { productService } from "../products/product.service";

export class DashboardService {
  async getSummary(businessId: string) {
    if (isSupabaseConfigured) {
      // Aggregate from Supabase
      const [
        { count: customerCount, error: customersError },
        { data: orders, error: ordersError },
        { data: invoices, error: invoicesError },
        lowStockProducts,
      ] = await Promise.all([
        supabase
          .from("customers")
          .select("*", { count: "exact", head: true })
          .eq("business_id", businessId)
          .is("deleted_at", null),
        supabase
          .from("orders")
          .select("id, order_number, total, status, created_at")
          .eq("business_id", businessId)
          .is("deleted_at", null),
        supabase
          .from("invoices")
          .select("id, invoice_number, total, amount_paid, balance_due, status, created_at")
          .eq("business_id", businessId)
          .is("deleted_at", null),
        productService.list(businessId, undefined, true),
      ]);

      if (customersError || ordersError || invoicesError) {
        const message =
          customersError?.message || ordersError?.message || invoicesError?.message;
        throw new AppError(`Failed to load dashboard summary: ${message}`, 500);
      }

      const orderList = orders || [];
      const invoiceList = invoices || [];

      const totalRevenue = invoiceList
        .filter((i) => i.status === "paid" || i.status === "partially_paid")
        .reduce((sum, i) => sum + Number(i.amount_paid || 0), 0);

      const pendingOrders = orderList.filter((o) => o.status === "draft" || o.status === "processing").length;
      const unpaidInvoices = invoiceList.filter((i) => i.status !== "paid" && i.status !== "cancelled").length;
      const outstandingBalance = invoiceList
        .filter((i) => i.status !== "paid" && i.status !== "cancelled")
        .reduce((sum, i) => sum + Number(i.balance_due || 0), 0);

      return {
        totalRevenue,
        totalOrders: orderList.length,
        totalCustomers: customerCount || 0,
        pendingOrders,
        unpaidInvoices,
        outstandingBalance,
        lowStockProducts: lowStockProducts || [],
        recentOrders: orderList.slice(0, 5),
        recentInvoices: invoiceList.slice(0, 5),
      };
    }

    // Mock store aggregation
    const customers = mockStore.customers.filter((c) => c.business_id === businessId && !c.deleted_at);
    const orders = mockStore.orders.filter((o) => o.business_id === businessId && !o.deleted_at);
    const invoices = mockStore.invoices.filter((i) => i.business_id === businessId && !i.deleted_at);
    const lowStock = mockStore.products.filter(
      (p) => p.business_id === businessId && !p.deleted_at && p.stock_quantity <= p.min_stock_level
    );

    const totalRevenue = invoices
      .filter((i) => i.status === "paid" || i.status === "partially_paid")
      .reduce((sum, i) => sum + Number(i.amount_paid || 0), 0);
    const pendingOrders = orders.filter((o) => o.status === "draft" || o.status === "processing").length;
    const unpaidInvoices = invoices.filter((i) => i.status !== "paid" && i.status !== "cancelled").length;
    const outstandingBalance = invoices
      .filter((i) => i.status !== "paid" && i.status !== "cancelled")
      .reduce((sum, i) => sum + Number(i.balance_due || 0), 0);

    return {
      totalRevenue,
      totalOrders: orders.length,
      totalCustomers: customers.length,
      pendingOrders,
      unpaidInvoices,
      outstandingBalance,
      lowStockProducts: lowStock,
      recentOrders: orders.slice(0, 5),
      recentInvoices: invoices.slice(0, 5),
    };
  }
}

export const dashboardService = new DashboardService();
