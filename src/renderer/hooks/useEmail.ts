import { useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { useEmailStore, useSettingsStore } from '@/stores';
import { useToast } from './useToast';
import type { EmailData, BulkEmailData, SendProgress } from '@shared/types/email.types';

export const useEmail = () => {
  const [isSending, setIsSending] = useState(false);
  const [progress, setProgress] = useState<SendProgress | null>(null);
  const { addHistory, attachments, clearAttachments } = useEmailStore();
  const { settings } = useSettingsStore();
  const { success, error } = useToast();

  // 단일 이메일 발송
  const sendEmail = useCallback(
    async (data: Omit<EmailData, 'accountId'>, accountId?: string) => {
      const targetAccountId = accountId || settings.accounts.find((a) => a.isDefault)?.id;

      if (!targetAccountId) {
        error('발신 계정을 선택해주세요.');
        return null;
      }

      setIsSending(true);

      try {
        const response = await api.email.send({
          ...data,
          accountId: targetAccountId,
          attachments: attachments.length > 0 ? attachments : undefined,
        });

        if (response.success && response.data) {
          success('이메일이 발송되었습니다.');
          addHistory({
            accountId: targetAccountId,
            type: 'single',
            status: 'success',
            recipients: [{ id: '', email: data.to[0] }],
            subject: data.subject,
            sentAt: new Date().toISOString(),
            result: response.data,
          });
          clearAttachments();
          return response.data;
        } else {
          error(response.error?.message || '발송에 실패했습니다.');
          return null;
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        error(message);
        return null;
      } finally {
        setIsSending(false);
      }
    },
    [settings.accounts, attachments, addHistory, clearAttachments, success, error]
  );

  // 대량 이메일 발송
  const sendBulkEmails = useCallback(
    async (data: Omit<BulkEmailData, 'accountId' | 'options'>, accountId?: string) => {
      const targetAccountId = accountId || settings.accounts.find((a) => a.isDefault)?.id;

      if (!targetAccountId) {
        error('발신 계정을 선택해주세요.');
        return null;
      }

      setIsSending(true);
      setProgress({ total: data.recipients.length, sent: 0, failed: 0, percentage: 0 });

      // 진행률 리스너 등록
      const unsubscribe = api.email.onProgress((p) => {
        setProgress(p);
      });

      try {
        const response = await api.email.sendBulk({
          ...data,
          accountId: targetAccountId,
          attachments: attachments.length > 0 ? attachments : undefined,
          options: settings.send,
        });

        if (response.success && response.data) {
          const result = response.data;
          success(`발송 완료: 성공 ${result.success}건, 실패 ${result.failed}건`);
          addHistory({
            accountId: targetAccountId,
            type: 'bulk',
            status: result.failed === 0 ? 'success' : result.success === 0 ? 'failed' : 'success',
            recipients: data.recipients,
            subject: data.template.subject,
            templateId: data.template.id,
            sentAt: new Date().toISOString(),
            result,
          });
          clearAttachments();
          return result;
        } else {
          error(response.error?.message || '발송에 실패했습니다.');
          return null;
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        error(message);
        return null;
      } finally {
        unsubscribe();
        setIsSending(false);
        setProgress(null);
      }
    },
    [settings.accounts, settings.send, attachments, addHistory, clearAttachments, success, error]
  );

  // 연결 테스트
  const testConnection = useCallback(
    async (accountId: string, type: 'smtp' | 'imap') => {
      try {
        const response = await api.email.testConnection({ accountId, type });
        if (response.success && response.data?.connected) {
          success(`${type.toUpperCase()} 연결 성공!`);
          return true;
        } else {
          error(response.error?.message || '연결에 실패했습니다.');
          return false;
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        error(message);
        return false;
      }
    },
    [success, error]
  );

  return {
    isSending,
    progress,
    sendEmail,
    sendBulkEmails,
    testConnection,
  };
};
