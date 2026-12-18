"use client";

import React, { useState } from "react";
import { X, Settings, Building2, Key, Users, Check, Save } from "lucide-react";
import { api, getApiErrorMessage, type BusinessAccount } from "@/lib/api";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTabDefault?: "general" | "team" | "api";
  activeBusiness?: BusinessAccount | null;
  userName?: string;
  userEmail?: string;
  onSuccess?: () => void;
}

export default function SettingsModal({
  isOpen,
  onClose,
  activeTabDefault = "general",
  activeBusiness,
  userName = "",
  userEmail = "",
  onSuccess,
}: SettingsModalProps) {
  const [tab, setTab] = useState<"general" | "team" | "api">(activeTabDefault);

  // Business state initialized when modal mounts
  const [bizName, setBizName] = useState(activeBusiness?.name || "");
  const [gstNumber, setGstNumber] = useState(activeBusiness?.tax_gst_number || "");
  const [currency, setCurrency] = useState(activeBusiness?.currency || "INR");
  const [address, setAddress] = useState(activeBusiness?.address || "");

  // API state
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://your-project.supabase.co";
  const [aiModel, setAiModel] = useState(() =>
    typeof window !== "undefined"
      ? window.localStorage.getItem("preferred_ai_model") || "meta-llama/llama-3.3-70b-instruct"
      : "meta-llama/llama-3.3-70b-instruct"
  );

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.updateBusiness({
        name: bizName.trim(),
        tax_gst_number: gstNumber.trim(),
        currency,
        address: address.trim(),
      });
      if (typeof window !== "undefined") {
        window.localStorage.setItem("preferred_ai_model", aiModel);
      }
      onSuccess?.();
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        onClose();
      }, 600);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to update workspace settings."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Workspace & Settings</h2>
              <p className="text-[11px] text-slate-400">Manage business details, team & preferences</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch bar */}
        <div className="flex border-b border-slate-100 px-6 gap-6 text-xs font-semibold text-slate-500">
          <button
            type="button"
            onClick={() => setTab("general")}
            className={`py-3 border-b-2 flex items-center gap-1.5 transition-all ${
              tab === "general"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent hover:text-slate-800"
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Business Profile
          </button>
          <button
            type="button"
            onClick={() => setTab("team")}
            className={`py-3 border-b-2 flex items-center gap-1.5 transition-all ${
              tab === "team"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent hover:text-slate-800"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Team & Roles
          </button>
          <button
            type="button"
            onClick={() => setTab("api")}
            className={`py-3 border-b-2 flex items-center gap-1.5 transition-all ${
              tab === "api"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent hover:text-slate-800"
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            AI & Supabase
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs">
              {error}
            </div>
          )}

          {tab === "general" && (
            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Business Name
                </label>
                <input
                  type="text"
                  required
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    GSTIN / Tax ID
                  </label>
                  <input
                    type="text"
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Store / Registered Address
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}

          {tab === "team" && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center"
                    suppressHydrationWarning
                  >
                    {(userName || "Account")
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <span className="font-bold text-slate-800" suppressHydrationWarning>
                      {userName || "Workspace Owner"}
                    </span>
                    <span
                      className="block text-[10px] text-slate-400"
                      suppressHydrationWarning
                    >
                      {userEmail || "No email on file"}
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-indigo-100 text-indigo-700 uppercase">
                  {activeBusiness?.userRole || "Owner"}
                </span>
              </div>

              <p className="text-[11px] text-slate-400 pt-2">
                Multi-tenant role permissions: Owners and Admins have full inventory and financial billing privileges.
              </p>
            </div>
          )}

          {tab === "api" && (
            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Supabase Project URL (Read-only from env)
                </label>
                <input
                  type="text"
                  value={supabaseUrl}
                  readOnly
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-50 text-slate-500 rounded-xl font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Preferred AI Model
                </label>
                <select
                  value={aiModel}
                  onChange={(e) => setAiModel(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                >
                  <option value="meta-llama/llama-3.3-70b-instruct">
                    Llama 3.3 70B Instruct (Recommended)
                  </option>
                  <option value="anthropic/claude-3.5-sonnet">Claude 3.5 Sonnet</option>
                  <option value="google/gemini-2.0-flash">Gemini 2.0 Flash</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs disabled:opacity-60"
            >
              {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              {saving ? "Saving..." : saved ? "Saved!" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
