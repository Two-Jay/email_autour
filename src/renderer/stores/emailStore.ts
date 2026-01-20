import { create } from 'zustand';
import { api } from '@/lib/api';
import { generateId } from '@/lib/utils';
import type {
  EmailTemplate,
  EmailRecipient,
  EmailHistory,
  SendProgress,
  ReceivedEmail,
  EmailAttachment,
} from '@shared/types/email.types';
import { showSuccessToast, showErrorToast } from './uiStore';

interface EmailState {
  // 템플릿
  templates: EmailTemplate[];
  loadTemplates: () => Promise<void>;
  addTemplate: (template: Omit<EmailTemplate, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateTemplate: (id: string, template: Partial<EmailTemplate>) => void;
  deleteTemplate: (id: string) => void;

  // 수신자
  recipients: EmailRecipient[];
  loadRecipients: () => Promise<void>;
  addRecipient: (recipient: Omit<EmailRecipient, 'id'>) => void;
  addRecipients: (recipients: Omit<EmailRecipient, 'id'>[]) => void;
  updateRecipient: (id: string, recipient: Partial<EmailRecipient>) => void;
  deleteRecipient: (id: string) => void;
  clearRecipients: () => void;

  // 발송 기록
  history: EmailHistory[];
  historyTotal: number;
  loadHistory: (options?: { limit?: number; offset?: number }) => Promise<void>;
  addHistory: (history: Omit<EmailHistory, 'id'>) => void;

  // 발송 상태
  sendProgress: SendProgress | null;
  setSendProgress: (progress: SendProgress | null) => void;
  isSending: boolean;
  setIsSending: (sending: boolean) => void;

  // 첨부파일
  attachments: EmailAttachment[];
  addAttachment: (attachment: Omit<EmailAttachment, 'id'>) => void;
  removeAttachment: (id: string) => void;
  clearAttachments: () => void;

  // 받은 메일
  receivedEmails: ReceivedEmail[];
  loadReceivedEmails: (accountId: string) => Promise<void>;

  // 모니터링
  isMonitoring: boolean;
  startMonitoring: (accountId: string) => Promise<void>;
  stopMonitoring: () => Promise<void>;
}

export const useEmailStore = create<EmailState>((set, get) => ({
  // 템플릿
  templates: [],
  loadTemplates: async () => {
    try {
      const templates = await api.store.get<EmailTemplate[]>('templates');
      if (templates) {
        set({ templates });
      }
    } catch (error) {
      showErrorToast('템플릿을 불러오는 데 실패했습니다.');
    }
  },
  addTemplate: (template) => {
    const now = new Date().toISOString();
    const newTemplate: EmailTemplate = {
      ...template,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    set((state) => {
      const templates = [...state.templates, newTemplate];
      api.store.set('templates', templates);
      return { templates };
    });
    showSuccessToast('템플릿이 생성되었습니다.');
  },
  updateTemplate: (id, template) => {
    set((state) => {
      const templates = state.templates.map((t) =>
        t.id === id ? { ...t, ...template, updatedAt: new Date().toISOString() } : t
      );
      api.store.set('templates', templates);
      return { templates };
    });
    showSuccessToast('템플릿이 수정되었습니다.');
  },
  deleteTemplate: (id) => {
    set((state) => {
      const templates = state.templates.filter((t) => t.id !== id);
      api.store.set('templates', templates);
      return { templates };
    });
    showSuccessToast('템플릿이 삭제되었습니다.');
  },

  // 수신자
  recipients: [],
  loadRecipients: async () => {
    try {
      const recipients = await api.store.get<EmailRecipient[]>('recipients');
      if (recipients) {
        set({ recipients });
      }
    } catch (error) {
      showErrorToast('수신자 목록을 불러오는 데 실패했습니다.');
    }
  },
  addRecipient: (recipient) => {
    const newRecipient: EmailRecipient = { ...recipient, id: generateId() };
    set((state) => {
      const recipients = [...state.recipients, newRecipient];
      api.store.set('recipients', recipients);
      return { recipients };
    });
  },
  addRecipients: (recipientList) => {
    const newRecipients = recipientList.map((r) => ({ ...r, id: generateId() }));
    set((state) => {
      const recipients = [...state.recipients, ...newRecipients];
      api.store.set('recipients', recipients);
      return { recipients };
    });
    showSuccessToast(`${newRecipients.length}명의 수신자가 추가되었습니다.`);
  },
  updateRecipient: (id, recipient) => {
    set((state) => {
      const recipients = state.recipients.map((r) =>
        r.id === id ? { ...r, ...recipient } : r
      );
      api.store.set('recipients', recipients);
      return { recipients };
    });
  },
  deleteRecipient: (id) => {
    set((state) => {
      const recipients = state.recipients.filter((r) => r.id !== id);
      api.store.set('recipients', recipients);
      return { recipients };
    });
  },
  clearRecipients: () => {
    set({ recipients: [] });
    api.store.set('recipients', []);
    showSuccessToast('수신자 목록이 초기화되었습니다.');
  },

  // 발송 기록
  history: [],
  historyTotal: 0,
  loadHistory: async (options) => {
    try {
      const history = await api.store.get<EmailHistory[]>('history');
      if (history) {
        const sorted = history.sort(
          (a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime()
        );
        const offset = options?.offset || 0;
        const limit = options?.limit || 50;
        set({
          history: sorted.slice(offset, offset + limit),
          historyTotal: sorted.length,
        });
      }
    } catch (error) {
      showErrorToast('발송 기록을 불러오는 데 실패했습니다.');
    }
  },
  addHistory: (historyItem) => {
    const newHistory: EmailHistory = { ...historyItem, id: generateId() };
    set((state) => {
      const history = [newHistory, ...state.history];
      // 최근 1000건만 저장
      const toSave = history.slice(0, 1000);
      api.store.set('history', toSave);
      return { history: toSave, historyTotal: toSave.length };
    });
  },

  // 발송 상태
  sendProgress: null,
  setSendProgress: (progress) => set({ sendProgress: progress }),
  isSending: false,
  setIsSending: (sending) => set({ isSending: sending }),

  // 첨부파일
  attachments: [],
  addAttachment: (attachment) => {
    const newAttachment: EmailAttachment = { ...attachment, id: generateId() };
    set((state) => ({
      attachments: [...state.attachments, newAttachment],
    }));
  },
  removeAttachment: (id) => {
    set((state) => ({
      attachments: state.attachments.filter((a) => a.id !== id),
    }));
  },
  clearAttachments: () => set({ attachments: [] }),

  // 받은 메일
  receivedEmails: [],
  loadReceivedEmails: async (accountId) => {
    try {
      const response = await api.email.fetch({ accountId, limit: 50 });
      if (response.success && response.data) {
        set({ receivedEmails: response.data });
      }
    } catch (error) {
      showErrorToast('메일을 불러오는 데 실패했습니다.');
    }
  },

  // 모니터링
  isMonitoring: false,
  startMonitoring: async (accountId) => {
    try {
      const unsubscribe = api.email.onNewMail((mail) => {
        set((state) => ({
          receivedEmails: [mail, ...state.receivedEmails],
        }));
        showInfoToast(`새 메일: ${mail.subject}`, mail.from.name || mail.from.email);
      });

      await api.email.startMonitoring(accountId);
      set({ isMonitoring: true });
      showSuccessToast('메일 모니터링이 시작되었습니다.');
    } catch (error) {
      showErrorToast('모니터링 시작에 실패했습니다.');
    }
  },
  stopMonitoring: async () => {
    try {
      await api.email.stopMonitoring();
      set({ isMonitoring: false });
      showSuccessToast('메일 모니터링이 중지되었습니다.');
    } catch (error) {
      showErrorToast('모니터링 중지에 실패했습니다.');
    }
  },
}));

// showInfoToast 추가 (uiStore에서 import)
const showInfoToast = (message: string, title?: string) => {
  const { addToast } = require('./uiStore').useUIStore.getState();
  addToast({ type: 'info', message, title });
};
