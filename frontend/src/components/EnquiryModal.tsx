"use client";

import React, { useState } from "react";
import { X, MessageSquarePlus, Sparkles, Send, ShoppingCart, Loader2 } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import type { Customer, Enquiry, EnquiryMessage } from "@/lib/api";

interface EnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  customers: Customer[];
  selectedEnquiry?: Enquiry | null;
  onConvertToOrder?: (enquiry: Enquiry) => void;
}

export default function EnquiryModal({
  isOpen,
  onClose,
  onSuccess,
  customers,
  selectedEnquiry,
  onConvertToOrder,
}: EnquiryModalProps) {
  // Create mode state
  const [customerId, setCustomerId] = useState("");
  const [title, setTitle] = useState("");
  const [initialMessage, setInitialMessage] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");

  // AI & Reply state
  const [replyText, setReplyText] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiGeneratedText, setAiGeneratedText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const isViewMode = selectedEnquiry != null;
  const messages: EnquiryMessage[] = selectedEnquiry?.messages ?? [];
  const enquiryContact = selectedEnquiry?.customer_contact;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError("Enquiry title is required");

    setError("");
    setLoading(true);

    try {
      const selectedCustomer = customers.find((c) => c.id === customerId);
      await api.createEnquiry({
        customer_id: customerId || undefined,
        customer_name: selectedCustomer?.name,
        customer_contact: selectedCustomer?.phone || selectedCustomer?.email,
        title,
        priority,
        initial_message: initialMessage || undefined,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to create enquiry"));
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAIReply = async () => {
    setError("");
    setAiGenerating(true);
    try {
      const query =
        selectedEnquiry?.messages?.[0]?.message ||
        selectedEnquiry?.title ||
        "Inquiring about laptop and wireless mouse pricing and availability.";

      const res = await api.aiGenerateReply(query, selectedEnquiry?.id);
      setAiGeneratedText(res.suggestedReply);
      setReplyText(res.suggestedReply);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to generate AI suggestion"));
    } finally {
      setAiGenerating(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedEnquiry) return;
    setLoading(true);
    try {
      await api.addEnquiryMessage(selectedEnquiry.id, {
        message: replyText,
        sender_type: "business",
        is_ai_generated: Boolean(aiGeneratedText && replyText === aiGeneratedText),
      });
      setReplyText("");
      setAiGeneratedText("");
      onSuccess();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to send message"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-800">
              {isViewMode ? `Enquiry #${selectedEnquiry?.id?.slice(0, 8)}` : "Record Customer Enquiry"}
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
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">
                  {selectedEnquiry?.customer?.name || selectedEnquiry?.customer_name || "Counter Customer"}
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {selectedEnquiry?.status}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{selectedEnquiry?.title}</h3>
                {enquiryContact && (
                  <p className="text-xs text-slate-500">Contact: {enquiryContact}</p>
                )}
            </div>

            {/* Conversation Log */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Conversation History
              </h4>
              {messages.length > 0 ? (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-xl text-xs max-w-[85%] ${
                      m.sender_type === "customer"
                        ? "bg-slate-100 text-slate-800 mr-auto"
                        : "bg-indigo-600 text-white ml-auto"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold mb-1 opacity-80">
                      <span>{m.sender_type === "customer" ? "Customer" : "Shop Response"}</span>
                      {m.is_ai_generated && (
                        <span className="text-[10px] bg-cyan-400/30 px-1.5 py-0.2 rounded text-cyan-200">
                          AI Assisted
                        </span>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap">{m.message}</p>
                  </div>
                ))
              ) : (
                <div className="p-3 text-xs text-slate-500 italic bg-slate-50 rounded-lg border border-slate-100">
                  No conversation messages recorded yet.
                </div>
              )}
            </div>

            {/* AI Suggestion Generator */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  AI Suggested Response
                </label>
                <button
                  type="button"
                  onClick={handleGenerateAIReply}
                  disabled={aiGenerating}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200/60 disabled:opacity-60"
                >
                  {aiGenerating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {aiGenerating ? "Checking Stock & Drafting..." : "Generate with AI"}
                </button>
              </div>

              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Click 'Generate with AI' or type custom reply to customer..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              {onConvertToOrder && selectedEnquiry?.status !== "converted" ? (
                <button
                  type="button"
                  onClick={() => {
                    const enq = selectedEnquiry;
                    if (enq && onConvertToOrder) onConvertToOrder(enq);
                    onClose();
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  Convert to Order
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={loading || !replyText.trim()}
                  onClick={handleSendReply}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <Send className="w-3.5 h-3.5" />
                  Send & Mark Responded
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreate} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Customer (Optional)
              </label>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              >
                <option value="">Walk-in / New Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Enquiry Title / Summary *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Inquiring about 5 ProBook laptops for office"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as "low" | "medium" | "high" | "urgent")}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Customer Message / WhatsApp Query
              </label>
              <textarea
                rows={3}
                value={initialMessage}
                onChange={(e) => setInitialMessage(e.target.value)}
                placeholder="Paste the customer's text or request message here..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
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
                Save Enquiry
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
