"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, User, Lock, ArrowRight, ShieldCheck } from "lucide-react";
import { storeSession } from "@/lib/auth";
import { api, getApiErrorMessage } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please enter both username/email and password.");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const session = await api.login(email.trim(), password);
      storeSession(session.user?.email || email.trim(), session.token, session.activeBusiness?.id);
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(getApiErrorMessage(err, "Sign in failed. Please check your credentials."));
      setIsLoading(false);
    }
  };

  const handleDemoFill = () => {
    setEmail("owner@abcelectronics.com");
    setPassword("admin123");
    setError("");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eceff4] p-4 font-sans text-slate-800">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl shadow-slate-300/40 border border-slate-200/80 animate-in fade-in duration-200">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-200 mb-3">
            <Sparkles className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">RevenuePulse AI</h1>
          <p className="text-xs text-slate-500 mt-1">Smart Analytics & SME Business Management</p>
        </div>

        {/* Card Title */}
        <div className="mb-6">
          <h2 className="text-base font-bold text-slate-900">Sign in to your account</h2>
          <p className="text-xs text-slate-500">Enter your credentials to access the business dashboard</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email or Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                placeholder="admin or owner@abcelectronics.com"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Password
              </label>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-xs font-bold text-white hover:bg-indigo-700 active:scale-[0.99] transition-all shadow-md shadow-indigo-200 disabled:opacity-60 cursor-pointer"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign In to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Fill Helper */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col items-center gap-2 text-center">
          <p className="text-[11px] text-slate-400">Quick sign in with demo account:</p>
          <button
            type="button"
            onClick={handleDemoFill}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50/70 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Fill Demo Credentials</span>
          </button>
        </div>
      </div>
    </div>
  );
}
