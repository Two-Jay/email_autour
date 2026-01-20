import type {
  EmailData,
  BulkEmailData,
  SendResult,
  BulkSendResult,
  SendProgress,
  ReceivedEmail,
  EmailHistory,
} from './email.types';
import type { AppSettings } from './settings.types';

// IPC Response 타입
export interface IpcResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

// Email IPC Types
export interface EmailSendRequest extends EmailData {}
export interface EmailSendResponse extends IpcResponse<SendResult> {}

export interface BulkEmailSendRequest extends BulkEmailData {}
export interface BulkEmailSendResponse extends IpcResponse<BulkSendResult> {}

export interface EmailFetchRequest {
  accountId: string;
  folder?: string;
  limit?: number;
  offset?: number;
}
export interface EmailFetchResponse extends IpcResponse<ReceivedEmail[]> {}

export interface TestConnectionRequest {
  accountId: string;
  type: 'smtp' | 'imap';
}
export interface TestConnectionResponse extends IpcResponse<{ connected: boolean }> {}

// File IPC Types
export interface FileImportRequest {
  encoding?: 'utf-8' | 'euc-kr' | 'auto';
}

export interface FileImportResponse<T = Record<string, string>[]> extends IpcResponse<{
  data: T;
  columns: string[];
  rowCount: number;
}> {}

export interface FileSelectRequest {
  title?: string;
  filters?: Array<{
    name: string;
    extensions: string[];
  }>;
  properties?: Array<'openFile' | 'openDirectory' | 'multiSelections'>;
}

export interface FileSelectResponse extends IpcResponse<{
  filePaths: string[];
  canceled: boolean;
}> {}

// Store IPC Types
export interface StoreGetRequest {
  key: string;
}
export interface StoreGetResponse<T = unknown> extends IpcResponse<T> {}

export interface StoreSetRequest<T = unknown> {
  key: string;
  value: T;
}
export interface StoreSetResponse extends IpcResponse<void> {}

// History IPC Types
export interface HistoryGetRequest {
  limit?: number;
  offset?: number;
  filter?: {
    status?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
  };
}
export interface HistoryGetResponse extends IpcResponse<{
  items: EmailHistory[];
  total: number;
}> {}

// Electron API 타입 정의 (Renderer에서 사용)
export interface ElectronAPI {
  email: {
    send: (data: EmailSendRequest) => Promise<EmailSendResponse>;
    sendBulk: (data: BulkEmailSendRequest) => Promise<BulkEmailSendResponse>;
    fetch: (data: EmailFetchRequest) => Promise<EmailFetchResponse>;
    testConnection: (data: TestConnectionRequest) => Promise<TestConnectionResponse>;
    startMonitoring: (accountId: string) => Promise<IpcResponse>;
    stopMonitoring: () => Promise<IpcResponse>;
    onProgress: (callback: (progress: SendProgress) => void) => () => void;
    onNewMail: (callback: (mail: ReceivedEmail) => void) => () => void;
  };
  file: {
    importExcel: (options?: FileImportRequest) => Promise<FileImportResponse>;
    importCsv: (options?: FileImportRequest) => Promise<FileImportResponse>;
    exportCsv: (data: Record<string, unknown>[], filename?: string) => Promise<IpcResponse<string>>;
    selectFile: (options?: FileSelectRequest) => Promise<FileSelectResponse>;
    selectFiles: (options?: FileSelectRequest) => Promise<FileSelectResponse>;
  };
  store: {
    get: <T = unknown>(key: string) => Promise<T | undefined>;
    set: <T = unknown>(key: string, value: T) => Promise<void>;
    delete: (key: string) => Promise<void>;
    clear: () => Promise<void>;
    getSettings: () => Promise<AppSettings>;
    setSettings: (settings: Partial<AppSettings>) => Promise<void>;
  };
  window: {
    minimize: () => void;
    maximize: () => void;
    close: () => void;
  };
  dialog: {
    showOpen: (options: FileSelectRequest) => Promise<FileSelectResponse>;
    showSave: (options: { title?: string; defaultPath?: string }) => Promise<IpcResponse<string | null>>;
    showMessage: (options: { type: 'info' | 'warning' | 'error'; title: string; message: string }) => Promise<void>;
  };
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
