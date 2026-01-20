import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { generateId } from '@/lib/utils';
import type { ToastData } from '@/components/ui/Toast';
import type { ToastType, TabId } from '@/lib/constants';
import type { UISettings } from '@shared/types/settings.types';

interface UIState {
  // 탭 상태
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;

  // UI 설정
  settings: UISettings;
  updateSettings: (settings: Partial<UISettings>) => void;

  // 토스트 알림
  toasts: ToastData[];
  addToast: (toast: Omit<ToastData, 'id'>) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;

  // 모달 상태
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      // 탭 상태
      activeTab: 'dashboard',
      setActiveTab: (tab) => set({ activeTab: tab }),

      // UI 설정
      settings: {
        theme: 'dark',
        fontFamily: 'Pretendard',
        fontSize: 'md',
      },
      updateSettings: (settings) =>
        set((state) => ({
          settings: { ...state.settings, ...settings },
        })),

      // 토스트 알림
      toasts: [],
      addToast: (toast) =>
        set((state) => ({
          toasts: [...state.toasts, { ...toast, id: generateId() }],
        })),
      removeToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        })),
      clearToasts: () => set({ toasts: [] }),

      // 로딩 상태
      isLoading: false,
      setIsLoading: (loading) => set({ isLoading: loading }),
    }),
    {
      name: 'email-autour-ui',
      partialize: (state) => ({
        activeTab: state.activeTab,
        settings: state.settings,
      }),
    }
  )
);

// 토스트 헬퍼 함수
export const showToast = (type: ToastType, message: string, title?: string) => {
  useUIStore.getState().addToast({ type, message, title });
};

export const showSuccessToast = (message: string, title?: string) => {
  showToast('success', message, title);
};

export const showErrorToast = (message: string, title?: string) => {
  showToast('error', message, title);
};

export const showWarningToast = (message: string, title?: string) => {
  showToast('warning', message, title);
};

export const showInfoToast = (message: string, title?: string) => {
  showToast('info', message, title);
};
