"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  LayoutGrid,
  Users,
  MessageSquareQuote,
  Package,
  ShoppingCart,
  Receipt,
  Sparkles,
  Layers,
  Settings,
  CreditCard,
  Building2,
  MoreVertical,
  FileText,
  Check,
  Key,
  LogOut,
} from "lucide-react";

import type { BusinessAccount } from "@/lib/api";

interface DribbbleSidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  businessName?: string;
  availableBusinesses?: BusinessAccount[];
  activeBusinessId?: string;
  onSwitchBusiness?: (businessId: string) => void;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
  onOpenAIAssistant: () => void;
  onOpenSettings?: (tab?: "general" | "team" | "api") => void;
  onSignOut?: () => void;
}

export default function DribbbleSidebar({
  currentTab,
  setCurrentTab,
  businessName = "",
  availableBusinesses = [],
  activeBusinessId,
  onSwitchBusiness,
  userName = "",
  userEmail = "",
  userRole,
  isOpenMobile,
  onCloseMobile,
  onOpenAIAssistant,
  onOpenSettings,
  onSignOut,
}: DribbbleSidebarProps) {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  // Close popup menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const analyticsNav = [
    { id: "dashboard", label: "Overview", icon: LayoutGrid, isPrimary: true },
    { id: "customers", label: "Customers", icon: Users },
    { id: "enquiries", label: "Enquiries", icon: MessageSquareQuote },
    { id: "inventory", label: "Inventory", icon: Package },
    { id: "orders", label: "Orders", icon: ShoppingCart },
    { id: "invoices", label: "Invoices & Billing", icon: Receipt },
  ];

  const operationsNav = [
    { id: "ai-assistant", label: "AI Insights", icon: Sparkles, badge: "AI" },
    { id: "reports", label: "Reports & GST", icon: FileText },
    { id: "stock-audit", label: "Stock Audit", icon: Layers },
  ];

  const settingsNav = [
    { id: "teams", label: "Team Members", icon: Building2 },
    { id: "settings", label: "Settings", icon: Settings },
    { id: "billing", label: "Billing & Plans", icon: CreditCard },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-[230px] bg-white border-r border-slate-100 transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpenMobile ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Logo Header */}
        <div className="flex items-center gap-2.5 px-6 py-5">
          <div className="relative flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-tr from-cyan-400 via-indigo-500 to-purple-500 shadow-xs">
            <div className="w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
            </div>
          </div>
          <span className="font-bold text-[15px] tracking-tight text-slate-900">
            RevenuePulse<span className="text-indigo-600">AI</span>
          </span>
        </div>

        {/* Navigation Sections with hidden browser scrollbar */}
        <div className="flex-1 px-3.5 py-2 space-y-6 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden text-[13px]">
          {/* Main Analytics / Operations */}
          <div className="space-y-0.5">
            {analyticsNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setCurrentTab(item.id);
                    onCloseMobile?.();
                  }}
                  className={`flex items-center gap-3 w-full px-3 py-2 rounded-xl font-medium transition-all ${
                    isActive
                      ? "bg-[#eeebff] text-indigo-700 font-semibold"
                      : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? "text-indigo-600" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* AI & Operations Section */}
          <div className="space-y-1">
            <div className="px-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Operations & AI
            </div>
            {operationsNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === "ai-assistant") {
                      onOpenAIAssistant();
                    } else if (item.id === "reports") {
                      setCurrentTab("invoices");
                    } else if (item.id === "stock-audit") {
                      setCurrentTab("inventory");
                    } else {
                      setCurrentTab(item.id);
                    }
                    onCloseMobile?.();
                  }}
                  className={`flex items-center justify-between w-full px-3 py-2 rounded-xl font-medium transition-all ${
                    isActive
                      ? "bg-[#eeebff] text-indigo-700 font-semibold"
                      : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? "text-indigo-600" : "text-slate-400"
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="px-1.5 py-0.2 text-[9px] font-extrabold rounded-md bg-indigo-100 text-indigo-600">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Settings Section */}
          <div className="space-y-1">
            <div className="px-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Settings
            </div>
            {settingsNav.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === "teams") {
                      onOpenSettings?.("team");
                    } else if (item.id === "settings") {
                      onOpenSettings?.("general");
                    } else if (item.id === "billing") {
                      setCurrentTab("invoices");
                    }
                    onCloseMobile?.();
                  }}
                  className="flex items-center gap-3 w-full px-3 py-2 rounded-xl font-medium transition-all text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                >
                  <Icon className="w-4 h-4 text-slate-400" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* User Profile Pill at Bottom with POPUP MENU */}
        <div className="p-3 border-t border-slate-100 relative">
          {/* Animated Popover Menu */}
          {isUserMenuOpen && (
            <div
              ref={menuRef}
              className="absolute bottom-16 left-3 right-3 bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150 text-xs"
            >
              {/* User summary */}
              <div className="px-3 py-2 border-b border-slate-100 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Active Account
                </span>
                <span
                  className="font-bold text-slate-900 block truncate"
                  suppressHydrationWarning
                >
                  {userName || "Account"}
                </span>
                {userEmail && (
                  <span
                    className="text-[10px] text-slate-500 block truncate"
                    suppressHydrationWarning
                  >
                    {userEmail}
                  </span>
                )}
              </div>

              {/* Workspaces list */}
              <div className="px-3 py-1.5 text-[10px] font-semibold text-slate-400 uppercase">
                Workspaces
              </div>
              <div className="space-y-0.5 mb-1">
                {(availableBusinesses.length > 0
                  ? availableBusinesses
                  : activeBusinessId
                    ? [{ id: activeBusinessId, name: businessName || "Workspace" } as BusinessAccount]
                    : []
                ).map((biz) => {
                  const isActive = biz.id === activeBusinessId;
                  return (
                    <button
                      key={biz.id}
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onSwitchBusiness?.(biz.id);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-left transition-colors ${
                        isActive
                          ? "bg-indigo-50/60 text-indigo-700 font-semibold"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isActive ? "bg-emerald-500" : "bg-slate-300"
                          }`}
                        />
                        <span className="truncate">{biz.name}</span>
                      </div>
                      {isActive && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Menu Actions */}
              <div className="space-y-0.5 pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onOpenSettings?.("general");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  <span>Workspace Settings</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onOpenSettings?.("team");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>Manage Team & Roles</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onOpenSettings?.("api");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Key className="w-3.5 h-3.5 text-slate-400" />
                  <span>Supabase & AI Config</span>
                </button>
              </div>

              {/* Sign out */}
              <div className="pt-1 border-t border-slate-100 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    if (onSignOut) {
                      onSignOut();
                    } else if (typeof window !== "undefined") {
                      localStorage.removeItem("loggedIn");
                      window.location.reload();
                    }
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors font-medium"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-500" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}

          {/* Clickable Profile Card */}
          <div
            ref={triggerRef}
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className={`flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer ${
              isUserMenuOpen ? "bg-slate-100/80 shadow-xs" : "hover:bg-slate-50"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-8 h-8 rounded-full overflow-hidden bg-indigo-100 flex items-center justify-center font-bold text-indigo-700 text-xs shrink-0">
                <span suppressHydrationWarning>
                  {(userName || "Account")
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase() || "A"}
                </span>
                <div className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 border-2 border-white" />
              </div>
              <div className="flex flex-col min-w-0">
                <span
                  className="text-xs font-semibold text-slate-800 truncate"
                  suppressHydrationWarning
                >
                  {userName || "Account"}
                </span>
                <span
                  className="text-[10px] text-slate-400 truncate"
                  suppressHydrationWarning
                >
                  {userRole
                    ? `${userRole.charAt(0).toUpperCase()}${userRole.slice(1)}`
                    : "Member"}{" "}
                  • {businessName || "Workspace"}
                </span>
              </div>
            </div>
            <MoreVertical className="w-4 h-4 text-slate-400 shrink-0 hover:text-slate-700" />
          </div>
        </div>
      </aside>
    </>
  );
}
