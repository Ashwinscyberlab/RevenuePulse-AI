"use client";

import React from "react";
import type { Customer, Enquiry, Invoice, Order } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/format";

interface AccountsRiskTableProps {
  onQuickAction?: (action: "customer" | "enquiry" | "order" | "invoice") => void;
  onViewAllCustomers?: () => void;
  customers?: Customer[];
  orders?: Order[];
  invoices?: Invoice[];
  enquiries?: Enquiry[];
  currencySymbol?: string;
}

export default function AccountsRiskTable({
  onQuickAction,
  onViewAllCustomers,
  customers = [],
  orders = [],
  invoices = [],
  enquiries = [],
  currencySymbol = "₹",
}: AccountsRiskTableProps) {
  const rows = customers.slice(0, 6).map((cust) => {
    const custOrders = orders.filter((o) => o.customer_id === cust.id);
    const custInvoices = invoices.filter((i) => i.customer_id === cust.id);
    const custEnquiries = enquiries.filter((e) => e.customer_id === cust.id);

    const paidInvoiceTotal = custInvoices.reduce(
      (s, i) => s + Number(i.amount_paid || 0),
      0
    );
    const confirmedOrderTotal = custOrders
      .filter((o) => o.status === "confirmed" || o.status === "completed")
      .reduce((s, o) => s + Number(o.total || 0), 0);
    const totalSpent =
      custInvoices.length > 0 ? Math.max(paidInvoiceTotal, 0) : confirmedOrderTotal;
    const balanceDue = custInvoices.reduce((s, i) => s + Number(i.balance_due || 0), 0);
    const openEnquiries = custEnquiries.filter(
      (e) => e.status === "new" || e.status === "in_progress"
    ).length;

    let healthScore = 88;
    let scoreColor: "red" | "orange" | "cyan" | "green" = "green";
    let riskFactor = "Healthy";
    let riskColor = "text-emerald-600 font-medium";

    if (balanceDue > 0) {
      healthScore = 45;
      scoreColor = "orange";
      riskFactor = `Due ${currencySymbol}${formatNumber(balanceDue)}`;
      riskColor = "text-orange-500 font-bold";
    } else if (openEnquiries > 0) {
      healthScore = 72;
      scoreColor = "cyan";
      riskFactor = `${openEnquiries} Open Enquiry`;
      riskColor = "text-amber-600 font-medium";
    } else if (custOrders.length === 0) {
      healthScore = 60;
      scoreColor = "cyan";
      riskFactor = "No Orders Yet";
      riskColor = "text-slate-500 font-medium";
    }

    const trendColor =
      scoreColor === "green"
        ? "#10b981"
        : scoreColor === "orange"
          ? "#f97316"
          : "#06b6d4";
    const trendPath =
      scoreColor === "green"
        ? "M0,20 Q15,14 30,8 T60,4"
        : scoreColor === "orange"
          ? "M0,14 Q15,6 30,12 T60,10"
          : "M0,18 Q15,10 30,14 T60,8";

    const activityDate =
      custOrders[0]?.created_at ||
      custEnquiries[0]?.created_at ||
      cust.updated_at ||
      cust.created_at;

    const engagement = Math.min(
      100,
      Math.max(15, custOrders.length * 30 + custEnquiries.length * 20)
    );

    return {
      id: cust.id,
      name: cust.name,
      healthScore,
      scoreColor,
      trendColor,
      trendPath,
      lastActive: activityDate ? formatDate(activityDate) : "Active",
      engagement,
      totalSpent,
      riskFactor,
      riskColor,
    };
  });

  const getBadgeStyle = (color: string) => {
    switch (color) {
      case "red":
        return "bg-rose-50 text-rose-600 border border-rose-200";
      case "orange":
        return "bg-orange-50 text-orange-600 border border-orange-200";
      case "cyan":
        return "bg-cyan-50 text-cyan-700 border border-cyan-200";
      case "green":
        return "bg-emerald-50 text-emerald-700 border border-emerald-200";
      default:
        return "bg-slate-50 text-slate-700";
    }
  };

  return (
    <div className="p-5 bg-white border border-slate-100 rounded-2xl shadow-xs overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-bold text-slate-900">Customer Accounts Overview</span>
        <button
          type="button"
          onClick={() => (onViewAllCustomers ? onViewAllCustomers() : onQuickAction?.("customer"))}
          className="text-[10px] font-semibold text-slate-400 hover:text-indigo-600 transition-colors"
        >
          View all
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-[10px] uppercase font-bold text-slate-400">
              <th className="pb-3 px-3">Customer</th>
              <th className="pb-3 px-3">Health Score</th>
              <th className="pb-3 px-3">Trend</th>
              <th className="pb-3 px-3">Last Activity</th>
              <th className="pb-3 px-3">Engagement</th>
              <th className="pb-3 px-3">Total Spend</th>
              <th className="pb-3 px-3">Status / Follow-up</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 text-center text-xs text-slate-400">
                  No customers recorded yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-3 px-3 font-semibold text-slate-800 text-[11px]">
                    {row.name}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-md ${getBadgeStyle(
                        row.scoreColor
                      )}`}
                    >
                      {row.healthScore}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <svg className="w-14 h-5 overflow-visible" viewBox="0 0 60 20">
                      <path
                        d={row.trendPath}
                        fill="none"
                        stroke={row.trendColor}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </td>
                  <td className="py-3 px-3 text-slate-500 text-[11px]" suppressHydrationWarning>
                    {row.lastActive}
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2 max-w-[120px]">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full"
                          style={{ width: `${row.engagement}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-medium text-slate-500 w-8">
                        {row.engagement}%
                      </span>
                    </div>
                  </td>
                  <td
                    className="py-3 px-3 font-semibold text-slate-800 text-[11px]"
                    suppressHydrationWarning
                  >
                    {currencySymbol}
                    {formatNumber(row.totalSpent)}
                  </td>
                  <td className="py-3 px-3 text-[11px]">
                    <span className={row.riskColor}>{row.riskFactor}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
