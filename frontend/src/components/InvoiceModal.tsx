"use client";

import React, { useState } from "react";
import { X, Receipt, Download, CreditCard, CheckCircle, Loader2 } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import type { Invoice, Order, PaymentInput } from "@/lib/api";
import { formatNumber, formatDate } from "@/lib/format";

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  orders: Order[];
  selectedInvoice?: Invoice | null;
}

export default function InvoiceModal({
  isOpen,
  onClose,
  onSuccess,
  orders,
  selectedInvoice,
}: InvoiceModalProps) {
  const invoice = selectedInvoice;
  const isViewMode = invoice != null;

  const [orderId, setOrderId] = useState("");
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentInput["payment_method"]>("upi");
  const [transactionRef, setTransactionRef] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleCreateFromOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId) return setError("Please select an order to invoice");

    setError("");
    setLoading(true);

    try {
      await api.createInvoice({
        order_id: orderId,
        due_date: dueDate,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to generate invoice"));
    } finally {
      setLoading(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice) return;
    const amount = parseFloat(paymentAmount);
    if (!amount || amount <= 0) return setError("Enter a valid payment amount");

    setError("");
    setLoading(true);

    try {
      await api.recordPayment(invoice.id, {
        amount,
        payment_method: paymentMethod,
        transaction_ref: transactionRef || undefined,
      });
      setPaymentAmount("");
      onSuccess();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to record payment"));
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!invoice?.id) return;
    try {
      const blob = await api.downloadInvoicePdf(invoice.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${invoice.invoice_number || "invoice"}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to download invoice PDF"));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-800">
              {isViewMode ? `Tax Invoice ${invoice?.invoice_number}` : "Generate New Tax Invoice"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg">
            {error}
          </div>
        )}

        {isViewMode ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <div>
                <span className="text-xs font-semibold text-slate-500">Customer:</span>
                <p className="text-sm font-bold text-slate-900">
                  {invoice?.customer?.name || "Counter Customer"}
                </p>
                <p className="text-xs text-slate-500" suppressHydrationWarning>
                  Date: {formatDate(invoice?.created_at)}
                </p>
              </div>

              <div className="text-right">
                <span
                  className={`inline-block px-2.5 py-0.5 text-xs font-bold uppercase rounded-full ${
                    invoice?.status === "paid"
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                      : "bg-amber-100 text-amber-800 border border-amber-200"
                  }`}
                >
                  {invoice?.status}
                </span>
                <p
                  className="text-sm font-extrabold text-slate-900 mt-1"
                  suppressHydrationWarning
                >
                  ₹{formatNumber(invoice?.total)}
                </p>
              </div>
            </div>

            <div className="p-3 bg-white border border-slate-200 rounded-xl text-xs space-y-1.5">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span suppressHydrationWarning>₹{formatNumber(invoice?.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total GST (18%):</span>
                <span suppressHydrationWarning>₹{formatNumber(invoice?.tax)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Amount Paid:</span>
                <span suppressHydrationWarning>₹{formatNumber(invoice?.amount_paid)}</span>
              </div>
              <div className="flex justify-between text-rose-700 font-bold pt-1 border-t border-slate-100">
                <span>Balance Due:</span>
                <span suppressHydrationWarning>₹{formatNumber(invoice?.balance_due)}</span>
              </div>
            </div>

            {(invoice?.balance_due ?? 0) > 0 && (
              <form onSubmit={handleRecordPayment} className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  Record Customer Payment
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Payment Amount (₹)
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      max={invoice?.balance_due}
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder={`Max: ${invoice?.balance_due ?? 0}`}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Payment Mode
                    </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentInput["payment_method"])}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none"
                  >
                      <option value="upi">UPI / QR Code</option>
                      <option value="cash">Cash</option>
                      <option value="bank_transfer">Bank Transfer / NEFT</option>
                      <option value="card">Card</option>
                    </select>
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder="Transaction Reference / UPI ID (Optional)"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center justify-center gap-1.5 w-full py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm disabled:opacity-60"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <CheckCircle className="w-3.5 h-3.5" />
                  Record Payment
                </button>
              </form>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-indigo-600" />
                Download PDF Invoice
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateFromOrder} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Confirmed Customer Order *
              </label>
              <select
                value={orderId}
                required
                onChange={(e) => setOrderId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              >
                <option value="">Select an order</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.order_number} ({o.customer?.name || "Counter"}) — ₹{formatNumber(o.total)} [{o.status}]
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
              ℹ️ The invoice will automatically pull item prices, calculate 18% GST, generate the business sequence number, and create a downloadable PDF document.
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm shadow-indigo-500/20 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Generate Invoice
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
