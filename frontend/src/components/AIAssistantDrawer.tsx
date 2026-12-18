// File: d:\ai_club\frontend\src\components\AIAssistantDrawer.tsx
"use client";

import React, { useState } from "react";
import { X, Sparkles, Send, Bot, User, Loader2 } from "lucide-react";
import { api } from "@/lib/api";

interface AIAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Message {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
}

let messageSeq = 0;

export default function AIAssistantDrawer({ isOpen, onClose }: AIAssistantDrawerProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome-1",
      sender: "assistant",
      text: `👋 Hi! I'm **BizMind**, your AI business assistant.

I have real‑time access to your sales, stock, and orders. Ask me anything like:
- *What is my current collected revenue?*
- *Which items are below minimum stock?*
- *Summarize recent customer enquiries*`,
      timestamp: "Just now",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSend = async (override?: string) => {
    const q = (override || input).trim();
    if (!q || loading) return;

    const userMsg: Message = {
      id: `msg-${++messageSeq}`,
      sender: "user",
      text: q,
      timestamp: "Just now",
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await api.aiChat(q);
      const aiMsg: Message = {
        id: `msg-${++messageSeq}-ai`,
        sender: "assistant",
        text: res.reply || "Sorry, I could not process your query.",
        timestamp: "Just now",
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const errMsg: Message = {
        id: `msg-${++messageSeq}-err`,
        sender: "assistant",
        text: `⚠️ ${
          err instanceof Error && err.message ? err.message : "Failed to reach AI service."
        }`,
        timestamp: "Just now",
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    "What is my total sales revenue?",
    "Which products are running low in stock?",
    "How many customer orders are pending?",
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex items-end justify-end p-4 pointer-events-none">
      <div className="relative w-full max-w-md max-h-[85vh] bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-200 pointer-events-auto overflow-hidden rounded-t-lg">
        {/* Header – gradient to match the example */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-600/60 border border-indigo-400/30 text-cyan-300">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <h2 className="text-sm font-bold flex items-center gap-1.5">
                BizMind Assistant
                <span className="text-[10px] bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 px-1.5 py-0.2 rounded-full font-medium">
                  Live DB Scoped
                </span>
              </h2>

            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/50">
          {messages.map((m) => {
            const isUser = m.sender === "user";
            return (
              <div key={m.id} className={`flex gap-2.5 max-w-[90%] ${isUser ? "ml-auto flex-row-reverse" : "mr-auto"}`}>
                <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs shrink-0 ${isUser ? "bg-slate-800 text-white" : "bg-indigo-600 text-white shadow-sm shadow-indigo-500/20"}`}>
                  {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>
                <div className={`p-3 rounded-2xl text-xs leading-relaxed shadow-xs ${isUser ? "bg-indigo-600 text-white rounded-tr-none" : "bg-white text-slate-800 border border-slate-200/80 rounded-tl-none"}`}>
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  <span className={`block text-[10px] mt-1 text-right ${isUser ? "text-indigo-200" : "text-slate-400"}`}>{m.timestamp}</span>
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex gap-2.5 max-w-[90%] mr-auto">
              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-indigo-600 text-white shrink-0">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded-2xl rounded-tl-none text-xs text-slate-500 flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                Analyzing live database & generating insights…
              </div>
            </div>
          )}
        </div>

        {/* Quick Prompts Bar */}
        <div className="px-4 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto no-scrollbar">
          {quickPrompts.map((prompt, i) => (
            <button
              key={i}
              onClick={() => handleSend(prompt)}
              disabled={loading}
              className="text-[11px] whitespace-nowrap px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full font-medium transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-white border-t border-slate-200">
          <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask BizMind about sales, stock, orders…"
              className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-500/20 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
