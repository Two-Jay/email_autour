import { create } from 'zustand';
import { api } from '@/lib/api';
import { generateId } from '@/lib/utils';
import type {
  EmailTemplate,
  EmailRecipient,
  RecipientGroup,
  EmailHistory,
  SendProgress,
  ReceivedEmail,
  EmailAttachment,
  EmailData,
  BulkEmailData,
  SendResult,
  BulkSendResult,
} from '@shared/types/email.types';
import { showSuccessToast, showErrorToast } from './uiStore';

interface EmailState {
  // 템플릿
  templates: EmailTemplate[];
  loadTemplates: () => Promise<void>;
  addTemplate: (template: Omit<EmailTemplate, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateTemplate: (id: string, template: Partial<EmailTemplate>) => void;
  deleteTemplate: (id: string) => void;

  // 수신자 그룹
  groups: RecipientGroup[];
  loadGroups: () => Promise<void>;
  addGroup: (group: Omit<RecipientGroup, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateGroup: (id: string, group: Partial<RecipientGroup>) => void;
  deleteGroup: (id: string) => void;
  getRecipientsByGroup: (groupId: string | null) => EmailRecipient[];

  // 수신자
  recipients: EmailRecipient[];
  loadRecipients: () => Promise<void>;
  addRecipient: (recipient: Omit<EmailRecipient, 'id'>) => void;
  addRecipients: (recipients: Omit<EmailRecipient, 'id'>[]) => void;
  updateRecipient: (id: string, recipient: Partial<EmailRecipient>) => void;
  deleteRecipient: (id: string) => void;
  clearRecipients: () => void;
  moveRecipientsToGroup: (recipientIds: string[], groupId: string | null) => void;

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
  sendingInfo: { type: 'single' | 'bulk'; subject: string } | null;
  
  // 발송 액션 (전역으로 관리하여 페이지 이동해도 유지)
  sendEmail: (data: Omit<EmailData, 'accountId'>, accountId: string) => Promise<SendResult | null>;
  sendBulkEmails: (data: Omit<BulkEmailData, 'accountId' | 'options'>, accountId: string, options: BulkEmailData['options']) => Promise<BulkSendResult | null>;

  // 첨부파일
  attachments: EmailAttachment[];
  addAttachment: (attachment: Omit<EmailAttachment, 'id'>) => void;
  removeAttachment: (id: string) => void;
  clearAttachments: () => void;

  // Compose 상태 (페이지 이동해도 유지)
  composeDraft: {
    toList: string[];
    ccList: string[];
    bccList: string[];
    subject: string;
    body: string;
    selectedAccountId: string;
    selectedTemplateId: string;
    isBulkMode: boolean;
    selectedGroupId: string;
    showCcBcc: boolean;
  };
  setComposeDraft: (draft: Partial<EmailState['composeDraft']>) => void;
  clearComposeDraft: () => void;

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

  // 수신자 그룹
  groups: [],
  loadGroups: async () => {
    try {
      const groups = await api.store.get<RecipientGroup[]>('recipientGroups');
      if (groups) {
        set({ groups });
      }
    } catch (error) {
      showErrorToast('그룹을 불러오는 데 실패했습니다.');
    }
  },
  addGroup: (group) => {
    const now = new Date().toISOString();
    const newGroup: RecipientGroup = {
      ...group,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    set((state) => {
      const groups = [...state.groups, newGroup];
      api.store.set('recipientGroups', groups);
      return { groups };
    });
    showSuccessToast('그룹이 생성되었습니다.');
  },
  updateGroup: (id, group) => {
    set((state) => {
      const groups = state.groups.map((g) =>
        g.id === id ? { ...g, ...group, updatedAt: new Date().toISOString() } : g
      );
      api.store.set('recipientGroups', groups);
      return { groups };
    });
    showSuccessToast('그룹이 수정되었습니다.');
  },
  deleteGroup: (id) => {
    set((state) => {
      const groups = state.groups.filter((g) => g.id !== id);
      // 해당 그룹의 수신자들은 그룹 미지정으로 변경
      const recipients = state.recipients.map((r) =>
        r.groupId === id ? { ...r, groupId: undefined } : r
      );
      api.store.set('recipientGroups', groups);
      api.store.set('recipients', recipients);
      return { groups, recipients };
    });
    showSuccessToast('그룹이 삭제되었습니다.');
  },
  getRecipientsByGroup: (groupId) => {
    const { recipients } = get();
    if (groupId === null) {
      return recipients.filter((r) => !r.groupId);
    }
    return recipients.filter((r) => r.groupId === groupId);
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
  moveRecipientsToGroup: (recipientIds, groupId) => {
    set((state) => {
      const recipients = state.recipients.map((r) =>
        recipientIds.includes(r.id) ? { ...r, groupId: groupId || undefined } : r
      );
      api.store.set('recipients', recipients);
      return { recipients };
    });
    const groupName = groupId 
      ? get().groups.find(g => g.id === groupId)?.name || '그룹'
      : '미지정';
    showSuccessToast(`${recipientIds.length}명의 수신자가 "${groupName}"(으)로 이동되었습니다.`);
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
  sendingInfo: null,

  // 단일 이메일 발송 (전역 관리)
  sendEmail: async (data, accountId) => {
    set({ isSending: true, sendingInfo: { type: 'single', subject: data.subject } });
    
    try {
      const response = await api.email.send({
        ...data,
        accountId,
        attachments: get().attachments.length > 0 ? get().attachments : undefined,
      });

      if (response.success && response.data) {
        showSuccessToast('이메일이 발송되었습니다.');
        get().addHistory({
          accountId,
          type: 'single',
          status: 'success',
          recipients: data.to.map(email => ({ id: '', email })),
          subject: data.subject,
          sentAt: new Date().toISOString(),
          result: response.data,
        });
        get().clearComposeDraft(); // 첨부파일 포함 초기화
        return response.data;
      } else {
        showErrorToast(response.error?.message || '발송에 실패했습니다.');
        return null;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      showErrorToast(message);
      return null;
    } finally {
      set({ isSending: false, sendingInfo: null });
    }
  },

  // 대량 이메일 발송 (전역 관리)
  sendBulkEmails: async (data, accountId, options) => {
    set({ 
      isSending: true, 
      sendingInfo: { type: 'bulk', subject: data.template.subject },
      sendProgress: { total: data.recipients.length, sent: 0, failed: 0, percentage: 0 },
    });

    // 진행률 리스너 등록
    const unsubscribe = api.email.onProgress((p) => {
      set({ sendProgress: p });
    });

    try {
      const response = await api.email.sendBulk({
        ...data,
        accountId,
        attachments: get().attachments.length > 0 ? get().attachments : undefined,
        options,
      });

      if (response.success && response.data) {
        const result = response.data;
        showSuccessToast(`발송 완료: 성공 ${result.success}건, 실패 ${result.failed}건`);
        get().addHistory({
          accountId,
          type: 'bulk',
          status: result.failed === 0 ? 'success' : result.success === 0 ? 'failed' : 'success',
          recipients: data.recipients,
          subject: data.template.subject,
          templateId: data.template.id,
          sentAt: new Date().toISOString(),
          result,
        });
        get().clearComposeDraft(); // 첨부파일 포함 초기화
        return result;
      } else {
        showErrorToast(response.error?.message || '발송에 실패했습니다.');
        return null;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      showErrorToast(message);
      return null;
    } finally {
      unsubscribe();
      set({ isSending: false, sendingInfo: null, sendProgress: null });
    }
  },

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

  // Compose 상태 (페이지 이동해도 유지)
  composeDraft: {
    toList: [],
    ccList: [],
    bccList: [],
    subject: '',
    body: '',
    selectedAccountId: '',
    selectedTemplateId: '',
    isBulkMode: false,
    selectedGroupId: '',
    showCcBcc: false,
  },
  setComposeDraft: (draft) => {
    set((state) => ({
      composeDraft: { ...state.composeDraft, ...draft },
    }));
  },
  clearComposeDraft: () => {
    set({
      composeDraft: {
        toList: [],
        ccList: [],
        bccList: [],
        subject: '',
        body: '',
        selectedAccountId: '',
        selectedTemplateId: '',
        isBulkMode: false,
        selectedGroupId: '',
        showCcBcc: false,
      },
      attachments: [],
    });
  },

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
