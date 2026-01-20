export interface AppSettings {
  accounts: AccountSettings[];
  send: SendSettings;
  monitoring: MonitoringSettings;
  data: DataSettings;
  ui: UISettings;
}

export interface AccountSettings {
  id: string;
  name: string; // 계정 관리용 이름 (예: "회사 메일")
  senderName?: string; // 발신자 이름 (예: "홍길동") - From 헤더에 표시
  email: string;
  encryptedPassword: string;
  smtp: SMTPSettings;
  imap: IMAPSettings;
  isDefault: boolean;
}

export interface SMTPSettings {
  host: string;
  port: number;
  secure: boolean; // true for 465, false for other ports
}

export interface IMAPSettings {
  host: string;
  port: number;
  tls: boolean;
}

export interface SendSettings {
  randomSleep: boolean;
  sleepMin: number; // 최소 딜레이 (초)
  sleepMax: number; // 최대 딜레이 (초)
  maxPerHour: number; // 시간당 최대 발송 (0 = 무제한)
  onFailure: 'retry' | 'skip' | 'stop';
  maxRetries: number;
}

export interface MonitoringSettings {
  interval: number; // 체크 간격 (분)
  autoStart: boolean; // 앱 시작 시 자동 모니터링
}

export interface DataSettings {
  defaultEncoding: 'utf-8' | 'euc-kr' | 'auto';
}

export type Theme = 'dark' | 'light';
export type FontFamily = 'Pretendard' | 'Noto Sans KR' | 'IBM Plex Sans KR' | 'system';
export type FontSize = 'sm' | 'md' | 'lg';

export interface UISettings {
  theme: Theme;
  fontFamily: FontFamily;
  fontSize: FontSize;
}

export const DEFAULT_SETTINGS: AppSettings = {
  accounts: [],
  send: {
    randomSleep: true,
    sleepMin: 0.2,
    sleepMax: 2.0,
    maxPerHour: 100,
    onFailure: 'retry',
    maxRetries: 3,
  },
  monitoring: {
    interval: 5,
    autoStart: false,
  },
  data: {
    defaultEncoding: 'utf-8',
  },
  ui: {
    theme: 'dark',
    fontFamily: 'Pretendard',
    fontSize: 'md',
  },
};

// SMTP 프리셋
export const SMTP_PRESETS = {
  gmail: {
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
  },
  naver: {
    host: 'smtp.naver.com',
    port: 465,
    secure: true,
  },
  daum: {
    host: 'smtp.daum.net',
    port: 465,
    secure: true,
  },
  outlook: {
    host: 'smtp.office365.com',
    port: 587,
    secure: false,
  },
} as const;

// IMAP 프리셋
export const IMAP_PRESETS = {
  gmail: {
    host: 'imap.gmail.com',
    port: 993,
    tls: true,
  },
  naver: {
    host: 'imap.naver.com',
    port: 993,
    tls: true,
  },
  daum: {
    host: 'imap.daum.net',
    port: 993,
    tls: true,
  },
  outlook: {
    host: 'outlook.office365.com',
    port: 993,
    tls: true,
  },
} as const;
