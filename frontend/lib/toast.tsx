"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type Toast = { id: string; title: string; description?: string; variant?: "default" | "error" };
type ToastContextValue = { toast: (toast: Omit<Toast, "id">) => void };

const ToastContext = createContext<ToastContextValue | null>(null);
let externalToast: ToastContextValue["toast"] | null = null;

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside Toaster");
  return context;
}

export function toast(payload: Omit<Toast, "id">) {
  externalToast?.(payload);
}

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);

  const push = useCallback((payload: Omit<Toast, "id">) => {
    const id = crypto.randomUUID();
    setItems((current) => [...current, { ...payload, id }]);
    window.setTimeout(() => {
      setItems((current) => current.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  externalToast = push;
  const value = useMemo(() => ({ toast: push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      <div className="fixed right-4 top-20 z-50 flex w-[min(92vw,380px)] flex-col gap-3">
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              "rounded-md border bg-card/95 p-4 text-sm shadow-glow backdrop-blur",
              item.variant === "error" ? "border-destructive/50" : "border-primary/35",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-foreground">{item.title}</p>
                {item.description ? <p className="mt-1 text-muted-foreground">{item.description}</p> : null}
              </div>
              <button
                type="button"
                className="rounded-sm p-1 text-muted-foreground hover:text-foreground"
                onClick={() => setItems((current) => current.filter((existing) => existing.id !== item.id))}
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
