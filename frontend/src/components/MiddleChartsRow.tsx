"use client";

import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { formatNumber } from "@/lib/format";
import type { Enquiry, Invoice, Order, Product, ProductCategory } from "@/lib/api";

interface MiddleChartsRowProps {
  totalRevenue: number;
  products?: Product[];
  categories?: ProductCategory[];
  enquiries?: Enquiry[];
  orders?: Order[];
  invoices?: Invoice[];
  currencySymbol?: string;
}

const CHART_COLORS = ["#6366f1", "#818cf8", "#2dd4bf", "#38bdf8", "#a855f7"];

export default function MiddleChartsRow({
  totalRevenue,
  products = [],
  categories = [],
  enquiries = [],
  orders = [],
  invoices = [],
  currencySymbol = "₹",
}: MiddleChartsRowProps) {
  // 1. Inventory Value / Catalog Breakdown by Category
  const categoryTotals = new Map<string, number>();
  for (const prod of products) {
    const catName =
      prod.category?.name ||
      categories.find((c) => c.id === prod.category_id)?.name ||
      "General";
    const value = Number(prod.selling_price || 0) * Math.max(1, Number(prod.stock_quantity || 0));
    categoryTotals.set(catName, (categoryTotals.get(catName) || 0) + value);
  }

  const totalCatalogValue = Array.from(categoryTotals.values()).reduce((s, v) => s + v, 0);
  const pieData =
    categoryTotals.size > 0
      ? Array.from(categoryTotals.entries()).map(([name, value], idx) => ({
          name,
          value,
          color: CHART_COLORS[idx % CHART_COLORS.length],
          percent:
            totalCatalogValue > 0 ? `${((value / totalCatalogValue) * 100).toFixed(1)}%` : "0%",
        }))
      : [{ name: "No Products", value: 1, color: "#e2e8f0", percent: "0%" }];

  // 2. Live Operations Conversion Funnel
  const totalEnquiries = enquiries.length;
  const respondedEnquiries = enquiries.filter(
    (e) => e.status === "responded" || e.status === "converted" || e.status === "in_progress"
  ).length;
  const totalOrdersCount = orders.length;
  const paidInvoicesCount = invoices.filter(
    (i) => i.status === "paid" || i.status === "partially_paid"
  ).length;

  const baseCount = Math.max(totalEnquiries, totalOrdersCount, 1);
  const conversionRate =
    totalEnquiries > 0
      ? ((totalOrdersCount / totalEnquiries) * 100).toFixed(1)
      : totalOrdersCount > 0
        ? "100.0"
        : "0.0";

  // 3. Live Business Health Metrics
  const stockHealth =
    products.length > 0
      ? Math.round(
          (products.filter((p) => p.stock_quantity > (p.min_stock_level ?? 5)).length /
            products.length) *
            100
        )
      : 100;
  const fulfillmentHealth =
    orders.length > 0
      ? Math.round(
          (orders.filter((o) => o.status === "confirmed" || o.status === "completed").length /
            orders.length) *
            100
        )
      : 100;
  const collectionHealth =
    invoices.length > 0
      ? Math.round((paidInvoicesCount / invoices.length) * 100)
      : 100;
  const enquiryHealth =
    enquiries.length > 0
      ? Math.round((respondedEnquiries / enquiries.length) * 100)
      : 100;
  const overallHealth = Math.round(
    (stockHealth + fulfillmentHealth + collectionHealth + enquiryHealth) / 4
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
      {/* 1. Stock & Catalog Value by Category (Donut Chart) */}
      <div className="lg:col-span-4 p-5 bg-white border border-slate-100 rounded-2xl shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-900">Catalog Value by Category</span>
          <span className="text-[10px] font-medium text-slate-400">Live Stock</span>
        </div>

        <div className="flex items-center justify-between gap-2 my-auto">
          <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={44}
                  outerRadius={62}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
              <span
                className="text-[12px] font-extrabold text-slate-900 truncate max-w-full"
                suppressHydrationWarning
              >
                {currencySymbol}
                {formatNumber(totalRevenue)}
              </span>
              <span className="text-[9px] text-slate-400 font-medium">Collected</span>
            </div>
          </div>

          <div className="space-y-2 flex-1 pl-2 text-[11px] min-w-0">
            {pieData.slice(0, 4).map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5 truncate max-w-[110px]">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-slate-700 font-medium truncate">{item.name}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-slate-900 font-bold" suppressHydrationWarning>
                    {currencySymbol}
                    {formatNumber(item.value)}
                  </span>
                  <span className="text-[10px] text-slate-400 w-9 text-right font-medium">
                    {item.percent}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Sales & Enquiry Funnel */}
      <div className="lg:col-span-5 p-5 bg-white border border-slate-100 rounded-2xl shadow-xs flex flex-col justify-between">
        <div className="flex items-start justify-between pb-3">
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 font-semibold block">1. Enquiries</span>
            <div className="text-sm font-extrabold text-slate-900">{totalEnquiries}</div>
            <span className="text-[10px] text-slate-400">100%</span>
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 font-semibold block">2. Responded</span>
            <div className="text-sm font-extrabold text-slate-900">{respondedEnquiries}</div>
            <span className="text-[10px] text-slate-400">
              {Math.round((respondedEnquiries / baseCount) * 100)}%
            </span>
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 font-semibold block">3. Orders</span>
            <div className="text-sm font-extrabold text-slate-900">{totalOrdersCount}</div>
            <span className="text-[10px] text-slate-400">
              {Math.round((totalOrdersCount / baseCount) * 100)}%
            </span>
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 font-semibold block">4. Paid</span>
            <div className="text-sm font-extrabold text-slate-900">{paidInvoicesCount}</div>
            <span className="text-[10px] text-slate-400">
              {totalOrdersCount > 0
                ? `${Math.round((paidInvoicesCount / totalOrdersCount) * 100)}%`
                : "0%"}
            </span>
          </div>
        </div>

        <div className="relative h-16 w-full my-auto flex items-center">
          <svg className="w-full h-16" viewBox="0 0 360 60" preserveAspectRatio="none">
            <defs>
              <linearGradient id="funnelGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.8" />
                <stop offset="35%" stopColor="#3b82f6" stopOpacity="0.75" />
                <stop offset="70%" stopColor="#06b6d4" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.65" />
              </linearGradient>
            </defs>
            <path
              d="M0,5 C80,5 120,24 200,26 C260,27 300,28 360,29 L360,33 C300,34 260,35 200,36 C120,38 80,55 0,55 Z"
              fill="url(#funnelGrad)"
            />
          </svg>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-50 text-[11px]">
          <span className="text-slate-500 font-medium">Enquiry-to-Order Ratio</span>
          <span className="font-extrabold text-emerald-600">{conversionRate}%</span>
        </div>
      </div>

      {/* 3. Business Health Hexagon Radar */}
      <div className="lg:col-span-3 p-5 bg-white border border-slate-100 rounded-2xl shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-bold text-slate-900">Operations Health</span>
        </div>

        <div className="relative flex items-center justify-center my-2">
          <svg className="w-32 h-28" viewBox="0 0 160 140">
            <defs>
              <linearGradient id="hexGradTop" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#818cf8" />
              </linearGradient>
              <linearGradient id="hexGradRight" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
              <linearGradient id="hexGradBottom" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
            </defs>

            <polygon points="80,10 130,38 105,70 55,70 30,38" fill="url(#hexGradTop)" />
            <polygon points="130,38 150,70 130,102 105,70" fill="url(#hexGradRight)" />
            <polygon points="130,102 80,130 30,102 55,70 105,70" fill="url(#hexGradBottom)" />
            <polygon points="30,38 55,70 30,102 10,70" fill="#4f46e5" />

            <circle cx="80" cy="70" r="26" fill="#ffffff" />
            <text x="80" y="72" textAnchor="middle" fontSize="16" fontWeight="bold" fill="#0f172a">
              {overallHealth}
            </text>
            <text x="80" y="83" textAnchor="middle" fontSize="7" fill="#64748b" fontWeight="600">
              Overall Health
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] pt-1">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-slate-600">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              Stock
            </span>
            <span className="font-bold text-slate-800">{stockHealth}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-slate-600">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              Orders
            </span>
            <span className="font-bold text-slate-800">{fulfillmentHealth}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-slate-600">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
              Billing
            </span>
            <span className="font-bold text-slate-800">{collectionHealth}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-slate-600">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Replies
            </span>
            <span className="font-bold text-slate-800">{enquiryHealth}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
