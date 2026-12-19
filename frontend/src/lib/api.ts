const LOCAL_API_URL = "http://localhost:3001/api";

function normalizeApiBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return /\/api$/i.test(trimmed) ? trimmed : `${trimmed}/api`;
}

function resolveApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (configured && configured.trim()) {
    return normalizeApiBaseUrl(configured);
  }

  if (process.env.NODE_ENV !== "production") {
    return LOCAL_API_URL;
  }

  if (typeof window !== "undefined") {
    return "/api";
  }

  const vercelHost = process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelHost) {
    return normalizeApiBaseUrl(`https://${vercelHost}`);
  }

  return LOCAL_API_URL;
}

const API_BASE_URL = resolveApiBaseUrl();

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface CustomerInput {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  description?: string;
}

export interface Product {
  id: string;
  name: string;
  sku?: string;
  category_id?: string;
  description?: string;
  selling_price: number;
  purchase_price: number;
  stock_quantity: number;
  min_stock_level?: number;
  unit?: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  category?: ProductCategory | null;
}

export interface ProductInput {
  name: string;
  sku?: string;
  category_id?: string;
  description?: string;
  selling_price: number;
  purchase_price: number;
  stock_quantity: number;
  min_stock_level?: number;
  unit?: string;
}

export interface ProductAdjustment {
  quantity_changed: number;
  transaction_type: "purchase" | "adjustment" | "return";
  notes?: string;
}

export interface EnquiryMessage {
  id: string;
  enquiry_id: string;
  sender_type: "customer" | "business" | "ai";
  sender_id?: string | null;
  message: string;
  is_ai_generated?: boolean | null;
  created_at?: string;
}

export interface Enquiry {
  id: string;
  customer_id?: string | null;
  customer_name?: string;
  customer_contact?: string;
  title: string;
  status: string;
  priority?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  customer?: Customer | null;
  messages?: EnquiryMessage[];
}

export interface EnquiryInput {
  customer_id?: string;
  customer_name?: string;
  customer_contact?: string;
  title: string;
  priority?: "low" | "medium" | "high" | "urgent";
  notes?: string;
  initial_message?: string;
}

export interface EnquiryMessageInput {
  message: string;
  sender_type: "customer" | "business" | "ai";
  sender_id?: string;
  is_ai_generated?: boolean;
}

export interface OrderItem {
  id?: string;
  product_id?: string | null;
  product_name: string;
  sku?: string;
  quantity: number;
  unit_price: number;
  total_price?: number;
  created_at?: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id?: string | null;
  enquiry_id?: string | null;
  status: string;
  subtotal: number;
  discount?: number;
  tax?: number;
  total: number;
  notes?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  customer?: Customer | null;
  items?: OrderItem[];
}

export interface OrderItemInput {
  product_id?: string;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export interface OrderInput {
  customer_id?: string;
  enquiry_id?: string;
  items: OrderItemInput[];
  discount?: number;
  tax_rate?: number;
  notes?: string;
}

export interface InvoiceItem {
  id?: string;
  product_id?: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  gst_rate?: number;
  gst_amount?: number;
  total_price?: number;
  created_at?: string;
}

export interface InvoiceItemInput {
  product_id?: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  gst_rate?: number;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  customer_id?: string | null;
  order_id?: string | null;
  status: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amount_paid: number;
  balance_due: number;
  due_date?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  customer?: Customer | null;
  items?: InvoiceItem[];
  payments?: Payment[];
}

export interface InvoiceInput {
  order_id?: string;
  customer_id?: string;
  items?: InvoiceItemInput[];
  discount?: number;
  due_date?: string;
  notes?: string;
}

export interface Payment {
  id: string;
  invoice_id: string;
  payment_number?: string;
  amount: number;
  payment_method: string;
  transaction_ref?: string;
  notes?: string;
  created_at?: string;
}

export interface PaymentInput {
  amount: number;
  payment_method: "cash" | "upi" | "bank_transfer" | "cheque" | "card" | "other";
  transaction_ref?: string;
  notes?: string;
}

export interface DashboardSummary {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  pendingOrders: number;
  unpaidInvoices: number;
  outstandingBalance: number;
  lowStockProducts: Product[];
  recentOrders: Order[];
  recentInvoices: Invoice[];
}

export interface BusinessAccount {
  id: string;
  name: string;
  slug?: string;
  currency?: string;
  tax_gst_number?: string;
  phone?: string;
  email?: string;
  address?: string;
  owner_id?: string;
  userRole?: string;
}

export interface Me {
  user: { id: string; email?: string; name?: string };
  activeBusiness: BusinessAccount | null;
  availableBusinesses: BusinessAccount[];
}

export interface LoginResponse extends Me {
  token: string;
}

export interface CreateBusinessInput {
  name: string;
  currency?: string;
  tax_gst_number?: string;
  phone?: string;
  email?: string;
  address?: string;
}

export interface UpdateBusinessInput {
  name?: string;
  currency?: string;
  tax_gst_number?: string;
  phone?: string;
  email?: string;
  address?: string;
}

export interface AiChatResponse {
  reply: string;
  model?: string;
  timestamp?: string;
}

export interface AiGenerateReplyResponse {
  suggestedReply: string;
  verifiedProducts: Product[];
  timestamp: string;
}

export interface AiInsightResponse {
  insights: string;
  lowStockCount: number;
  items: Product[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  code?: string;
  details?: unknown;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (typeof window !== "undefined") {
    const token = localStorage.getItem("auth_token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const activeBiz = localStorage.getItem("active_business_id");
    if (activeBiz) {
      headers["x-business-id"] = activeBiz;
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/pdf")) {
    if (!response.ok) {
      throw new ApiError("Failed to download invoice PDF", response.status);
    }
    return (await response.blob()) as unknown as T;
  }

  let data: ApiResponse<T>;
  try {
    data = (await response.json()) as ApiResponse<T>;
  } catch {
    const message =
      response.status === 404
        ? `Unexpected response from server (${response.status}). Check that NEXT_PUBLIC_API_URL points to your deployed backend and includes the /api prefix.`
        : `Unexpected response from server (${response.status})`;
    throw new ApiError(message, response.status);
  }

  if (!response.ok || !data.success) {
    throw new ApiError(
      data.error || "An error occurred during request",
      response.status,
      data.code
    );
  }

  return data.data as T;
}

export function getApiErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export const api = {
  // Auth & Workspace
  login: (email: string, password: string) =>
    apiRequest<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  getMe: () => apiRequest<Me>("/auth/me"),
  createBusiness: (data: CreateBusinessInput) =>
    apiRequest<BusinessAccount>("/auth/businesses", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateBusiness: (data: UpdateBusinessInput) =>
    apiRequest<BusinessAccount>("/auth/business", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  // Dashboard
  getDashboardSummary: () => apiRequest<DashboardSummary>("/dashboard/summary"),

  // Customers
  getCustomers: (search?: string) =>
    apiRequest<Customer[]>(`/customers${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  getCustomer: (id: string) => apiRequest<Customer>(`/customers/${id}`),
  createCustomer: (data: CustomerInput) =>
    apiRequest<Customer>("/customers", { method: "POST", body: JSON.stringify(data) }),
  updateCustomer: (id: string, data: CustomerInput) =>
    apiRequest<Customer>(`/customers/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteCustomer: (id: string) => apiRequest<void>(`/customers/${id}`, { method: "DELETE" }),

  // Categories & Products
  getCategories: () => apiRequest<ProductCategory[]>("/categories"),
  createCategory: (data: { name: string; description?: string }) =>
    apiRequest<ProductCategory>("/categories", { method: "POST", body: JSON.stringify(data) }),
  getProducts: (search?: string, lowStock?: boolean) => {
    const params = new URLSearchParams();
    if (search) params.append("search", search);
    if (lowStock) params.append("low_stock", "true");
    const q = params.toString();
    return apiRequest<Product[]>(`/products${q ? `?${q}` : ""}`);
  },
  getProduct: (id: string) => apiRequest<Product>(`/products/${id}`),
  createProduct: (data: ProductInput) =>
    apiRequest<Product>("/products", { method: "POST", body: JSON.stringify(data) }),
  updateProduct: (id: string, data: ProductInput) =>
    apiRequest<Product>(`/products/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  adjustStock: (id: string, data: ProductAdjustment) =>
    apiRequest<Product>(`/products/${id}/stock`, { method: "POST", body: JSON.stringify(data) }),
  getProductTransactions: (id: string) => apiRequest<unknown[]>(`/products/${id}/transactions`),

  // Enquiries
  getEnquiries: (status?: string) =>
    apiRequest<Enquiry[]>(`/enquiries${status ? `?status=${status}` : ""}`),
  getEnquiry: (id: string) => apiRequest<Enquiry>(`/enquiries/${id}`),
  createEnquiry: (data: EnquiryInput) =>
    apiRequest<Enquiry>("/enquiries", { method: "POST", body: JSON.stringify(data) }),
  updateEnquiryStatus: (id: string, status: string) =>
    apiRequest<Enquiry>(`/enquiries/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  addEnquiryMessage: (id: string, data: EnquiryMessageInput) =>
    apiRequest<EnquiryMessage>(`/enquiries/${id}/messages`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Orders
  getOrders: (status?: string) => apiRequest<Order[]>(`/orders${status ? `?status=${status}` : ""}`),
  getOrder: (id: string) => apiRequest<Order>(`/orders/${id}`),
  createOrder: (data: OrderInput) =>
    apiRequest<Order>("/orders", { method: "POST", body: JSON.stringify(data) }),
  confirmOrder: (id: string) =>
    apiRequest<Order>(`/orders/${id}/confirm`, { method: "POST" }),

  // Invoices & Payments
  getInvoices: (status?: string) => apiRequest<Invoice[]>(`/invoices${status ? `?status=${status}` : ""}`),
  getInvoice: (id: string) => apiRequest<Invoice>(`/invoices/${id}`),
  createInvoice: (data: InvoiceInput) =>
    apiRequest<Invoice>("/invoices", { method: "POST", body: JSON.stringify(data) }),
  recordPayment: (id: string, data: PaymentInput) =>
    apiRequest<Invoice>(`/invoices/${id}/payments`, { method: "POST", body: JSON.stringify(data) }),
  downloadInvoicePdfUrl: (id: string) => `${API_BASE_URL}/invoices/${id}/pdf`,
  downloadInvoicePdf: (id: string) => apiRequest<Blob>(`/invoices/${id}/pdf`),

  // AI Assistant
  aiChat: (question: string) =>
    apiRequest<AiChatResponse>("/ai/chat", { method: "POST", body: JSON.stringify({ question }) }),
  aiGenerateReply: (customer_query: string, enquiry_id?: string) =>
    apiRequest<AiGenerateReplyResponse>("/ai/generate-reply", {
      method: "POST",
      body: JSON.stringify({ customer_query, enquiry_id }),
    }),
  aiGetInsights: () => apiRequest<AiInsightResponse>("/ai/insights"),
};
