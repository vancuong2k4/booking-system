"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
} from "react";
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title?: string;
  message: string;
  durationMs: number;
}

interface ToastContextValue {
  showToast: (
    variant: ToastVariant,
    message: string,
    title?: string,
    durationMs?: number
  ) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    container: string;
    iconWrap: string;
    titleColor: string;
    Icon: React.ComponentType<{ className?: string }>;
    defaultTitle: string;
  }
> = {
  success: {
    container: "bg-white border-emerald-200 shadow-emerald-900/10",
    iconWrap: "bg-emerald-50 text-emerald-600 border-emerald-100",
    titleColor: "text-emerald-900",
    Icon: CheckCircle2,
    defaultTitle: "Thành công",
  },
  error: {
    container: "bg-white border-rose-200 shadow-rose-900/10",
    iconWrap: "bg-rose-50 text-rose-600 border-rose-100",
    titleColor: "text-rose-900",
    Icon: AlertCircle,
    defaultTitle: "Đã có lỗi xảy ra",
  },
  warning: {
    container: "bg-white border-amber-200 shadow-amber-900/10",
    iconWrap: "bg-amber-50 text-amber-600 border-amber-100",
    titleColor: "text-amber-900",
    Icon: AlertTriangle,
    defaultTitle: "Lưu ý",
  },
  info: {
    container: "bg-white border-indigo-200 shadow-indigo-900/10",
    iconWrap: "bg-indigo-50 text-indigo-600 border-indigo-100",
    titleColor: "text-indigo-900",
    Icon: Info,
    defaultTitle: "Thông báo",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (
      variant: ToastVariant,
      message: string,
      title?: string,
      durationMs: number = 4000
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const item: ToastItem = { id, variant, title, message, durationMs };

      setToasts((prev) => [...prev.slice(-3), item]);

      if (durationMs > 0) {
        setTimeout(() => {
          dismiss(id);
        }, durationMs);
      }
    },
    [dismiss]
  );

  const api = useMemo<ToastContextValue>(
    () => ({
      showToast,
      success: (message, title) => showToast("success", message, title, 3500),
      error: (message, title) => showToast("error", message, title, 5000),
      warning: (message, title) => showToast("warning", message, title, 4500),
      info: (message, title) => showToast("info", message, title, 3500),
      dismiss,
    }),
    [showToast, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      {/* Global Toast Viewport: top-right on desktop, top full-width on mobile so it never blocks bottom sticky bars */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed top-4 right-4 left-4 sm:left-auto sm:w-full sm:max-w-sm z-[100] flex flex-col gap-2.5 pointer-events-none"
      >
        {toasts.map((t) => {
          const style = VARIANT_STYLES[t.variant];
          const Icon = style.Icon;

          return (
            <div
              key={t.id}
              role="alert"
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border shadow-xl backdrop-blur-md animate-in slide-in-from-top-3 fade-in duration-200 ${style.container}`}
            >
              <div
                className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${style.iconWrap}`}
              >
                <Icon className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0 pt-0.5">
                <p className={`text-xs font-black ${style.titleColor}`}>
                  {t.title || style.defaultTitle}
                </p>
                <p className="text-xs text-slate-600 font-medium mt-0.5 leading-relaxed break-words">
                  {t.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
                aria-label="Đóng thông báo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
