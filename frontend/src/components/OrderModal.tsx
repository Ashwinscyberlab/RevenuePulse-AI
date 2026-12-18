"use client";

import React, { useState, useEffect } from "react";
import { X, ShoppingBag, Plus, Trash2, CheckCircle2, Loader2 } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import type { Customer, Order, OrderInput, OrderItemInput, Product } from "@/lib/api";
import { formatNumber } from "@/lib/format";

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  customers: Customer[];
  products: Product[];
  prefilledCustomer?: string;
  prefilledEnquiryId?: string;
}

export default function OrderModal({
  isOpen,
  onClose,
  onSuccess,
  customers,
  products,
  prefilledCustomer,
  prefilledEnquiryId,
}: OrderModalProps) {
  const [customerId, setCustomerId] = useState(prefilledCustomer || "");
  const [discount, setDiscount] = useState("0");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<OrderItemInput[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [savedDraftId, setSavedDraftId] = useState<string | null>(null);

  useEffect(() => {
    if (items.length === 0 && products.length > 0) {
      const p = products[0];
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time default row for the empty form
      setItems([
        {
          product_id: p.id,
          product_name: p.name,
          quantity: 1,
          unit_price: p.selling_price,
        },
      ]);
    }
    if (prefilledCustomer) setCustomerId(prefilledCustomer);
  }, [prefilledCustomer, items.length, products, isOpen]);

  if (!isOpen) return null;

  const addItemRow = () => {
    if (products.length === 0) return;
    const p = products[0];
    setItems((prev) => [
      ...prev,
      {
        product_id: p.id,
        product_name: p.name,
        quantity: 1,
        unit_price: p.selling_price,
      },
    ]);
  };

  const removeItemRow = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateItemProduct = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = {
        product_id: prod.id,
        product_name: prod.name,
        quantity: copy[index]?.quantity || 1,
        unit_price: prod.selling_price,
      };
      return copy;
    });
  };

  const updateItemQty = (index: number, qty: number) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        quantity: Math.max(1, qty),
      };
      return copy;
    });
  };

  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  const discountVal = Math.min(parseFloat(discount) || 0, subtotal);
  const taxable = Math.max(0, subtotal - discountVal);
  const tax = Math.round(((taxable * 18) / 100) * 100) / 100;
  const grandTotal = taxable + tax;

  const handleCreateOrder = async (confirmImmediately = false) => {
    if (items.length === 0) return setError("Please add at least one product item");

    if (confirmImmediately) {
      for (const item of items) {
        const prod = products.find((p) => p.id === item.product_id);
        if (prod && item.quantity > prod.stock_quantity) {
          setError(
            `Insufficient stock for ${prod.name}: requested ${item.quantity}, available ${prod.stock_quantity}.`
          );
          return;
        }
      }
    }

    setError("");
    setLoading(true);

    try {
      const input: OrderInput = {
        customer_id: customerId || undefined,
        enquiry_id: prefilledEnquiryId || undefined,
        items,
        discount: discountVal,
        tax_rate: 18,
        notes: notes || undefined,
      };
      const order: Order = await api.createOrder(input);

      if (confirmImmediately && order.id) {
        try {
          await api.confirmOrder(order.id);
        } catch (confirmErr) {
          setSavedDraftId(order.id);
          setError(
            `${order.order_number || "Order"} was saved as draft, but stock could not be confirmed: ${getApiErrorMessage(
              confirmErr,
              "confirmation failed"
            )}`
          );
          onSuccess();
          return;
        }
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to create order"));
    } finally {
      setLoading(false);
    }
  };

  const handleRetryConfirmation = async () => {
    if (!savedDraftId) return;
    setError("");
    setLoading(true);
    try {
      await api.confirmOrder(savedDraftId);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to confirm draft order"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-800">Create New Customer Order</h2>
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

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Customer *
            </label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            >
              <option value="">Walk-in / Cash Customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.phone ? `(${c.phone})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-700">Order Items</label>
              <button
                type="button"
                onClick={addItemRow}
                className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Item
              </button>
            </div>

            <div className="space-y-2">
              {items.map((item, idx) => {
                const prod = products.find((p) => p.id === item.product_id);
                return (
                  <div
                    key={idx}
                    className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl"
                  >
                    <div className="flex-1 min-w-0">
                      <select
                        value={item.product_id}
                        onChange={(e) => updateItemProduct(idx, e.target.value)}
                        className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (Stock: {p.stock_quantity}) — ₹{formatNumber(p.selling_price)}
                          </option>
                        ))}
                      </select>
                      {prod && prod.stock_quantity < item.quantity && (
                        <p className="text-[10px] text-rose-600 font-medium mt-0.5">
                          ⚠️ Requested quantity exceeds current stock ({prod.stock_quantity})
                        </p>
                      )}
                    </div>

                    <div className="w-20">
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateItemQty(idx, parseInt(e.target.value, 10) || 1)}
                        className="w-full px-2 py-1.5 text-xs text-center bg-white border border-slate-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div
                      className="w-24 text-right font-semibold text-xs text-slate-800"
                      suppressHydrationWarning
                    >
                      ₹{formatNumber(item.quantity * item.unit_price)}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItemRow(idx)}
                      disabled={items.length === 1}
                      className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Discount (₹)
              </label>
              <input
                type="number"
                min="0"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Order Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Priority courier delivery"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
          </div>

          {/* Totals Box */}
          <div className="p-3.5 bg-slate-900 text-white rounded-xl space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-300">
              <span>Items Subtotal:</span>
              <span suppressHydrationWarning>₹{formatNumber(subtotal)}</span>
            </div>
            {discountVal > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount Applied:</span>
                <span suppressHydrationWarning>-₹{formatNumber(discountVal)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-300">
              <span>GST (18%):</span>
              <span suppressHydrationWarning>₹{formatNumber(tax)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-slate-800 text-white">
              <span>Final Grand Total:</span>
              <span className="text-cyan-400" suppressHydrationWarning>
                ₹{formatNumber(grandTotal)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between p-4 border-t border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-60"
          >
            {savedDraftId ? "Close" : "Cancel"}
          </button>

          {savedDraftId ? (
            <button
              type="button"
              disabled={loading}
              onClick={handleRetryConfirmation}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm disabled:opacity-60"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <CheckCircle2 className="w-3.5 h-3.5" />
              Retry Confirmation
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleCreateOrder(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg disabled:opacity-60"
              >
                Save as Draft
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleCreateOrder(true)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm shadow-indigo-500/20 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <CheckCircle2 className="w-3.5 h-3.5" />
                Confirm & Deduct Stock
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
