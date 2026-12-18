"use client";

import React from "react";
import { Sparkles, ArrowRight } from "lucide-react";
import { formatDate, formatNumber } from "@/lib/format";
import type { Customer, Enquiry, Invoice, Order, Product } from "@/lib/api";

interface BottomWidgetsRowProps {
  onOpenAIAssistant: () => void;
  onViewAllActivity?: () => void;
  products?: Product[];
  orders?: Order[];
  enquiries?: Enquiry[];
  invoices?: Invoice[];
  customers?: Customer[];
  lowStockCount?: number;
  currencySymbol?: string;
}

export default function BottomWidgetsRow({
  onOpenAIAssistant,
  onViewAllActivity,
  products = [],
  orders = [],
  enquiries = [],
  invoices = [],
  customers = [],
  lowStockCount = 0,
  currencySymbol = "₹",
}: BottomWidgetsRowProps) {
  // 1. Top Products by inventory stock level
  const maxStock = Math.max(...products.map((p) => p.stock_quantity || 0), 1);
  const topProducts = [...products]
    .sort((a, b) => b.stock_quantity * b.selling_price - a.stock_quantity * a.selling_price)
    .slice(0, 5);

  // 2. Operational Mix Bubble Breakdown
  const totalEntities = Math.max(
    products.length + orders.length + enquiries.length + invoices.length + customers.length,
    1
  );
  const stockShare = Math.round((products.length / totalEntities) * 100);
  const customerShare = Math.round((customers.length / totalEntities) * 100);
  const enquiryShare = Math.round((enquiries.length / totalEntities) * 100);
  const orderShare = Math.max(0, 100 - stockShare - customerShare - enquiryShare);

  // 3. Recent Business Activity (orders + enquiries + invoices)
  const activityItems = [
    ...orders.map((o) => ({
      id: `ord-${o.id}`,
      title: o.order_number,
      detail: `${o.customer?.name || "Counter Customer"} • ${currencySymbol}${formatNumber(o.total)}`,
      date: o.created_at,
    })),
    ...enquiries.map((e) => ({
      id: `enq-${e.id}`,
      title: e.customer?.name || e.customer_name || "Customer Enquiry",
      detail: e.title,
      date: e.created_at,
    })),
    ...invoices.map((inv) => ({
      id: `inv-${inv.id}`,
      title: inv.invoice_number,
      detail: `Invoice ${inv.status} • ${currencySymbol}${formatNumber(inv.total)}`,
      date: inv.created_at,
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 4);

  const aiInsightText =
    lowStockCount > 0
      ? `${lowStockCount} product${lowStockCount > 1 ? "s are" : " is"} below minimum stock threshold. Review restocking plan.`
      : orders.length > 0
        ? `Tracking ${products.length} products and ${orders.length} orders across ${customers.length} customers.`
        : "Ask BizMind AI to check inventory, revenue summaries, or draft customer replies.";

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3.5">
      {/* 1. Top Inventory Items */}
      <div className="lg:col-span-3 p-5 bg-white border border-slate-100 rounded-2xl shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-slate-900">Top Stocked Products</span>
          <span className="text-[10px] font-medium text-slate-400">Qty</span>
        </div>

        <div className="space-y-2.5 my-auto">
          {topProducts.length === 0 ? (
            <p className="text-[11px] text-slate-400">No products in catalog yet.</p>
          ) : (
            topProducts.map((p) => {
              const percent = Math.max(8, Math.round((p.stock_quantity / maxStock) * 100));
              return (
                <div key={p.id} className="flex items-center gap-2 text-[11px]">
                  <span className="w-24 text-slate-600 truncate font-medium" title={p.name}>
                    {p.name}
                  </span>
                  <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <span className="w-10 text-right font-bold text-slate-900 text-[10px]">
                    {p.stock_quantity}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Workspace Records Breakdown (Bubble proportions) */}
      <div className="lg:col-span-3 p-5 bg-white border border-slate-100 rounded-2xl shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-900">Workspace Breakdown</span>
        </div>

        <div className="relative flex items-center justify-center h-36 my-auto">
          <div className="absolute left-4 w-20 h-20 rounded-full bg-indigo-500/90 text-white flex flex-col items-center justify-center p-1 text-center shadow-md">
            <span className="text-xs font-black leading-none">{stockShare}%</span>
            <span className="text-[8px] font-semibold opacity-90 mt-0.5 leading-tight">
              Products
            </span>
          </div>

          <div className="absolute right-8 top-1 w-16 h-16 rounded-full bg-emerald-400 text-slate-900 flex flex-col items-center justify-center p-1 text-center shadow-sm">
            <span className="text-xs font-black leading-none">{customerShare}%</span>
            <span className="text-[7px] font-bold opacity-90 mt-0.5 leading-tight">
              Customers
            </span>
          </div>

          <div className="absolute bottom-2 right-16 w-12 h-12 rounded-full bg-blue-500 text-white flex flex-col items-center justify-center p-1 text-center shadow-xs">
            <span className="text-[11px] font-black leading-none">{enquiryShare}%</span>
            <span className="text-[6px] font-medium leading-none">Enquiries</span>
          </div>

          <div className="absolute bottom-3 right-5 w-10 h-10 rounded-full bg-purple-400 text-white flex flex-col items-center justify-center p-0.5 text-center shadow-xs">
            <span className="text-[10px] font-black leading-none">{orderShare}%</span>
            <span className="text-[6px] leading-none">Orders</span>
          </div>
        </div>
      </div>

      {/* 3. Recent Business Activity */}
      <div className="lg:col-span-3 p-5 bg-white border border-slate-100 rounded-2xl shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-slate-900">Recent Activity</span>
          <button
            type="button"
            onClick={onViewAllActivity}
            className="text-[10px] font-semibold text-slate-400 hover:text-indigo-600"
          >
            View all
          </button>
        </div>

        <div className="space-y-3 my-auto text-[11px]">
          {activityItems.length === 0 ? (
            <p className="text-[11px] text-slate-400">No recent activity yet.</p>
          ) : (
            activityItems.map((act) => (
              <div key={act.id} className="flex items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <span className="font-bold text-slate-800 block truncate">{act.title}</span>
                  <p className="text-[10px] text-slate-400 truncate" suppressHydrationWarning>
                    {act.detail}
                  </p>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0" suppressHydrationWarning>
                  {formatDate(act.date)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 4. AI Insight Feature Card */}
      <div className="lg:col-span-3 p-5 bg-[#f6f4fe] border border-indigo-100 rounded-2xl shadow-xs flex items-center justify-between overflow-hidden relative">
        <div className="space-y-2 z-10 max-w-[68%]">
          <div className="flex items-center gap-1.5 text-indigo-700">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span className="text-xs font-bold">AI Insight</span>
          </div>

          <p className="text-xs font-semibold text-slate-800 leading-snug">{aiInsightText}</p>

          <button
            type="button"
            onClick={onOpenAIAssistant}
            className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 pt-1"
          >
            <span>Ask BizMind AI</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="absolute right-2 -bottom-2 w-28 h-28 pointer-events-none">
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
            <defs>
              <linearGradient id="torusGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#818cf8" />
                <stop offset="50%" stopColor="#c084fc" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
            </defs>
            <ellipse
              cx="50"
              cy="50"
              rx="38"
              ry="24"
              fill="none"
              stroke="url(#torusGrad)"
              strokeWidth="14"
              transform="rotate(-25 50 50)"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
