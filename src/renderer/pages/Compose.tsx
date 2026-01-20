import { useState, useCallback } from 'react';
import { Send, Paperclip, X, Users, Eye } from 'lucide-react';
import { Button, Input, Select, Progress, Modal } from '@/components/ui';
import { EmailEditor } from '@/components/editor/EmailEditor';
import { useEmail } from '@/hooks/useEmail';
import { useEmailStore, useSettingsStore } from '@/stores';
import { cn, formatFileSize, isValidEmail, replaceTemplateVariables } from '@/lib/utils';
import { api } from '@/lib/api';
import { MAX_ATTACHMENT_SIZE, FILE_FILTERS } from '@/lib/constants';
import type { EmailRecipient } from '@shared/types/email.types';

export const Compose = () => {
  const [to, setTo] = useState('');
  const [toList, setToList] = useState<string[]>([]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const { isSending, progress, sendEmail, sendBulkEmails } = useEmail();
  const {
    templates,
    recipients,
    attachments,
    addAttachment,
    removeAttachment,
    clearAttachments,
  } = useEmailStore();
  const { settings } = useSettingsStore();

  const accountOptions = settings.accounts.map((acc) => ({
    value: acc.id,
    label: `${acc.name} (${acc.email})`,
  }));

  const templateOptions = [
    { value: '', label: '템플릿 선택 (선택사항)' },
    ...templates.map((t) => ({ value: t.id, label: t.name })),
  ];

  // 수신자 추가
  const handleAddRecipient = () => {
    if (to && isValidEmail(to) && !toList.includes(to)) {
      setToList([...toList, to]);
      setTo('');
    }
  };

  // 수신자 제거
  const handleRemoveRecipient = (email: string) => {
    setToList(toList.filter((e) => e !== email));
  };

  // 템플릿 선택
  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplateId(templateId);
    if (templateId) {
      const template = templates.find((t) => t.id === templateId);
      if (template) {
        setSubject(template.subject);
        setBody(template.body);
      }
    }
  };

  // 첨부파일 추가
  const handleAddAttachment = async () => {
    const response = await api.file.selectFiles({
      title: '첨부파일 선택',
      filters: FILE_FILTERS.ALL,
    });

    if (response.success && response.data && !response.data.canceled) {
      for (const filePath of response.data.filePaths) {
        // 파일 정보 가져오기 (실제로는 Main Process에서 처리)
        const filename = filePath.split(/[/\\]/).pop() || 'attachment';
        addAttachment({
          filename,
          path: filePath,
          size: 0, // 실제 크기는 Main에서 계산
          mimeType: 'application/octet-stream',
        });
      }
    }
  };

  // 총 첨부파일 크기
  const totalAttachmentSize = attachments.reduce((sum, att) => sum + att.size, 0);
  const isOverSizeLimit = totalAttachmentSize > MAX_ATTACHMENT_SIZE;

  // 단일 발송
  const handleSingleSend = async () => {
    if (toList.length === 0 || !subject || !body) return;

    await sendEmail(
      {
        to: toList,
        subject,
        body,
      },
      selectedAccountId || undefined
    );
  };

  // 대량 발송
  const handleBulkSend = async () => {
    if (recipients.length === 0 || !subject || !body) return;

    const template = templates.find((t) => t.id === selectedTemplateId);
    if (!template) {
      // 임시 템플릿 생성
      await sendBulkEmails(
        {
          recipients,
          template: {
            id: 'temp',
            name: 'Temporary',
            subject,
            body,
            variables: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
        selectedAccountId || undefined
      );
    } else {
      await sendBulkEmails({ recipients, template }, selectedAccountId || undefined);
    }
  };

  // 발송 실행
  const handleSend = () => {
    if (isBulkMode) {
      handleBulkSend();
    } else {
      handleSingleSend();
    }
  };

  // 미리보기 데이터
  const previewRecipient = recipients[0] || { email: 'example@email.com', variables: {} };
  const previewSubject = replaceTemplateVariables(subject, previewRecipient.variables || {});
  const previewBody = replaceTemplateVariables(body, previewRecipient.variables || {});

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">이메일 발송</h1>
          <p className="text-foreground-muted mt-1">
            {isBulkMode ? '등록된 수신자에게 대량 발송' : '직접 입력하여 이메일 발송'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={isBulkMode ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setIsBulkMode(!isBulkMode)}
            leftIcon={<Users className="h-4 w-4" />}
          >
            {isBulkMode ? '대량 발송 모드' : '단일 발송 모드'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 메인 영역 */}
        <div className="lg:col-span-2 space-y-4">
          {/* 발신 계정 */}
          <Select
            label="발신 계정"
            options={accountOptions}
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            placeholder="계정을 선택하세요"
          />

          {/* 수신자 (단일 모드) */}
          {!isBulkMode && (
            <div>
              <label className="block text-sm font-medium text-foreground-muted mb-1.5">
                수신자
              </label>
              <div className="flex gap-2">
                <Input
                  placeholder="이메일 주소 입력"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddRecipient()}
                />
                <Button onClick={handleAddRecipient} variant="secondary">
                  추가
                </Button>
              </div>
              {toList.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {toList.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-background-tertiary rounded-full text-sm"
                    >
                      {email}
                      <button
                        onClick={() => handleRemoveRecipient(email)}
                        className="text-foreground-muted hover:text-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 수신자 (대량 모드) */}
          {isBulkMode && (
            <div className="p-4 rounded-lg border border-border bg-background-tertiary">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">등록된 수신자</p>
                  <p className="text-sm text-foreground-muted">
                    {recipients.length}명의 수신자에게 발송됩니다
                  </p>
                </div>
                <Users className="h-8 w-8 text-foreground-muted" />
              </div>
            </div>
          )}

          {/* 템플릿 선택 */}
          <Select
            label="템플릿"
            options={templateOptions}
            value={selectedTemplateId}
            onChange={(e) => handleTemplateSelect(e.target.value)}
          />

          {/* 제목 */}
          <Input
            label="제목"
            placeholder="이메일 제목을 입력하세요"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />

          {/* 본문 (에디터) */}
          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1.5">
              본문
            </label>
            <div className="border border-border rounded-lg overflow-hidden bg-background">
              <EmailEditor content={body} onChange={setBody} />
            </div>
          </div>
        </div>

        {/* 사이드바 */}
        <div className="space-y-4">
          {/* 첨부파일 */}
          <div className="p-4 rounded-xl border border-border bg-background-secondary">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium">첨부파일</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleAddAttachment}
                leftIcon={<Paperclip className="h-4 w-4" />}
              >
                추가
              </Button>
            </div>
            {attachments.length > 0 ? (
              <div className="space-y-2">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between p-2 bg-background-tertiary rounded"
                  >
                    <div className="truncate flex-1 mr-2">
                      <p className="text-sm truncate">{att.filename}</p>
                      <p className="text-xs text-foreground-muted">
                        {formatFileSize(att.size)}
                      </p>
                    </div>
                    <button
                      onClick={() => removeAttachment(att.id)}
                      className="text-foreground-muted hover:text-error"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <div
                  className={cn(
                    'text-sm',
                    isOverSizeLimit ? 'text-error' : 'text-foreground-muted'
                  )}
                >
                  총 {formatFileSize(totalAttachmentSize)}
                  {isOverSizeLimit && ' (25MB 초과)'}
                </div>
              </div>
            ) : (
              <p className="text-sm text-foreground-muted text-center py-4">
                첨부파일이 없습니다
              </p>
            )}
          </div>

          {/* 발송 진행률 */}
          {progress && (
            <div className="p-4 rounded-xl border border-border bg-background-secondary">
              <h3 className="font-medium mb-3">발송 진행률</h3>
              <Progress value={progress.percentage} showLabel />
              <p className="text-sm text-foreground-muted mt-2">
                {progress.sent} / {progress.total} 발송 완료
              </p>
              {progress.failed > 0 && (
                <p className="text-sm text-error">
                  {progress.failed}건 실패
                </p>
              )}
            </div>
          )}

          {/* 발송 버튼 */}
          <div className="space-y-2">
            <Button
              className="w-full"
              onClick={handleSend}
              loading={isSending}
              disabled={
                isOverSizeLimit ||
                !subject ||
                !body ||
                (isBulkMode ? recipients.length === 0 : toList.length === 0)
              }
              leftIcon={<Send className="h-4 w-4" />}
            >
              {isBulkMode ? `${recipients.length}명에게 발송` : '발송'}
            </Button>
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => setShowPreview(true)}
              leftIcon={<Eye className="h-4 w-4" />}
            >
              미리보기
            </Button>
          </div>
        </div>
      </div>

      {/* 미리보기 모달 */}
      <Modal
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        title="이메일 미리보기"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <p className="text-sm text-foreground-muted">제목</p>
            <p className="font-medium">{previewSubject}</p>
          </div>
          <div>
            <p className="text-sm text-foreground-muted mb-2">본문</p>
            <div
              className="p-4 bg-white text-black rounded-lg prose prose-sm max-w-none"
              dangerouslySetInnerHTML={{ __html: previewBody }}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
