"use client";

import React, { useEffect, useRef } from "react";
import { Search, Upload, Menu, Sparkles, X } from "lucide-react";
import { CalendarPopover } from "@/components/CalendarPopover";

interface DribbbleHeaderProps {
  onOpenMobileSidebar: () => void;
  onExport?: () => void;
  onOpenAIAssistant?: () => void;
  onQuickAction?: (action: "order" | "customer" | "enquiry" | "invoice") => void;
  searchTerm: string;
  setSearchTerm: (s: string) => void;
}

export default function DribbbleHeader({
  onOpenMobileSidebar,
  onExport,
  onOpenAIAssistant,
  searchTerm,
  setSearchTerm,
}: DribbbleHeaderProps) {
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <header className="flex items-center justify-between px-6 py-4 bg-white border-b border-slate-100">
      {/* Left: Search input with ⌘K badge */}
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          onClick={onOpenMobileSidebar}
          className="p-1.5 -ml-1 text-slate-500 hover:bg-slate-50 rounded-lg lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="relative flex items-center w-full max-w-xs">
          <Search className="absolute left-3 w-3.5 h-3.5 text-slate-400" />
          <input
            ref={searchRef}
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search customers, orders, stock..."
            className="w-full pl-9 pr-12 py-1.5 text-xs bg-slate-50 border border-slate-200/60 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white transition-all"
          />
          {searchTerm ? (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 p-0.5 text-slate-400 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span className="absolute right-2.5 px-1.5 py-0.5 text-[9px] font-semibold text-slate-400 bg-white border border-slate-200 rounded-md shadow-2xs">
              ⌘K
            </span>
          )}
        </div>
      </div>

      {/* Right Controls: date selector, AI button, export */}
      <div className="flex items-center gap-2.5">
        <CalendarPopover />
        {onOpenAIAssistant && (
          <button
            type="button"
            onClick={onOpenAIAssistant}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI
          </button>
        )}
        <button
          type="button"
          onClick={onExport}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}
