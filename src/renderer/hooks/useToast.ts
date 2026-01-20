import { useCallback } from 'react';
import { useUIStore } from '@/stores/uiStore';
import type { ToastType } from '@/lib/constants';

export const useToast = () => {
  const { addToast, removeToast, clearToasts } = useUIStore();

  const toast = useCallback(
    (type: ToastType, message: string, title?: string, duration?: number) => {
      addToast({ type, message, title, duration });
    },
    [addToast]
  );

  const success = useCallback(
    (message: string, title?: string) => {
      toast('success', message, title);
    },
    [toast]
  );

  const error = useCallback(
    (message: string, title?: string) => {
      toast('error', message, title);
    },
    [toast]
  );

  const warning = useCallback(
    (message: string, title?: string) => {
      toast('warning', message, title);
    },
    [toast]
  );

  const info = useCallback(
    (message: string, title?: string) => {
      toast('info', message, title);
    },
    [toast]
  );

  return {
    toast,
    success,
    error,
    warning,
    info,
    dismiss: removeToast,
    clear: clearToasts,
  };
};
