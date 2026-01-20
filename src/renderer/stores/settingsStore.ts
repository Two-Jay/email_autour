import { create } from 'zustand';
import { api } from '@/lib/api';
import type {
  AppSettings,
  AccountSettings,
  SendSettings,
  MonitoringSettings,
  DataSettings,
} from '@shared/types/settings.types';
import { DEFAULT_SETTINGS } from '@shared/types/settings.types';
import { showSuccessToast, showErrorToast } from './uiStore';

interface SettingsState {
  settings: AppSettings;
  isLoading: boolean;
  error: string | null;

  // 설정 로드/저장
  loadSettings: () => Promise<void>;
  saveSettings: () => Promise<void>;

  // 계정 관리
  addAccount: (account: Omit<AccountSettings, 'id'>) => void;
  updateAccount: (id: string, account: Partial<AccountSettings>) => void;
  removeAccount: (id: string) => void;
  setDefaultAccount: (id: string) => void;

  // 발송 설정
  updateSendSettings: (settings: Partial<SendSettings>) => void;

  // 모니터링 설정
  updateMonitoringSettings: (settings: Partial<MonitoringSettings>) => void;

  // 데이터 설정
  updateDataSettings: (settings: Partial<DataSettings>) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  isLoading: false,
  error: null,

  loadSettings: async () => {
    set({ isLoading: true, error: null });
    try {
      const settings = await api.store.getSettings();
      if (settings) {
        set({ settings: { ...DEFAULT_SETTINGS, ...settings } });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      set({ error: message });
      showErrorToast('설정을 불러오는 데 실패했습니다.');
    } finally {
      set({ isLoading: false });
    }
  },

  saveSettings: async () => {
    set({ isLoading: true, error: null });
    try {
      await api.store.setSettings(get().settings);
      showSuccessToast('설정이 저장되었습니다.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      set({ error: message });
      showErrorToast('설정 저장에 실패했습니다.');
    } finally {
      set({ isLoading: false });
    }
  },

  addAccount: (account) => {
    const id = Math.random().toString(36).substring(2);
    set((state) => ({
      settings: {
        ...state.settings,
        accounts: [...state.settings.accounts, { ...account, id }],
      },
    }));
  },

  updateAccount: (id, account) => {
    set((state) => ({
      settings: {
        ...state.settings,
        accounts: state.settings.accounts.map((acc) =>
          acc.id === id ? { ...acc, ...account } : acc
        ),
      },
    }));
  },

  removeAccount: (id) => {
    set((state) => ({
      settings: {
        ...state.settings,
        accounts: state.settings.accounts.filter((acc) => acc.id !== id),
      },
    }));
  },

  setDefaultAccount: (id) => {
    set((state) => ({
      settings: {
        ...state.settings,
        accounts: state.settings.accounts.map((acc) => ({
          ...acc,
          isDefault: acc.id === id,
        })),
      },
    }));
  },

  updateSendSettings: (settings) => {
    set((state) => ({
      settings: {
        ...state.settings,
        send: { ...state.settings.send, ...settings },
      },
    }));
  },

  updateMonitoringSettings: (settings) => {
    set((state) => ({
      settings: {
        ...state.settings,
        monitoring: { ...state.settings.monitoring, ...settings },
      },
    }));
  },

  updateDataSettings: (settings) => {
    set((state) => ({
      settings: {
        ...state.settings,
        data: { ...state.settings.data, ...settings },
      },
    }));
  },
}));
