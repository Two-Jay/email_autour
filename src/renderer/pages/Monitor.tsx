import { useEffect, useState } from 'react';
import { Play, Pause, RefreshCw, Mail, Paperclip, Eye } from 'lucide-react';
import { Button, Select, Table, Badge, Modal, ListItemSkeleton } from '@/components/ui';
import { useEmailStore, useSettingsStore } from '@/stores';
import { formatDate, truncate } from '@/lib/utils';
import type { ReceivedEmail } from '@shared/types/email.types';

export const Monitor = () => {
  const {
    receivedEmails,
    loadReceivedEmails,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
  } = useEmailStore();
  const { settings } = useSettingsStore();

  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<ReceivedEmail | null>(null);

  const accountOptions = settings.accounts.map((acc) => ({
    value: acc.id,
    label: `${acc.name} (${acc.email})`,
  }));

  // 기본 계정 선택
  useEffect(() => {
    if (!selectedAccountId && settings.accounts.length > 0) {
      const defaultAccount = settings.accounts.find((a) => a.isDefault) || settings.accounts[0];
      setSelectedAccountId(defaultAccount.id);
    }
  }, [settings.accounts, selectedAccountId]);

  // 메일 불러오기
  const handleRefresh = async () => {
    if (!selectedAccountId) return;
    setIsLoading(true);
    await loadReceivedEmails(selectedAccountId);
    setIsLoading(false);
  };

  // 모니터링 토글
  const handleToggleMonitoring = async () => {
    if (!selectedAccountId) return;
    if (isMonitoring) {
      await stopMonitoring();
    } else {
      await startMonitoring(selectedAccountId);
    }
  };

  // 이메일 상세 보기
  const handleViewEmail = (email: ReceivedEmail) => {
    setSelectedEmail(email);
    setShowDetailModal(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">메일 모니터링</h1>
          <p className="text-foreground-muted mt-1">
            받은 메일함을 모니터링하세요
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isMonitoring && (
            <Badge variant="success" className="animate-pulse">
              모니터링 중
            </Badge>
          )}
        </div>
      </div>

      {/* 컨트롤 */}
      <div className="flex items-center gap-4 p-4 rounded-xl border border-border bg-background-secondary">
        <div className="flex-1 max-w-xs">
          <Select
            options={accountOptions}
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            placeholder="계정을 선택하세요"
          />
        </div>
        <Button
          variant="secondary"
          onClick={handleRefresh}
          loading={isLoading}
          disabled={!selectedAccountId}
          leftIcon={<RefreshCw className="h-4 w-4" />}
        >
          새로고침
        </Button>
        <Button
          variant={isMonitoring ? 'danger' : 'primary'}
          onClick={handleToggleMonitoring}
          disabled={!selectedAccountId}
          leftIcon={isMonitoring ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        >
          {isMonitoring ? '중지' : '시작'}
        </Button>
      </div>

      {/* 메일 목록 */}
      <div className="rounded-xl border border-border bg-background-secondary overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, i) => (
              <ListItemSkeleton key={i} />
            ))}
          </div>
        ) : receivedEmails.length > 0 ? (
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.Head>보낸 사람</Table.Head>
                <Table.Head>제목</Table.Head>
                <Table.Head>날짜</Table.Head>
                <Table.Head align="center">첨부</Table.Head>
                <Table.Head align="right">작업</Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {receivedEmails.map((email) => (
                <Table.Row
                  key={email.id}
                  onClick={() => handleViewEmail(email)}
                  className="cursor-pointer"
                >
                  <Table.Cell>
                    <div>
                      <p className="font-medium">{email.from.name || email.from.email}</p>
                      {email.from.name && (
                        <p className="text-sm text-foreground-muted">{email.from.email}</p>
                      )}
                    </div>
                  </Table.Cell>
                  <Table.Cell className="max-w-[300px]">
                    <p className="truncate">{email.subject}</p>
                  </Table.Cell>
                  <Table.Cell className="text-foreground-muted whitespace-nowrap">
                    {formatDate(email.date, 'short')}
                  </Table.Cell>
                  <Table.Cell align="center">
                    {email.attachments.length > 0 ? (
                      <Badge size="sm">
                        <Paperclip className="h-3 w-3 mr-1" />
                        {email.attachments.length}
                      </Badge>
                    ) : (
                      <span className="text-foreground-muted">-</span>
                    )}
                  </Table.Cell>
                  <Table.Cell align="right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewEmail(email);
                      }}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        ) : (
          <div className="py-12 text-center text-foreground-muted">
            <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>메일이 없습니다.</p>
            <p className="text-sm mt-1">새로고침 버튼을 눌러 메일을 불러오세요.</p>
          </div>
        )}
      </div>

      {/* 이메일 상세 모달 */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="메일 상세"
        size="full"
      >
        {selectedEmail && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-foreground-muted">보낸 사람</p>
                <p className="font-medium">
                  {selectedEmail.from.name || selectedEmail.from.email}
                </p>
                {selectedEmail.from.name && (
                  <p className="text-sm text-foreground-muted">
                    {selectedEmail.from.email}
                  </p>
                )}
              </div>
              <div>
                <p className="text-sm text-foreground-muted">날짜</p>
                <p className="font-medium">{formatDate(selectedEmail.date)}</p>
              </div>
            </div>

            <div>
              <p className="text-sm text-foreground-muted">제목</p>
              <p className="font-medium">{selectedEmail.subject}</p>
            </div>

            {selectedEmail.attachments.length > 0 && (
              <div>
                <p className="text-sm text-foreground-muted mb-2">
                  첨부파일 ({selectedEmail.attachments.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedEmail.attachments.map((att) => (
                    <Badge key={att.id}>
                      <Paperclip className="h-3 w-3 mr-1" />
                      {att.filename}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="text-sm text-foreground-muted mb-2">본문</p>
              <div
                className="p-4 bg-white text-black rounded-lg prose prose-sm max-w-none max-h-[400px] overflow-y-auto"
                dangerouslySetInnerHTML={{ __html: selectedEmail.body }}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
