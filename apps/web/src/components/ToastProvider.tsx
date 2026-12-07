"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { X } from "lucide-react";

type ToastTone = "success" | "info" | "error";

interface ToastItem {
  id: string;
  title?: string;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (message: string, opts?: { title?: string; tone?: ToastTone }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, opts?: { title?: string; tone?: ToastTone }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const tone: ToastTone = opts?.tone ?? "success";
      setItems((prev) => [...prev.slice(-3), { id, title: opts?.title, message, tone }]);
      setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}

      {/* Floating Bottom-Right Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-[70] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {items.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto rounded-2xl bg-[#0A0B0A] text-[#F5F4EE] border border-[#F5F4EE]/14 px-4 py-3 shadow-[0_18px_40px_-14px_rgba(10,11,10,0.45)] flex items-start gap-3 transition-all"
          >
            <span
              className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
              style={{
                backgroundColor:
                  t.tone === "error" ? "#F16B70" : t.tone === "info" ? "#14F1D9" : "#A3E635",
              }}
            />
            <div className="min-w-0 flex-1">
              {t.title && (
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#F5F4EE]/60">
                  {t.title}
                </div>
              )}
              <div className="text-xs font-medium text-[#F5F4EE] leading-snug">{t.message}</div>
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-[#F5F4EE]/55 hover:text-[#F5F4EE] p-0.5 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toast: () => {},
    };
  }
  return ctx;
}
