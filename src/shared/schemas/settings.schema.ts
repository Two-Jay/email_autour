import { z } from 'zod';

export const smtpSettingsSchema = z.object({
  host: z.string().min(1, 'SMTP 서버 주소를 입력하세요'),
  port: z.number().min(1).max(65535),
  secure: z.boolean(),
});

export const imapSettingsSchema = z.object({
  host: z.string().min(1, 'IMAP 서버 주소를 입력하세요'),
  port: z.number().min(1).max(65535),
  tls: z.boolean(),
});

export const accountSettingsSchema = z.object({
  id: z.string(),
  name: z.string().min(1, '계정 이름을 입력하세요'),
  email: z.string().email('유효한 이메일 주소를 입력하세요'),
  encryptedPassword: z.string(),
  smtp: smtpSettingsSchema,
  imap: imapSettingsSchema,
  isDefault: z.boolean(),
});

export const sendSettingsSchema = z.object({
  randomSleep: z.boolean(),
  sleepMin: z.number().min(0).max(60),
  sleepMax: z.number().min(0).max(300),
  maxPerHour: z.number().min(0).max(1000),
  onFailure: z.enum(['retry', 'skip', 'stop']),
  maxRetries: z.number().min(0).max(10),
}).refine(data => data.sleepMin <= data.sleepMax, {
  message: '최소 딜레이는 최대 딜레이보다 작거나 같아야 합니다',
  path: ['sleepMin'],
});

export const monitoringSettingsSchema = z.object({
  interval: z.number().min(1).max(60),
  autoStart: z.boolean(),
});

export const dataSettingsSchema = z.object({
  defaultEncoding: z.enum(['utf-8', 'euc-kr', 'auto']),
});

export const uiSettingsSchema = z.object({
  theme: z.enum(['dark', 'light']),
  fontFamily: z.enum(['Pretendard', 'Noto Sans KR', 'IBM Plex Sans KR', 'system']),
  fontSize: z.enum(['sm', 'md', 'lg']),
});

export const appSettingsSchema = z.object({
  accounts: z.array(accountSettingsSchema),
  send: sendSettingsSchema,
  monitoring: monitoringSettingsSchema,
  data: dataSettingsSchema,
  ui: uiSettingsSchema,
});

// Form schemas (암호화 전)
export const accountFormSchema = z.object({
  name: z.string().min(1, '계정 이름을 입력하세요'),
  email: z.string().email('유효한 이메일 주소를 입력하세요'),
  password: z.string().min(1, '앱 비밀번호를 입력하세요'),
  smtp: smtpSettingsSchema,
  imap: imapSettingsSchema,
  isDefault: z.boolean(),
});

// Type exports
export type SMTPSettingsInput = z.infer<typeof smtpSettingsSchema>;
export type IMAPSettingsInput = z.infer<typeof imapSettingsSchema>;
export type AccountSettingsInput = z.infer<typeof accountSettingsSchema>;
export type SendSettingsInput = z.infer<typeof sendSettingsSchema>;
export type MonitoringSettingsInput = z.infer<typeof monitoringSettingsSchema>;
export type DataSettingsInput = z.infer<typeof dataSettingsSchema>;
export type UISettingsInput = z.infer<typeof uiSettingsSchema>;
export type AppSettingsInput = z.infer<typeof appSettingsSchema>;
export type AccountFormInput = z.infer<typeof accountFormSchema>;
