import { env } from "../../config/env";
import { productService } from "../products/product.service";
import { dashboardService } from "../dashboard/dashboard.service";
import { enquiryService } from "../enquiries/enquiry.service";
import { customerService } from "../customers/customer.service";
import { orderService } from "../orders/order.service";

export interface AIChatDTO {
  question: string;
  conversation_id?: string;
}

export interface GenerateReplyDTO {
  enquiry_id?: string;
  customer_query: string;
}

type MockContext =
  | { kind: "chat"; question: string; context: any }
  | { kind: "reply"; query: string; catalog: any[] }
  | { kind: "insights"; context: any };

export class AIService {
  private formatCurrency(value: unknown): string {
    return `₹${Number(value || 0).toLocaleString("en-IN")}`;
  }

  private async callOpenRouter(
    systemPrompt: string,
    userPrompt: string,
    mockContext: MockContext
  ): Promise<string> {
    if (env.USE_MOCK_AI === "true" || !env.OPENROUTER_API_KEY || env.OPENROUTER_API_KEY.includes("dummy")) {
      return this.generateMockResponse(mockContext);
    }

    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
          "HTTP-Referer": "https://ai-business-platform.local",
          "X-Title": "AI Business Manager",
        },
        body: JSON.stringify({
          model: env.OPENROUTER_MODEL,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.3,
          max_tokens: 800,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("OpenRouter API error:", errorText);
        return this.generateMockResponse(mockContext);
      }

      const json = await response.json();
      return json.choices?.[0]?.message?.content || "No response received from AI model.";
    } catch (err) {
      console.error("OpenRouter fetch error, falling back to local reasoning:", err);
      return this.generateMockResponse(mockContext);
    }
  }

  private generateMockResponse(mock: MockContext): string {
    if (mock.kind === "chat") {
      return this.generateChatMock(mock.question, mock.context);
    }
    if (mock.kind === "reply") {
      return this.generateReplyMock(mock.query, mock.catalog);
    }
    return this.generateInsightsMock(mock.context);
  }

  private generateChatMock(question: string, context: any): string {
    const q = (question || "").toLowerCase();
    const summary = context.summary || {};
    const lowStock: any[] = context.lowStockProducts || [];
    const products: any[] = context.allProducts || [];
    const recentOrders: any[] = context.recentOrders || [];
    const disclaimer = `\n\n*Disclaimer: Based on real business records as of ${new Date().toLocaleDateString()}. Verify before taking decisions.*`;

    const wants = (...keywords: string[]) => keywords.some((k) => q.includes(k));
    const lowStockLines = lowStock
      .map(
        (p) =>
          `- **${p.name}** (SKU: ${p.sku || "N/A"}): **${p.stock} units** in stock (minimum ${p.min}).`
      )
      .join("\n");

    if (wants("stock", "inventory", "low", "reorder", "restock")) {
      if (lowStock.length > 0) {
        return (
          `⚠️ **Inventory Health:**\n${lowStockLines}\n\n` +
          `- Total products tracked: ${products.length}\n` +
          `- Items below minimum: ${lowStock.length}` +
          disclaimer
        );
      }
      return (
        `✅ **Inventory Health:**\n` +
        `- All ${products.length} tracked products are at or above their minimum stock levels.` +
        disclaimer
      );
    }

    if (wants("revenue", "sales", "earning", "income", "performance", "summary", "profit")) {
      return (
        `📊 **Business Performance Summary:**\n` +
        `- Total collected revenue: **${this.formatCurrency(summary.totalRevenue)}**\n` +
        `- Total orders: **${summary.totalOrders ?? 0}** (pending: ${summary.pendingOrders ?? 0})\n` +
        `- Total customers: **${summary.totalCustomers ?? 0}**\n` +
        `- Unpaid invoices: **${summary.unpaidInvoices ?? 0}**\n` +
        `- Outstanding balance: **${this.formatCurrency(summary.outstandingBalance)}**\n` +
        `- Low-stock products: **${lowStock.length}**` +
        (lowStock.length > 0 ? `\n\nLow stock:\n${lowStockLines}` : "") +
        disclaimer
      );
    }

    if (wants("order", "enquir", "pending")) {
      const recentLines = recentOrders
        .map(
          (o: any) =>
            `- **${o.orderNumber || o.order_number || "Order"}**: ${this.formatCurrency(o.total)} — ${o.status}`
        )
        .join("\n");
      return (
        `💼 **Order Status:**\n` +
        `- Pending orders: **${summary.pendingOrders ?? 0}**\n` +
        `- Total orders: **${summary.totalOrders ?? 0}**\n` +
        (recentLines ? `\nRecent orders:\n${recentLines}` : "\nNo recent orders found.") +
        disclaimer
      );
    }

    if (wants("customer", "client", "buyer")) {
      return (
        `👥 **Customers:**\n` +
        `- Total customers: **${summary.totalCustomers ?? 0}**\n` +
        `- Unpaid invoices: **${summary.unpaidInvoices ?? 0}**\n` +
        `- Outstanding balance: **${this.formatCurrency(summary.outstandingBalance)}**` +
        disclaimer
      );
    }

    return (
      `🤖 **BizMind Business Overview:**\n` +
      `- Collected revenue: **${this.formatCurrency(summary.totalRevenue)}**\n` +
      `- Total orders: **${summary.totalOrders ?? 0}** (pending: ${summary.pendingOrders ?? 0})\n` +
      `- Total customers: **${summary.totalCustomers ?? 0}**\n` +
      `- Products tracked: **${products.length}**\n` +
      `- Low-stock products: **${lowStock.length}**\n` +
      `- Outstanding balance: **${this.formatCurrency(summary.outstandingBalance)}**\n\n` +
      `Ask me about revenue, stock levels, pending orders, or customer balances.` +
      disclaimer
    );
  }

  private generateReplyMock(query: string, catalog: any[]): string {
    const q = (query || "").toLowerCase();
    const stopWords = new Set([
      "the", "and", "for", "with", "have", "has", "you", "your", "need", "needs",
      "want", "are", "this", "that", "from", "about", "can", "could", "would",
      "please", "price", "pricing", "buy", "order", "units", "unit", "stock",
      "available", "availability", "how", "much", "many", "what", "which", "there",
      "some", "our", "any", "does", "still", "sold", "sell", "unit", "cost",
    ]);
    const queryTokens = q
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3 && !stopWords.has(t));
    const qtyMatch = q.match(/\b(\d+)\b/);
    const requestedQty = qtyMatch ? parseInt(qtyMatch[1], 10) : 1;
    const asOf = new Date().toLocaleDateString();

    const matched = catalog.filter((p) => {
      const sku = String(p.sku || "").toLowerCase();
      if (sku && queryTokens.includes(sku)) return true;
      const nameTokens = String(p.name || "")
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 3 && !stopWords.has(t));
      return nameTokens.some((t) => queryTokens.includes(t));
    });

    if (matched.length === 0) {
      const catalogLines = catalog
        .map(
          (p) =>
            `- ${p.name} (SKU: ${p.sku || "N/A"}): ${this.formatCurrency(p.selling_price)} — ${p.available_stock} ${p.unit || "units"} available`
        )
        .join("\n");
      return (
        `Hello! Thank you for reaching out. We could not identify a specific product from your message, but here is our current catalog availability:\n` +
        `${catalogLines}\n\n` +
        `Could you let us know which product and quantity you need?\n\n` +
        `*Based on current inventory records as of ${asOf}.*`
      );
    }

    const primary = matched[0];
    const available = Number(primary.available_stock || 0);
    const unit = primary.unit || "units";
    const price = Number(primary.selling_price || 0);
    let answer: string;

    if (available <= 0) {
      answer =
        `Thank you for your enquiry. Unfortunately, **${primary.name}** is currently out of stock. ` +
        `We would be happy to notify you as soon as it is restocked.`;
    } else if (requestedQty > available) {
      answer =
        `Thank you for your enquiry. You asked about ${requestedQty} ${unit} of **${primary.name}**, ` +
        `but we currently have only **${available} ${unit}** available at ${this.formatCurrency(price)} each. ` +
        `Would you like us to reserve the available quantity or arrange the remaining units on backorder?`;
    } else {
      const estimatedTotal = requestedQty * price;
      answer =
        `Thank you for your enquiry! Yes, **${primary.name}** is available. ` +
        `We currently have **${available} ${unit}** in stock at ${this.formatCurrency(price)} each. ` +
        `For ${requestedQty} ${unit}, the estimated total is ${this.formatCurrency(estimatedTotal)} (before applicable GST). ` +
        `Would you like us to prepare a quotation or reserve your order?`;
    }

    const matchLines = matched
      .map(
        (p) =>
          `- ${p.name} (SKU: ${p.sku || "N/A"}): **${p.available_stock} ${p.unit || "units"}** in stock at ${this.formatCurrency(p.selling_price)}`
      )
      .join("\n");

    return (
      `${answer}\n\n` +
      (matched.length > 1 ? `Matching products:\n${matchLines}\n\n` : "") +
      `*Stock verified against current inventory records as of ${asOf}.*`
    );
  }

  private generateInsightsMock(context: any): string {
    const lowStock: any[] = context.lowStockProducts || [];
    const lines: string[] = [
      `📦 **Inventory Health Summary**`,
      `- Total products tracked: **${context.totalProducts ?? 0}**`,
      `- Products at/above minimum stock: **${context.healthyStockCount ?? 0}**`,
      `- Low-stock products: **${lowStock.length}**`,
    ];

    if (lowStock.length === 0) {
      lines.push(
        `\nAll products are currently at or above their minimum stock levels. No immediate restocking action is required.`
      );
    } else {
      lines.push(`\n**Critical items requiring restocking:**`);
      for (const p of lowStock) {
        const min = Number(p.minLevel ?? 0);
        const current = Number(p.currentStock ?? 0);
        const suggested = Math.max(min * 2 - current, min - current, 1);
        lines.push(
          `- **${p.name}** (SKU: ${p.sku || "N/A"}): ${current} in stock vs minimum ${min}. ` +
            `Suggested reorder: **${suggested} units** (recommendation based on minimum stock level, not a forecast).`
        );
      }
    }

    lines.push(
      `\n*Recommendations are based on current stock levels only, as of ${new Date().toLocaleDateString()}. Verify with suppliers before ordering.*`
    );
    return lines.join("\n");
  }

  async chat(dto: AIChatDTO, businessId: string) {
    // 1. Retrieve authorized real business data from Supabase / services
    const [summary, products, customers, orders] = await Promise.all([
      dashboardService.getSummary(businessId),
      productService.list(businessId),
      customerService.list(businessId),
      orderService.list(businessId),
    ]);

    const businessContext = {
      timestamp: new Date().toISOString(),
      summary: {
        totalRevenue: summary.totalRevenue,
        totalOrders: summary.totalOrders,
        totalCustomers: summary.totalCustomers,
        pendingOrders: summary.pendingOrders,
        unpaidInvoices: summary.unpaidInvoices,
        outstandingBalance: summary.outstandingBalance,
      },
      lowStockProducts: summary.lowStockProducts.map((p: any) => ({
        name: p.name,
        sku: p.sku,
        stock: p.stock_quantity,
        min: p.min_stock_level,
      })),
      allProducts: products.map((p: any) => ({
        name: p.name,
        sku: p.sku,
        stock: p.stock_quantity,
        sellingPrice: p.selling_price,
      })),
      recentOrders: orders.slice(0, 5).map((o: any) => ({
        orderNumber: o.order_number,
        total: o.total,
        status: o.status,
      })),
    };

    const systemPrompt = `You are "BizMind", a professional AI Business Assistant for a small retail/wholesale business.
Strict Rules:
1. Base your answers strictly on the business data JSON provided below.
2. Never invent numbers, stock, or customer facts. If data is not available, state so politely.
3. Keep answers concise, actionable, and formatted in clear markdown bullet points.
4. Always end your answer with:
   "\n\n*Disclaimer: Based on real business records as of ${new Date().toLocaleDateString()}. Verify before taking decisions.*"

Current Business Data:
${JSON.stringify(businessContext, null, 2)}`;

    const reply = await this.callOpenRouter(systemPrompt, dto.question, {
      kind: "chat",
      question: dto.question,
      context: businessContext,
    });

    return {
      reply,
      model: env.USE_MOCK_AI === "true" ? "mock-business-ai" : env.OPENROUTER_MODEL,
      timestamp: new Date().toISOString(),
    };
  }

  async generateCustomerReply(dto: GenerateReplyDTO, businessId: string) {
    // 1. Fetch live product inventory to guarantee accurate stock verification
    const products = await productService.list(businessId);

    const productCatalog = products.map((p: any) => ({
      name: p.name,
      sku: p.sku,
      selling_price: p.selling_price,
      available_stock: p.stock_quantity,
      unit: p.unit,
    }));

    const systemPrompt = `You are an AI customer relations assistant for a small electronics and retail shop.
A customer has contacted the shop with an enquiry.
Strict Rules:
1. Check the product catalog below to verify availability and prices.
2. NEVER say a product is available if available_stock is 0 or less than requested.
3. Draft a courteous, professional, ready-to-send WhatsApp / Email reply.
4. Include price and availability clearly.
5. Offer the next step (e.g. "Would you like me to prepare an invoice / reserve your order?").

Shop Inventory Catalog:
${JSON.stringify(productCatalog, null, 2)}`;

    const userPrompt = `Customer Query: "${dto.customer_query}"
Generate a professional suggested reply.`;

    const suggestedReply = await this.callOpenRouter(systemPrompt, userPrompt, {
      kind: "reply",
      query: dto.customer_query,
      catalog: productCatalog,
    });

    return {
      suggestedReply,
      verifiedProducts: productCatalog,
      timestamp: new Date().toISOString(),
    };
  }

  async getInventoryInsights(businessId: string) {
    const products = await productService.list(businessId);
    const lowStock = products.filter((p: any) => p.stock_quantity <= p.min_stock_level);

    const promptContext = {
      totalProducts: products.length,
      lowStockProducts: lowStock.map((p: any) => ({
        name: p.name,
        sku: p.sku,
        currentStock: p.stock_quantity,
        minLevel: p.min_stock_level,
      })),
      healthyStockCount: products.length - lowStock.length,
    };

    const systemPrompt = `You are an expert supply-chain and inventory advisor for small retailers.
Analyze the inventory data below and provide:
1. Critical items requiring immediate restocking
2. Recommended reorder quantities
3. Capital allocation recommendations

Data:
${JSON.stringify(promptContext, null, 2)}`;

    const insights = await this.callOpenRouter(
      systemPrompt,
      "Please provide an inventory health summary and restocking recommendations.",
      { kind: "insights", context: promptContext }
    );

    return {
      insights,
      lowStockCount: lowStock.length,
      items: lowStock,
    };
  }
}

export const aiService = new AIService();
