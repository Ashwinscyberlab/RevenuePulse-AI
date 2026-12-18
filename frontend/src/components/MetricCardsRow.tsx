// Premium KPI Cards
"use client";

import React from "react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { formatNumber } from "@/lib/format";

interface MetricCardsRowProps {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  pendingOrders: number;
  outstandingPayments: number;
  lowStockCount: number;
  currencySymbol?: string;
}

export default function MetricCardsRow({
  totalRevenue,
  totalOrders,
  totalCustomers,
  pendingOrders,
  outstandingPayments,
  lowStockCount,
  currencySymbol = "₹",
}: MetricCardsRowProps) {
  const card = (
    title: string,
    value: string,
    subtitle: string,
    isPositive: boolean,
    badge?: React.ReactNode
  ) => (
    <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-xs flex flex-col justify-between overflow-hidden">
      <div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-800">{title}</span>
          {badge}
        </div>
        <div className="text-xl font-extrabold text-slate-900 mt-1" suppressHydrationWarning>
          {value}
        </div>
        <div
          className={`flex items-center gap-1 text-[10px] font-semibold mt-0.5 ${
            isPositive ? "text-emerald-600" : "text-rose-600"
          }`}
        >
          {isPositive ? (
            <ArrowUpRight className="w-3 h-3" />
          ) : (
            <ArrowDownRight className="w-3 h-3" />
          )}
          <span>{subtitle}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
      {card(
        "Total Revenue",
        `${currencySymbol}${formatNumber(totalRevenue)}`,
        "Collected from invoices",
        true,
        <span className="flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 bg-emerald-50 rounded-full border border-emerald-200">
          Live
        </span>
      )}
      {card(
        "Total Orders",
        formatNumber(totalOrders),
        "Recorded orders",
        true
      )}
      {card(
        "Total Customers",
        formatNumber(totalCustomers),
        "Active client profiles",
        true
      )}
      {card(
        "Pending Orders",
        formatNumber(pendingOrders),
        pendingOrders > 0 ? "Needs confirmation" : "All orders processed",
        pendingOrders === 0
      )}
      {card(
        "Outstanding Payments",
        `${currencySymbol}${formatNumber(outstandingPayments)}`,
        outstandingPayments > 0 ? "Awaiting settlement" : "All invoices settled",
        outstandingPayments === 0
      )}
      {card(
        "Low Stock Products",
        formatNumber(lowStockCount),
        lowStockCount > 0 ? "Below minimum level" : "Inventory healthy",
        lowStockCount === 0
      )}
    </div>
  );
}
