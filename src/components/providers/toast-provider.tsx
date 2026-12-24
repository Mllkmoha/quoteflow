"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

type ToastVariant = "success" | "error" | "info";
type ToastInput = {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
};
type ToastItem = ToastInput & { id: number; variant: ToastVariant };
type ToastContextValue = { toast: (input: ToastInput) => void; dismiss: (id: number) => void };

const ToastContext = createContext<ToastContextValue | null>(null);
let nextToastId = 0;

const styles: Record<ToastVariant, { icon: typeof CheckCircle2; iconClass: string; borderClass: string }> = {
  success: { icon: CheckCircle2, iconClass: "text-emerald-600", borderClass: "border-emerald-200" },
  error: { icon: AlertCircle, iconClass: "text-red-600", borderClass: "border-red-200" },
  info: { icon: Info, iconClass: "text-primary", borderClass: "border-border" },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((input: ToastInput) => {
    const id = ++nextToastId;
    const item: ToastItem = { ...input, id, variant: input.variant ?? "info" };
    setItems((current) => [...current.slice(-3), item]);
    if (item.duration !== 0) {
      window.setTimeout(() => {
        setItems((current) => current.filter((entry) => entry.id !== id));
      }, item.duration ?? 4500);
    }
  }, []);

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions removals"
        className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3 sm:right-6 sm:top-6"
      >
        {items.map((item) => {
          const config = styles[item.variant];
          const Icon = config.icon;
          return (
            <div
              key={item.id}
              role={item.variant === "error" ? "alert" : "status"}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border ${config.borderClass} bg-surface p-4 shadow-xl shadow-black/10`}
            >
              <Icon size={19} className={`mt-0.5 shrink-0 ${config.iconClass}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">{item.title}</p>
                {item.description ? <p className="mt-1 text-sm leading-5 text-muted">{item.description}</p> : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="-mr-1 -mt-1 rounded-lg p-1 text-muted transition hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within ToastProvider.");
  return context;
}
