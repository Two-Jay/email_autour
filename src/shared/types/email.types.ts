export interface EmailAccount {
  id: string;
  name: string;
  email: string;
  password: string; // 암호화된 상태로 저장
  smtp: {
    host: string;
    port: number;
    secure: boolean;
  };
  imap: {
    host: string;
    port: number;
    tls: boolean;
  };
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmailRecipient {
  id: string;
  email: string;
  name?: string;
  variables?: Record<string, string>;
  groupId?: string; // 소속 그룹 ID
}

export interface RecipientGroup {
  id: string;
  name: string;
  description?: string;
  color: string; // 그룹 색상 (UI 표시용)
  createdAt: string;
  updatedAt: string;
}

export interface EmailAttachment {
  id: string;
  filename: string;
  path?: string;
  content?: string; // Base64 encoded content
  size: number;
  mimeType: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string; // HTML content
  variables: string[]; // 사용되는 변수 목록 (예: ['이름', '회사', '금액'])
  createdAt: string;
  updatedAt: string;
}

export interface EmailData {
  accountId: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string; // HTML
  attachments?: EmailAttachment[];
  replyTo?: string;
  // 수신자별 변수 (이메일 주소를 키로)
  recipientVariables?: Record<string, Record<string, string>>;
}

export interface BulkEmailData {
  accountId: string;
  recipients: EmailRecipient[];
  template: EmailTemplate;
  attachments?: EmailAttachment[];
  options: SendOptions;
  cc?: string[];
  bcc?: string[];
}

export interface SendOptions {
  randomSleep: boolean;
  sleepMin: number; // seconds
  sleepMax: number; // seconds
  maxPerHour: number; // 0 = unlimited
  onFailure: 'retry' | 'skip' | 'stop';
  maxRetries: number;
}

export const SendStatus = {
  PENDING: 'pending',
  SENDING: 'sending',
  SUCCESS: 'success',
  FAILED: 'failed',
  RETRYING: 'retrying',
} as const;
export type SendStatus = (typeof SendStatus)[keyof typeof SendStatus];

export interface SendResult {
  success: boolean;
  recipient: EmailRecipient;
  status: SendStatus;
  error?: string;
  timestamp: string;
  retryCount?: number;
}

export interface BulkSendResult {
  total: number;
  success: number;
  failed: number;
  results: SendResult[];
}

export interface SendProgress {
  total: number;
  sent: number;
  failed: number;
  current?: EmailRecipient;
  percentage: number;
}

export interface ReceivedEmail {
  id: string;
  messageId: string;
  accountId: string;
  from: {
    email: string;
    name?: string;
  };
  to: string[];
  cc?: string[];
  subject: string;
  body: string; // HTML
  textBody?: string;
  attachments: EmailAttachment[];
  date: string;
  isRead: boolean;
  flags: string[];
}

export interface EmailFilter {
  id: string;
  name: string;
  conditions: FilterCondition[];
  actions: FilterAction[];
  isActive: boolean;
}

export interface FilterCondition {
  field: 'from' | 'to' | 'subject' | 'body';
  operator: 'contains' | 'equals' | 'startsWith' | 'endsWith' | 'regex';
  value: string;
}

export interface FilterAction {
  type: 'notify' | 'markRead' | 'forward' | 'label';
  value?: string;
}

export interface EmailHistory {
  id: string;
  accountId: string;
  type: 'single' | 'bulk';
  status: SendStatus;
  recipients: EmailRecipient[];
  subject: string;
  templateId?: string;
  sentAt: string;
  result?: SendResult | BulkSendResult;
}
