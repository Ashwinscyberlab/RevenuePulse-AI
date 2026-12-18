"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DribbbleSidebar from "@/components/DribbbleSidebar";
import DribbbleHeader from "@/components/DribbbleHeader";
import MetricCardsRow from "@/components/MetricCardsRow";
import MiddleChartsRow from "@/components/MiddleChartsRow";
import BottomWidgetsRow from "@/components/BottomWidgetsRow";
import AccountsRiskTable from "@/components/AccountsRiskTable";

import CustomerModal from "@/components/CustomerModal";
import ProductModal from "@/components/ProductModal";
import EnquiryModal from "@/components/EnquiryModal";
import OrderModal from "@/components/OrderModal";
import InvoiceModal from "@/components/InvoiceModal";
import AIAssistantDrawer from "@/components/AIAssistantDrawer";
import SettingsModal from "@/components/SettingsModal";
import { api, getApiErrorMessage, ApiError } from "@/lib/api";
import type {
  BusinessAccount,
  Customer,
  DashboardSummary,
  Enquiry,
  Invoice,
  Order,
  Product,
  ProductCategory,
} from "@/lib/api";
import { clearSession, setActiveBusinessId } from "@/lib/auth";

import { formatNumber, formatDate } from "@/lib/format";
import { Download, Plus, ArrowUpDown, CheckCircle2, Sparkles, Building2 } from "lucide-react";

interface HomeProps {
  initialUser?: { name?: string; email?: string };
}

const fetchDashboardSlices = () =>
  Promise.allSettled([
    api.getMe(),
    api.getDashboardSummary(),
    api.getCustomers(),
    api.getProducts(),
    api.getCategories(),
    api.getEnquiries(),
    api.getOrders(),
    api.getInvoices(),
  ]);

export default function Home({ initialUser }: HomeProps) {
  const router = useRouter();
  const [currentTab, setCurrentTab] = useState("dashboard");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isAIDrawerOpen, setIsAIDrawerOpen] = useState(false);

  // Modals state
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [selectedProductForAdjust, setSelectedProductForAdjust] = useState<Product | null>(null);

  const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);

  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [prefilledCustomer, setPrefilledCustomer] = useState<string | undefined>();
  const [prefilledEnquiryId, setPrefilledEnquiryId] = useState<string | undefined>();

  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [settingsDefaultTab, setSettingsDefaultTab] = useState<"general" | "team" | "api">("general");

  // Data state
  const [dashboardData, setDashboardData] = useState<DashboardSummary | null>(null);
  const [activeBusiness, setActiveBusiness] = useState<BusinessAccount | null>(null);
  const [availableBusinesses, setAvailableBusinesses] = useState<BusinessAccount[]>([]);
  const [userProfile, setUserProfile] = useState<{ name?: string; email?: string }>({
    name: initialUser?.name || initialUser?.email || "",
    email: initialUser?.email || "",
  });
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [loadError, setLoadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [needsWorkspace, setNeedsWorkspace] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");
  const [workspaceError, setWorkspaceError] = useState("");
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      let results = await fetchDashboardSlices();
      let failures = results.filter(
        (r): r is PromiseRejectedResult => r.status === "rejected"
      );

      const authExpired = (list: PromiseRejectedResult[]) =>
        list.some((r) => r.reason instanceof ApiError && r.reason.status === 401);

      if (authExpired(failures)) {
        clearSession();
        router.replace("/login");
        return;
      }

      // A stale workspace id in localStorage makes every request fail with 403.
      // Drop it once and reload so /auth/me can restore the user's default workspace.
      const staleBusiness = failures.some(
        (r) => r.reason instanceof ApiError && r.reason.code === "FORBIDDEN_BUSINESS"
      );
      if (staleBusiness) {
        setActiveBusinessId(undefined);
        results = await fetchDashboardSlices();
        failures = results.filter(
          (r): r is PromiseRejectedResult => r.status === "rejected"
        );
        if (authExpired(failures)) {
          clearSession();
          router.replace("/login");
          return;
        }
      }

      const [meR, summaryR, custR, prodR, catR, enqR, ordR, invR] = results;
      let noWorkspace = false;

      if (meR.status === "fulfilled" && meR.value) {
        const meData = meR.value;
        noWorkspace =
          !meData.activeBusiness && (meData.availableBusinesses?.length ?? 0) === 0;
        setActiveBusiness(meData.activeBusiness);
        setAvailableBusinesses(meData.availableBusinesses || []);
        setActiveBusinessId(meData.activeBusiness?.id);
        const storedEmail =
          typeof window !== "undefined" ? window.localStorage.getItem("auth_user_email") : null;
        setUserProfile({
          name: meData.user?.name || meData.user?.email || "Account",
          email: storedEmail || meData.user?.email || "",
        });
      }
      setNeedsWorkspace(noWorkspace);

      if (summaryR.status === "fulfilled") setDashboardData(summaryR.value);
      if (custR.status === "fulfilled") setCustomers(custR.value || []);
      if (prodR.status === "fulfilled") setProducts(prodR.value || []);
      if (catR.status === "fulfilled") setCategories(catR.value || []);
      if (enqR.status === "fulfilled") setEnquiries(enqR.value || []);
      if (ordR.status === "fulfilled") setOrders(ordR.value || []);
      if (invR.status === "fulfilled") setInvoices(invR.value || []);

      if (noWorkspace) {
        setLoadError("");
      } else if (failures.length === 0) {
        setLoadError("");
      } else {
        const detail = getApiErrorMessage(failures[0].reason, "").trim();
        const suffix = detail ? ` ${detail}` : "";
        const anyLoaded = results.some((r) => r.status === "fulfilled");
        setLoadError(
          anyLoaded
            ? `Some live data could not be refreshed.${suffix}`
            : `Unable to load live business data.${suffix}`
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial dashboard data load; state updates occur after the async API requests settle
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadData();
    };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [loadData]);

  const handleSignOut = () => {
    clearSession();
    router.push("/login");
  };

  const handleSwitchBusiness = async (businessId: string) => {
    if (!businessId || businessId === activeBusiness?.id) return;
    setActiveBusinessId(businessId);
    setCurrentTab("dashboard");
    await loadData();
  };

  const handleQuickAction = (action: "customer" | "enquiry" | "order" | "invoice") => {
    if (action === "customer") setIsCustomerModalOpen(true);
    if (action === "enquiry") {
      setSelectedEnquiry(null);
      setIsEnquiryModalOpen(true);
    }
    if (action === "order") {
      setPrefilledCustomer(undefined);
      setPrefilledEnquiryId(undefined);
      setIsOrderModalOpen(true);
    }
    if (action === "invoice") {
      setSelectedInvoice(null);
      setIsInvoiceModalOpen(true);
    }
  };

  const handleOpenSettings = (tab?: "general" | "team" | "api") => {
    setSettingsDefaultTab(tab || "general");
    setIsSettingsModalOpen(true);
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = workspaceName.trim();
    if (!name) {
      setWorkspaceError("Business name is required");
      return;
    }

    setWorkspaceError("");
    setCreatingWorkspace(true);
    try {
      const business = await api.createBusiness({ name });
      setActiveBusinessId(business.id);
      setWorkspaceName("");
      setCurrentTab("dashboard");
      await loadData();
    } catch (err) {
      setWorkspaceError(
        getApiErrorMessage(err, "Failed to create business workspace")
      );
    } finally {
      setCreatingWorkspace(false);
    }
  };

  // Add pending orders and outstanding payments
  const totalRevenue =
    dashboardData?.totalRevenue ??
    invoices
      .filter((i) => i.status === "paid" || i.status === "partially_paid")
      .reduce((sum, i) => sum + Number(i.amount_paid || 0), 0);
  const pendingOrders =
    dashboardData?.pendingOrders ??
    orders.filter((o) => o.status === "draft" || o.status === "processing").length;
  const outstandingPayments =
    dashboardData?.outstandingBalance ??
    invoices
      .filter((i) => i.status !== "paid" && i.status !== "cancelled")
      .reduce((sum, i) => sum + Number(i.balance_due || 0), 0);
  const totalCustomers = dashboardData?.totalCustomers ?? customers.length;
  const totalOrders = dashboardData?.totalOrders ?? orders.length;
  const lowStockCount =
    dashboardData?.lowStockProducts?.length ??
    products.filter((p) => p.stock_quantity <= (p.min_stock_level ?? 5)).length;

  const hasLoadedData =
    dashboardData !== null ||
    customers.length > 0 ||
    products.length > 0 ||
    categories.length > 0 ||
    enquiries.length > 0 ||
    orders.length > 0 ||
    invoices.length > 0;

  const currencySymbol =
    activeBusiness?.currency === "USD"
      ? "$"
      : activeBusiness?.currency === "EUR"
        ? "€"
        : "₹";

  const q = searchTerm.trim().toLowerCase();
  const filteredCustomers = q
    ? customers.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.email && c.email.toLowerCase().includes(q)) ||
          (c.phone && c.phone.toLowerCase().includes(q))
      )
    : customers;
  const filteredEnquiries = q
    ? enquiries.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          (e.customer?.name || e.customer_name || "").toLowerCase().includes(q) ||
          e.status.toLowerCase().includes(q)
      )
    : enquiries;
  const filteredProducts = q
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q))
      )
    : products;
  const filteredOrders = q
    ? orders.filter(
        (o) =>
          o.order_number.toLowerCase().includes(q) ||
          (o.customer?.name || "").toLowerCase().includes(q) ||
          o.status.toLowerCase().includes(q)
      )
    : orders;
  const filteredInvoices = q
    ? invoices.filter(
        (inv) =>
          inv.invoice_number.toLowerCase().includes(q) ||
          (inv.customer?.name || "").toLowerCase().includes(q) ||
          inv.status.toLowerCase().includes(q)
      )
    : invoices;

  const handleExport = () => {
    const escapeCsv = (val: unknown) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    let filename = `${currentTab}-export.csv`;
    let headers: string[] = [];
    let rows: Array<Array<unknown>> = [];

    if (currentTab === "customers") {
      headers = ["Name", "Phone", "Email", "Address"];
      rows = filteredCustomers.map((c) => [c.name, c.phone, c.email, c.address]);
    } else if (currentTab === "enquiries") {
      headers = ["Customer", "Title", "Status", "Priority", "Created"];
      rows = filteredEnquiries.map((e) => [
        e.customer?.name || e.customer_name || "",
        e.title,
        e.status,
        e.priority,
        e.created_at,
      ]);
    } else if (currentTab === "inventory") {
      headers = ["Product", "SKU", "Selling Price", "Stock", "Min Stock"];
      rows = filteredProducts.map((p) => [
        p.name,
        p.sku,
        p.selling_price,
        p.stock_quantity,
        p.min_stock_level,
      ]);
    } else if (currentTab === "orders") {
      headers = ["Order #", "Customer", "Total", "Status", "Created"];
      rows = filteredOrders.map((o) => [
        o.order_number,
        o.customer?.name || "Counter Customer",
        o.total,
        o.status,
        o.created_at,
      ]);
    } else if (currentTab === "invoices") {
      headers = ["Invoice #", "Customer", "Total", "Paid", "Balance", "Status"];
      rows = filteredInvoices.map((inv) => [
        inv.invoice_number,
        inv.customer?.name || "Counter Customer",
        inv.total,
        inv.amount_paid,
        inv.balance_due,
        inv.status,
      ]);
    } else {
      filename = "dashboard-summary.csv";
      headers = ["Metric", "Value"];
      rows = [
        ["Total Revenue", totalRevenue],
        ["Total Orders", totalOrders],
        ["Total Customers", totalCustomers],
        ["Pending Orders", pendingOrders],
        ["Outstanding Balance", outstandingPayments],
        ["Low Stock Items", lowStockCount],
      ];
    }

    const csv = [headers, ...rows].map((r) => r.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#eceff4] p-2 sm:p-4 md:p-6 flex items-center justify-center font-sans antialiased text-slate-800">
      {/* Outer Dashboard Container Frame matching Dribbble Screenshot */}
      <div className="w-full max-w-[1400px] bg-white rounded-3xl shadow-xl shadow-slate-300/40 border border-slate-200/80 overflow-hidden flex flex-col md:flex-row relative">
        {/* Sidebar */}
        <DribbbleSidebar
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          businessName={activeBusiness?.name || ""}
          availableBusinesses={availableBusinesses}
          activeBusinessId={activeBusiness?.id}
          onSwitchBusiness={handleSwitchBusiness}
          userName={userProfile.name || ""}
          userEmail={userProfile.email || ""}
          userRole={activeBusiness?.userRole}
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onOpenAIAssistant={() => setIsAIDrawerOpen(true)}
          onOpenSettings={handleOpenSettings}
          onSignOut={handleSignOut}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 lg:pl-[230px] bg-[#fbfbfe]">
          {/* Header */}
          <DribbbleHeader
            onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
            onOpenAIAssistant={() => setIsAIDrawerOpen(true)}
            onExport={handleExport}
            onQuickAction={handleQuickAction}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
          />

          {/* Main Body */}
          <main className="p-4 md:p-6 space-y-4">
            {!needsWorkspace && loadError && (currentTab !== "dashboard" || hasLoadedData) && (
              <div className="flex items-center justify-between gap-3 p-3 text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl">
                <span>{loadError}</span>
                <button
                  type="button"
                  onClick={() => void loadData()}
                  disabled={isLoading}
                  className="shrink-0 rounded-lg bg-white border border-rose-200 px-2.5 py-1 font-semibold hover:bg-rose-100 disabled:opacity-60"
                >
                  {isLoading ? "Retrying..." : "Retry"}
                </button>
              </div>
            )}

            {needsWorkspace ? (
              <div className="max-w-lg mx-auto p-8 bg-white border border-slate-100 rounded-2xl shadow-xs text-center space-y-4">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-slate-900">
                    Create your business workspace
                  </h2>
                  <p className="text-xs text-slate-500">
                    Your account is signed in but isn&apos;t linked to a workspace yet.
                    Create one to load your dashboard.
                  </p>
                </div>
                <form onSubmit={handleCreateWorkspace} className="space-y-3 text-left">
                  {workspaceError && (
                    <div className="p-3 text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg">
                      {workspaceError}
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Business Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={workspaceName}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                      placeholder="e.g. ABC Electronics"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={creatingWorkspace}
                    className="w-full px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl disabled:opacity-60"
                  >
                    {creatingWorkspace ? "Creating Workspace..." : "Create Workspace"}
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Sign Out
                  </button>
                </form>
              </div>
            ) : (
              <>
            {/* OVERVIEW / DASHBOARD TAB */}
            {currentTab === "dashboard" && (
              <>
                {isLoading && !hasLoadedData ? (
                  <div className="space-y-4" aria-label="Loading live dashboard data">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <div
                          key={i}
                          className="h-24 bg-white border border-slate-100 rounded-2xl animate-pulse"
                        />
                      ))}
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                      <div className="lg:col-span-4 h-52 bg-white border border-slate-100 rounded-2xl animate-pulse" />
                      <div className="lg:col-span-5 h-52 bg-white border border-slate-100 rounded-2xl animate-pulse" />
                      <div className="lg:col-span-3 h-52 bg-white border border-slate-100 rounded-2xl animate-pulse" />
                    </div>
                    <div className="h-40 bg-white border border-slate-100 rounded-2xl animate-pulse" />
                  </div>
                ) : !hasLoadedData ? (
                  <div className="p-8 bg-white border border-rose-100 rounded-2xl text-center space-y-3">
                    <p className="text-sm font-bold text-slate-900">
                      Live dashboard data unavailable
                    </p>
                    <p className="text-xs text-slate-500">
                      {loadError || "The live data service could not be reached."}
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadData()}
                      disabled={isLoading}
                      className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl disabled:opacity-60"
                    >
                      {isLoading ? "Retrying..." : "Retry"}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4 animate-in fade-in duration-200">
                    {/* 1. Top KPI Row (6 cards) */}
                    <MetricCardsRow
                      totalRevenue={totalRevenue}
                      totalCustomers={totalCustomers}
                      totalOrders={totalOrders}
                      pendingOrders={pendingOrders}
                      outstandingPayments={outstandingPayments}
                      lowStockCount={lowStockCount}
                      currencySymbol={currencySymbol}
                    />

                    {/* 2. Middle Row (Donut, Funnel, Hexagon Health) */}
                    <MiddleChartsRow
                      totalRevenue={totalRevenue}
                      products={products}
                      categories={categories}
                      enquiries={enquiries}
                      orders={orders}
                      invoices={invoices}
                      currencySymbol={currencySymbol}
                    />

                    {/* 3. Third Row (Top Products, Workspace Breakdown, Activity, AI Insight) */}
                    <BottomWidgetsRow
                      onOpenAIAssistant={() => setIsAIDrawerOpen(true)}
                      onViewAllActivity={() => setCurrentTab("orders")}
                      products={products}
                      orders={orders}
                      enquiries={enquiries}
                      invoices={invoices}
                      customers={customers}
                      lowStockCount={lowStockCount}
                      currencySymbol={currencySymbol}
                    />

                    {/* 4. Bottom Table (Customer Accounts Overview) */}
                    <AccountsRiskTable
                      onQuickAction={handleQuickAction}
                      onViewAllCustomers={() => setCurrentTab("customers")}
                      customers={filteredCustomers}
                      orders={orders}
                      invoices={invoices}
                      enquiries={enquiries}
                      currencySymbol={currencySymbol}
                    />
                  </div>
                )}
              </>
            )}

            {/* TAB: CUSTOMERS */}
            {currentTab === "customers" && (
              <div className="p-6 bg-white border border-slate-100 rounded-2xl shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Customers Directory</h2>
                    <p className="text-xs text-slate-400">Manage client profiles, accounts and contacts</p>
                  </div>
                  <button
                    onClick={() => setIsCustomerModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Customer
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/60 border-b border-slate-100 text-slate-400 font-semibold text-[10px] uppercase">
                      <tr>
                        <th className="py-2.5 px-4">Customer Name</th>
                        <th className="py-2.5 px-4">Phone</th>
                        <th className="py-2.5 px-4">Email</th>
                        <th className="py-2.5 px-4">Address</th>
                        <th className="py-2.5 px-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-[11px]">
                      {filteredCustomers.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 font-bold text-slate-900">{c.name}</td>
                          <td className="py-3 px-4 text-slate-600">{c.phone || "—"}</td>
                          <td className="py-3 px-4 text-slate-600">{c.email || "—"}</td>
                          <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{c.address || "—"}</td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => {
                                setPrefilledCustomer(c.id);
                                setIsOrderModalOpen(true);
                              }}
                              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                            >
                              + Order
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: ENQUIRIES */}
            {currentTab === "enquiries" && (
              <div className="p-6 bg-white border border-slate-100 rounded-2xl shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Enquiries & AI Follow-ups</h2>
                    <p className="text-xs text-slate-400">Customer enquiries with verified AI reply generation</p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedEnquiry(null);
                      setIsEnquiryModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Record Enquiry
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredEnquiries.map((enq) => (
                    <div
                      key={enq.id}
                      className="p-4 border border-slate-100 rounded-xl space-y-2.5 bg-white shadow-2xs hover:border-indigo-200 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">
                          {enq.customer?.name || enq.customer_name || "New Customer"}
                        </span>
                        <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded-md bg-indigo-50 text-indigo-600">
                          {enq.status}
                        </span>
                      </div>
                      <h3 className="text-xs font-medium text-slate-700">{enq.title}</h3>
                      <div className="pt-2 border-t border-slate-50 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400" suppressHydrationWarning>
                          {formatDate(enq.created_at)}
                        </span>
                        <button
                          onClick={async () => {
                            try {
                              const detailed = await api.getEnquiry(enq.id);
                              setSelectedEnquiry(detailed);
                              setIsEnquiryModalOpen(true);
                            } catch (err) {
                              setLoadError(
                                getApiErrorMessage(err, "Failed to load enquiry details")
                              );
                            }
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-[#eeebff] hover:bg-[#e4e0ff] rounded-lg"
                        >
                          <Sparkles className="w-3 h-3 text-indigo-600" />
                          <span>AI Reply</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: INVENTORY */}
            {currentTab === "inventory" && (
              <div className="p-6 bg-white border border-slate-100 rounded-2xl shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Product Catalog & Inventory</h2>
                    <p className="text-xs text-slate-400">Real-time stock quantities and minimum threshold alerts</p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedProductForAdjust(null);
                      setIsProductModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Product
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/60 border-b border-slate-100 text-slate-400 font-semibold text-[10px] uppercase">
                      <tr>
                        <th className="py-2.5 px-4">Product Name</th>
                        <th className="py-2.5 px-4">SKU</th>
                        <th className="py-2.5 px-4">Price</th>
                        <th className="py-2.5 px-4">Stock</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-[11px]">
                            {filteredProducts.map((p) => {
                              const isLow = p.stock_quantity <= (p.min_stock_level ?? 5);
                        return (
                          <tr key={p.id} className="hover:bg-slate-50/50">
                            <td className="py-3 px-4 font-bold text-slate-900">{p.name}</td>
                            <td className="py-3 px-4 text-slate-500">{p.sku || "—"}</td>
                            <td
                              className="py-3 px-4 font-semibold text-slate-900"
                              suppressHydrationWarning
                            >
                              {currencySymbol}{formatNumber(p.selling_price)}
                            </td>
                            <td className="py-3 px-4 font-black text-slate-900">
                              {p.stock_quantity} units
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 text-[9px] font-bold rounded-md ${
                                  isLow
                                    ? "bg-rose-50 text-rose-600 border border-rose-200"
                                    : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                }`}
                              >
                                {isLow ? "Low Stock" : "In Stock"}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <button
                                onClick={() => {
                                  setSelectedProductForAdjust(p);
                                  setIsProductModalOpen(true);
                                }}
                                className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                              >
                                <ArrowUpDown className="w-3.5 h-3.5" />
                                Update Stock
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: ORDERS */}
            {currentTab === "orders" && (
              <div className="p-6 bg-white border border-slate-100 rounded-2xl shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Customer Orders</h2>
                    <p className="text-xs text-slate-400">Order management with atomic inventory transactions</p>
                  </div>
                  <button
                    onClick={() => {
                      setPrefilledCustomer(undefined);
                      setPrefilledEnquiryId(undefined);
                      setIsOrderModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create Order
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/60 border-b border-slate-100 text-slate-400 font-semibold text-[10px] uppercase">
                      <tr>
                        <th className="py-2.5 px-4">Order #</th>
                        <th className="py-2.5 px-4">Customer</th>
                        <th className="py-2.5 px-4">Total</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4">Date</th>
                        <th className="py-2.5 px-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-[11px]">
                      {filteredOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 font-bold text-slate-900">{o.order_number}</td>
                          <td className="py-3 px-4 text-slate-700">{o.customer?.name || "Counter Customer"}</td>
                          <td
                            className="py-3 px-4 font-bold text-slate-900"
                            suppressHydrationWarning
                          >
                            {currencySymbol}{formatNumber(o.total)}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 text-[9px] font-bold rounded-md uppercase ${
                                o.status === "confirmed"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-400" suppressHydrationWarning>
                            {formatDate(o.created_at)}
                          </td>
                          <td className="py-3 px-4">
                            {o.status === "draft" ? (
                              <button
                                onClick={async () => {
                                  try {
                                    await api.confirmOrder(o.id);
                                    await loadData();
                                  } catch (err) {
                                    await loadData();
                                    setLoadError(
                                      getApiErrorMessage(err, "Failed to confirm order")
                                    );
                                  }
                                }}
                                className="flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Confirm & Deduct Stock
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  setSelectedInvoice(null);
                                  setIsInvoiceModalOpen(true);
                                }}
                                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                              >
                                + Invoice
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: INVOICES */}
            {currentTab === "invoices" && (
              <div className="p-6 bg-white border border-slate-100 rounded-2xl shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Tax Invoices & Billing</h2>
                    <p className="text-xs text-slate-400">GST billing, payments and instant PDF download</p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedInvoice(null);
                      setIsInvoiceModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Generate Invoice
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/60 border-b border-slate-100 text-slate-400 font-semibold text-[10px] uppercase">
                      <tr>
                        <th className="py-2.5 px-4">Invoice #</th>
                        <th className="py-2.5 px-4">Customer</th>
                        <th className="py-2.5 px-4">Total</th>
                        <th className="py-2.5 px-4">Paid</th>
                        <th className="py-2.5 px-4">Balance</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-[11px]">
                      {filteredInvoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 font-bold text-slate-900">{inv.invoice_number}</td>
                          <td className="py-3 px-4 text-slate-700">{inv.customer?.name || "Counter Customer"}</td>
                          <td
                            className="py-3 px-4 font-bold text-slate-900"
                            suppressHydrationWarning
                          >
                            {currencySymbol}{formatNumber(inv.total)}
                          </td>
                          <td
                            className="py-3 px-4 font-semibold text-emerald-600"
                            suppressHydrationWarning
                          >
                            {currencySymbol}{formatNumber(inv.amount_paid)}
                          </td>
                          <td
                            className="py-3 px-4 font-bold text-rose-600"
                            suppressHydrationWarning
                          >
                            {currencySymbol}{formatNumber(inv.balance_due)}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 text-[9px] font-bold rounded-md uppercase ${
                                inv.status === "paid"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {inv.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 flex items-center gap-2">
                            <button
                              onClick={() => {
                                setSelectedInvoice(inv);
                                setIsInvoiceModalOpen(true);
                              }}
                              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                            >
                              Pay
                            </button>
                            <button
                              onClick={async () => {
                                try {
                                  const blob = await api.downloadInvoicePdf(inv.id);
                                  const url = URL.createObjectURL(blob);
                                  const link = document.createElement("a");
                                  link.href = url;
                                  link.download = `${inv.invoice_number || "invoice"}.pdf`;
                                  document.body.appendChild(link);
                                  link.click();
                                  link.remove();
                                  URL.revokeObjectURL(url);
                                } catch (err) {
                                  setLoadError(getApiErrorMessage(err, "Failed to download invoice PDF"));
                                }
                              }}
                              className="p-1 text-slate-400 hover:text-indigo-600"
                              title="Download PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Interactive Modals (mounted on demand so forms always start fresh) */}
      {isCustomerModalOpen && (
        <CustomerModal
          isOpen={isCustomerModalOpen}
          onClose={() => setIsCustomerModalOpen(false)}
          onSuccess={loadData}
        />
      )}

      {isProductModalOpen && (
        <ProductModal
          isOpen={isProductModalOpen}
          onClose={() => {
            setIsProductModalOpen(false);
            setSelectedProductForAdjust(null);
          }}
          onSuccess={loadData}
          categories={categories}
          selectedProduct={selectedProductForAdjust}
        />
      )}

      {isEnquiryModalOpen && (
        <EnquiryModal
          isOpen={isEnquiryModalOpen}
          onClose={() => {
            setIsEnquiryModalOpen(false);
            setSelectedEnquiry(null);
          }}
          onSuccess={loadData}
          customers={customers}
          selectedEnquiry={selectedEnquiry}
          onConvertToOrder={(enquiry) => {
            setPrefilledCustomer(enquiry.customer_id ?? undefined);
            setPrefilledEnquiryId(enquiry.id);
            setIsOrderModalOpen(true);
          }}
        />
      )}

      {isOrderModalOpen && (
        <OrderModal
          isOpen={isOrderModalOpen}
          onClose={() => {
            setIsOrderModalOpen(false);
            setPrefilledCustomer(undefined);
            setPrefilledEnquiryId(undefined);
          }}
          onSuccess={loadData}
          customers={customers}
          products={products}
          prefilledCustomer={prefilledCustomer}
          prefilledEnquiryId={prefilledEnquiryId}
        />
      )}

      {isInvoiceModalOpen && (
        <InvoiceModal
          isOpen={isInvoiceModalOpen}
          onClose={() => {
            setIsInvoiceModalOpen(false);
            setSelectedInvoice(null);
          }}
          onSuccess={loadData}
          orders={orders.filter((o) => o.status === "confirmed")}
          selectedInvoice={selectedInvoice}
        />
      )}

      {isSettingsModalOpen && (
        <SettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          activeTabDefault={settingsDefaultTab}
          activeBusiness={activeBusiness}
          userName={userProfile.name}
          userEmail={userProfile.email}
          onSuccess={loadData}
        />
      )}

      <AIAssistantDrawer
        isOpen={isAIDrawerOpen}
        onClose={() => setIsAIDrawerOpen(false)}
      />
    </div>
  );
}
