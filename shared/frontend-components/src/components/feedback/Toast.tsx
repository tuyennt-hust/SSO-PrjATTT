import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { AlertTone } from './Alert';

export interface ToastItem {
  id: string;
  tone: AlertTone;
  title: string;
  description?: string;
}

export interface ToastContextValue {
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => string;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export interface ToastProviderProps {
  children: React.ReactNode;
  autoDismissMs?: number;
}

export function ToastProvider({
  children,
  autoDismissMs = 5000,
}: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      if (autoDismissMs > 0 && typeof window !== 'undefined') {
        window.setTimeout(() => {
          dismissToast(id);
        }, autoDismissMs);
      }
      return id;
    },
    [autoDismissMs, dismissToast],
  );

  return (
    <ToastContext.Provider value={{ toasts, pushToast, dismissToast }}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

export interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      className="hust-toast-viewport"
      role="region"
      aria-label="Thông báo hệ thống"
      aria-live="polite"
    >
      {toasts.map((item) => {
        const Icon =
          item.tone === 'success'
            ? CheckCircle2
            : item.tone === 'error' || item.tone === 'warning'
              ? AlertCircle
              : Info;
        return (
          <div key={item.id} className={`hust-toast hust-alert--${item.tone}`} role="status">
            <span aria-hidden="true" style={{ display: 'inline-flex', marginTop: '2px' }}>
              <Icon size={18} strokeWidth={1.75} />
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>{item.title}</div>
              {item.description ? (
                <div style={{ fontSize: 'var(--hust-text-xs)', marginTop: '2px' }}>
                  {item.description}
                </div>
              ) : null}
            </div>
            <button
              type="button"
              className="hust-btn hust-btn--ghost hust-btn--icon-only"
              style={{ width: '28px', height: '28px' }}
              aria-label={`Đóng thông báo ${item.title}`}
              onClick={() => onDismiss(item.id)}
            >
              <X size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
