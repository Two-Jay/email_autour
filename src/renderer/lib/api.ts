// Web App API 래퍼
// 백엔드 서버 API 호출 + localStorage 기반 데이터 저장

import type {
  EmailData,
  BulkEmailData,
  SendResult,
  BulkSendResult,
  SendProgress,
  ReceivedEmail,
  EmailAttachment,
} from '@shared/types/email.types';
import type { AppSettings, AccountSettings } from '@shared/types/settings.types';
import { DEFAULT_SETTINGS } from '@shared/types/settings.types';

// API Base URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Storage Keys
const STORAGE_KEYS = {
  SETTINGS: 'email-autour:settings',
  TEMPLATES: 'email-autour:templates',
  RECIPIENTS: 'email-autour:recipients',
  HISTORY: 'email-autour:history',
} as const;

// Helper functions
const getFromStorage = <T>(key: string, defaultValue: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
};

const setToStorage = <T>(key: string, value: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('localStorage 저장 실패:', error);
  }
};

// Fetch wrapper
const fetchApi = async <T>(
  endpoint: string,
  options?: RequestInit
): Promise<{ success: boolean; data?: T; error?: { code: string; message: string } }> => {
  const url = `${API_BASE_URL}${endpoint}`;
  console.log('🌐 API 요청:', url, options?.body ? JSON.parse(options.body as string) : '');
  
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
      },
      ...options,
    });

    const result = await response.json();
    console.log('✅ API 응답:', result);
    return result;
  } catch (error) {
    console.error('❌ API 에러:', error);
    const message = error instanceof Error ? error.message : 'Network error';
    return {
      success: false,
      error: { code: 'NETWORK_ERROR', message },
    };
  }
};

// 계정 설정에서 서버용 계정 객체 생성
const getAccountForServer = (accountId: string, settings: AppSettings): {
  id: string;
  name: string;
  senderName?: string;
  email: string;
  password: string;
  smtp: { host: string; port: number; secure: boolean };
  imap: { host: string; port: number; tls: boolean };
} | null => {
  const account = settings.accounts.find(a => a.id === accountId);
  if (!account) return null;

  return {
    id: account.id,
    name: account.name,
    senderName: account.senderName, // 발신자 이름 (From 헤더에 표시)
    email: account.email,
    password: account.encryptedPassword, // 그대로 사용
    smtp: account.smtp,
    imap: account.imap,
  };
};

// Progress callback storage
let progressCallback: ((progress: SendProgress) => void) | null = null;

// Web API Implementation
export const api = {
  email: {
    // 단일 이메일 발송
    send: async (data: EmailData): Promise<{ success: boolean; data?: SendResult; error?: { code: string; message: string } }> => {
      console.log('📧 이메일 발송 시작:', data);
      const settings = getFromStorage<AppSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
      console.log('📋 저장된 설정:', settings);
      const account = getAccountForServer(data.accountId, settings);
      console.log('👤 계정 정보:', account);

      if (!account) {
        console.error('❌ 계정을 찾을 수 없음. accountId:', data.accountId, 'accounts:', settings.accounts);
        return {
          success: false,
          error: { code: 'ACCOUNT_NOT_FOUND', message: '계정을 찾을 수 없습니다.' },
        };
      }

      return fetchApi<SendResult>('/email/send', {
        method: 'POST',
        body: JSON.stringify({
          account,
          to: data.to,
          cc: data.cc,
          bcc: data.bcc,
          subject: data.subject,
          body: data.body,
          attachments: data.attachments,
          replyTo: data.replyTo,
          recipientVariables: data.recipientVariables,
        }),
      });
    },

    // 대량 이메일 발송
    sendBulk: async (data: BulkEmailData): Promise<{ success: boolean; data?: BulkSendResult; error?: { code: string; message: string } }> => {
      const settings = getFromStorage<AppSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
      const account = getAccountForServer(data.accountId, settings);

      if (!account) {
        return {
          success: false,
          error: { code: 'ACCOUNT_NOT_FOUND', message: '계정을 찾을 수 없습니다.' },
        };
      }

      // SSE로 진행률 받기
      return new Promise((resolve) => {
        const eventSource = new EventSource(
          `${API_BASE_URL}/email/send-bulk?data=${encodeURIComponent(JSON.stringify({
            account,
            recipients: data.recipients,
            template: data.template,
            attachments: data.attachments,
            options: data.options,
            cc: data.cc,
            bcc: data.bcc,
          }))}`
        );

        // SSE가 작동하지 않으면 일반 POST 요청 사용
        eventSource.onerror = async () => {
          eventSource.close();
          
          const result = await fetchApi<BulkSendResult>('/email/send-bulk-simple', {
            method: 'POST',
            body: JSON.stringify({
              account,
              recipients: data.recipients,
              template: data.template,
              attachments: data.attachments,
              options: data.options,
              cc: data.cc,
              bcc: data.bcc,
            }),
          });
          
          resolve(result);
        };

        eventSource.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            
            if (message.type === 'progress' && progressCallback) {
              progressCallback(message.data);
            } else if (message.type === 'complete') {
              eventSource.close();
              resolve({ success: true, data: message.data });
            } else if (message.type === 'error') {
              eventSource.close();
              resolve({ success: false, error: message.error });
            }
          } catch {
            // Parse error, ignore
          }
        };
      });
    },

    // 이메일 수신
    fetch: async (request: { accountId: string; folder?: string; limit?: number }): Promise<{ success: boolean; data?: ReceivedEmail[] }> => {
      const settings = getFromStorage<AppSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
      const account = getAccountForServer(request.accountId, settings);

      if (!account) {
        return {
          success: false,
          error: { code: 'ACCOUNT_NOT_FOUND', message: '계정을 찾을 수 없습니다.' },
        };
      }

      return fetchApi<ReceivedEmail[]>('/email/fetch', {
        method: 'POST',
        body: JSON.stringify({
          account,
          folder: request.folder,
          limit: request.limit,
        }),
      });
    },

    // 연결 테스트
    testConnection: async (request: { accountId: string; type: 'smtp' | 'imap' }): Promise<{ success: boolean; data?: { connected: boolean }; error?: { code: string; message: string } }> => {
      const settings = getFromStorage<AppSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
      const account = getAccountForServer(request.accountId, settings);

      if (!account) {
        return {
          success: false,
          error: { code: 'ACCOUNT_NOT_FOUND', message: '계정을 찾을 수 없습니다.' },
        };
      }

      return fetchApi<{ connected: boolean }>('/email/test-connection', {
        method: 'POST',
        body: JSON.stringify({
          account,
          type: request.type,
        }),
      });
    },

    // 모니터링 (백엔드 폴링 필요 - 현재 미구현)
    startMonitoring: async (_accountId: string): Promise<{ success: boolean }> => {
      return { success: true };
    },

    stopMonitoring: async (): Promise<{ success: boolean }> => {
      return { success: true };
    },

    // 진행률 콜백 등록
    onProgress: (callback: (progress: SendProgress) => void): (() => void) => {
      progressCallback = callback;
      return () => {
        progressCallback = null;
      };
    },

    // 새 메일 콜백 등록
    onNewMail: (_callback: (mail: ReceivedEmail) => void): (() => void) => {
      return () => {};
    },
  },

  file: {
    // 파일 선택 (브라우저 File API 사용)
    selectFile: async (_options?: { title?: string; filters?: Array<{ name: string; extensions: string[] }> }): Promise<{ success: boolean; data?: { filePaths: string[]; canceled: boolean } }> => {
      return { success: true, data: { filePaths: [], canceled: true } };
    },

    selectFiles: async (_options?: { title?: string; filters?: Array<{ name: string; extensions: string[] }> }): Promise<{ success: boolean; data?: { filePaths: string[]; canceled: boolean } }> => {
      return { success: true, data: { filePaths: [], canceled: true } };
    },

    importExcel: async (): Promise<{ success: boolean; data?: { data: Record<string, string>[]; columns: string[]; rowCount: number }; error?: { code: string; message: string } }> => {
      return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.xlsx,.xls';
        
        input.onchange = async (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (!file) {
            resolve({ success: false, error: { code: 'CANCELED', message: '파일 선택이 취소되었습니다.' } });
            return;
          }

          try {
            const ExcelJS = await import('exceljs');
            const workbook = new ExcelJS.Workbook();
            const arrayBuffer = await file.arrayBuffer();
            await workbook.xlsx.load(arrayBuffer);
            
            const worksheet = workbook.worksheets[0];
            if (!worksheet) {
              resolve({ success: false, error: { code: 'EMPTY_FILE', message: '워크시트가 비어있습니다.' } });
              return;
            }

            const columns: string[] = [];
            const data: Record<string, string>[] = [];

            // 첫 번째 행을 헤더로 사용
            const headerRow = worksheet.getRow(1);
            headerRow.eachCell((cell, colNumber) => {
              const value = cell.value?.toString() || `Column${colNumber}`;
              columns.push(value);
            });

            if (columns.length === 0) {
              resolve({ success: false, error: { code: 'NO_COLUMNS', message: '컬럼을 찾을 수 없습니다.' } });
              return;
            }

            // 데이터 행 읽기 (2번째 행부터)
            for (let rowIndex = 2; rowIndex <= worksheet.rowCount; rowIndex++) {
              const row = worksheet.getRow(rowIndex);
              const rowData: Record<string, string> = {};
              let hasData = false;

              columns.forEach((col, idx) => {
                const cell = row.getCell(idx + 1);
                const value = cell.value?.toString() || '';
                rowData[col] = value;
                if (value) hasData = true;
              });

              if (hasData) {
                data.push(rowData);
              }
            }

            resolve({
              success: true,
              data: { data, columns, rowCount: data.length },
            });
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Excel 파일 파싱 실패';
            resolve({ success: false, error: { code: 'PARSE_ERROR', message } });
          }
        };

        input.oncancel = () => {
          resolve({ success: false, error: { code: 'CANCELED', message: '파일 선택이 취소되었습니다.' } });
        };

        input.click();
      });
    },

    importCsv: async (): Promise<{ success: boolean; data?: { data: Record<string, string>[]; columns: string[]; rowCount: number }; error?: { code: string; message: string } }> => {
      return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.csv';
        
        input.onchange = async (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (!file) {
            resolve({ success: false, error: { code: 'CANCELED', message: '파일 선택이 취소되었습니다.' } });
            return;
          }

          try {
            const Papa = await import('papaparse');
            const text = await file.text();
            
            const result = Papa.default.parse<Record<string, string>>(text, {
              header: true,
              skipEmptyLines: true,
            });

            if (result.errors.length > 0) {
              resolve({ success: false, error: { code: 'PARSE_ERROR', message: result.errors[0].message } });
              return;
            }

            const columns = result.meta.fields || [];
            const data = result.data;

            if (columns.length === 0) {
              resolve({ success: false, error: { code: 'NO_COLUMNS', message: '컬럼을 찾을 수 없습니다.' } });
              return;
            }

            resolve({
              success: true,
              data: { data, columns, rowCount: data.length },
            });
          } catch (err) {
            const message = err instanceof Error ? err.message : 'CSV 파일 파싱 실패';
            resolve({ success: false, error: { code: 'PARSE_ERROR', message } });
          }
        };

        input.oncancel = () => {
          resolve({ success: false, error: { code: 'CANCELED', message: '파일 선택이 취소되었습니다.' } });
        };

        input.click();
      });
    },

    exportCsv: async (data: Record<string, unknown>[], filename?: string): Promise<{ success: boolean; data?: string }> => {
      try {
        const Papa = await import('papaparse');
        const csv = Papa.default.unparse(data);
        
        // 다운로드
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename || 'export.csv';
        link.click();
        URL.revokeObjectURL(url);
        
        return { success: true, data: filename };
      } catch (err) {
        return { success: false };
      }
    },
  },

  store: {
    get: async <T = unknown>(key: string): Promise<T | undefined> => {
      return getFromStorage<T | undefined>(key, undefined);
    },

    set: async <T = unknown>(key: string, value: T): Promise<void> => {
      setToStorage(key, value);
    },

    delete: async (key: string): Promise<void> => {
      localStorage.removeItem(key);
    },

    clear: async (): Promise<void> => {
      Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
    },

    getSettings: async (): Promise<AppSettings> => {
      return getFromStorage<AppSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    },

    setSettings: async (settings: Partial<AppSettings>): Promise<void> => {
      const current = getFromStorage<AppSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
      setToStorage(STORAGE_KEYS.SETTINGS, { ...current, ...settings });
    },
  },

  window: {
    minimize: () => {},
    maximize: () => {},
    close: () => {},
  },

  dialog: {
    showOpen: async (_options: { title?: string; filters?: Array<{ name: string; extensions: string[] }> }): Promise<{ success: boolean; data?: { filePaths: string[]; canceled: boolean } }> => {
      return { success: true, data: { filePaths: [], canceled: true } };
    },

    showSave: async (_options: { title?: string; defaultPath?: string }): Promise<{ success: boolean; data?: string | null }> => {
      return { success: true, data: null };
    },

    showMessage: async (options: { type: 'info' | 'warning' | 'error'; title: string; message: string }): Promise<void> => {
      alert(`${options.title}\n\n${options.message}`);
    },
  },
};

// 타입 안전한 API 호출 헬퍼
export const safeApiCall = async <T>(
  apiCall: () => Promise<T>,
  fallback?: T
): Promise<T | undefined> => {
  try {
    return await apiCall();
  } catch (error) {
    console.error('API call failed:', error);
    return fallback;
  }
};
