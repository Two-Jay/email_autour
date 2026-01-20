import { z } from 'zod';

export const emailAddressSchema = z.string().email('유효한 이메일 주소를 입력하세요');

export const emailRecipientSchema = z.object({
  id: z.string(),
  email: emailAddressSchema,
  name: z.string().optional(),
  variables: z.record(z.string()).optional(),
});

export const emailAttachmentSchema = z.object({
  id: z.string(),
  filename: z.string().min(1, '파일명은 필수입니다'),
  path: z.string().min(1, '파일 경로는 필수입니다'),
  size: z.number().min(0),
  mimeType: z.string(),
});

export const emailTemplateSchema = z.object({
  id: z.string(),
  name: z.string().min(1, '템플릿 이름은 필수입니다'),
  subject: z.string().min(1, '제목은 필수입니다'),
  body: z.string().min(1, '본문은 필수입니다'),
  variables: z.array(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const emailDataSchema = z.object({
  accountId: z.string().min(1, '발신 계정을 선택하세요'),
  to: z.array(emailAddressSchema).min(1, '수신자를 1명 이상 입력하세요'),
  cc: z.array(emailAddressSchema).optional(),
  bcc: z.array(emailAddressSchema).optional(),
  subject: z.string().min(1, '제목을 입력하세요'),
  body: z.string().min(1, '본문을 입력하세요'),
  attachments: z.array(emailAttachmentSchema).optional(),
  replyTo: emailAddressSchema.optional(),
});

export const sendOptionsSchema = z.object({
  randomSleep: z.boolean(),
  sleepMin: z.number().min(0).max(60),
  sleepMax: z.number().min(0).max(300),
  maxPerHour: z.number().min(0).max(1000),
  onFailure: z.enum(['retry', 'skip', 'stop']),
  maxRetries: z.number().min(0).max(10),
});

export const bulkEmailDataSchema = z.object({
  accountId: z.string().min(1, '발신 계정을 선택하세요'),
  recipients: z.array(emailRecipientSchema).min(1, '수신자를 1명 이상 추가하세요'),
  template: emailTemplateSchema,
  attachments: z.array(emailAttachmentSchema).optional(),
  options: sendOptionsSchema,
});

export const filterConditionSchema = z.object({
  field: z.enum(['from', 'to', 'subject', 'body']),
  operator: z.enum(['contains', 'equals', 'startsWith', 'endsWith', 'regex']),
  value: z.string().min(1, '조건 값을 입력하세요'),
});

export const filterActionSchema = z.object({
  type: z.enum(['notify', 'markRead', 'forward', 'label']),
  value: z.string().optional(),
});

export const emailFilterSchema = z.object({
  id: z.string(),
  name: z.string().min(1, '필터 이름은 필수입니다'),
  conditions: z.array(filterConditionSchema).min(1, '조건을 1개 이상 추가하세요'),
  actions: z.array(filterActionSchema).min(1, '액션을 1개 이상 추가하세요'),
  isActive: z.boolean(),
});

// Type exports
export type EmailRecipientInput = z.infer<typeof emailRecipientSchema>;
export type EmailAttachmentInput = z.infer<typeof emailAttachmentSchema>;
export type EmailTemplateInput = z.infer<typeof emailTemplateSchema>;
export type EmailDataInput = z.infer<typeof emailDataSchema>;
export type SendOptionsInput = z.infer<typeof sendOptionsSchema>;
export type BulkEmailDataInput = z.infer<typeof bulkEmailDataSchema>;
export type FilterConditionInput = z.infer<typeof filterConditionSchema>;
export type FilterActionInput = z.infer<typeof filterActionSchema>;
export type EmailFilterInput = z.infer<typeof emailFilterSchema>;
