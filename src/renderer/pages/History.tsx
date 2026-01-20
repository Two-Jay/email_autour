import { useEffect, useState, useMemo } from 'react';
import { Search, Download, Eye, CheckCircle, XCircle, Clock } from 'lucide-react';
import { Button, Input, Select, Table, Badge, Modal } from '@/components/ui';
import { useEmailStore } from '@/stores';
import { useFileImport } from '@/hooks/useFileImport';
import { formatDate, cn } from '@/lib/utils';
import { SEND_STATUS_LABELS } from '@/lib/constants';
import type { EmailHistory, SendStatus } from '@shared/types/email.types';

const statusVariants: Record<SendStatus, 'default' | 'success' | 'error' | 'warning' | 'info'> = {
  pending: 'default',
  sending: 'info',
  success: 'success',
  failed: 'error',
  retrying: 'warning',
};

const statusIcons: Record<SendStatus, React.ReactNode> = {
  pending: <Clock className="h-4 w-4" />,
  sending: <Clock className="h-4 w-4" />,
  success: <CheckCircle className="h-4 w-4" />,
  failed: <XCircle className="h-4 w-4" />,
  retrying: <Clock className="h-4 w-4" />,
};

export const History = () => {
  const { history, historyTotal, loadHistory } = useEmailStore();
  const { exportCsv } = useFileImport();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<EmailHistory | null>(null);

  useEffect(() => {
    loadHistory({ limit: 100 });
  }, [loadHistory]);

  // 필터링
  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const matchesSearch =
        !searchTerm ||
        item.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.recipients.some((r) => r.email.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesStatus = !statusFilter || item.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [history, searchTerm, statusFilter]);

  // 상세 보기
  const handleViewDetail = (item: EmailHistory) => {
    setSelectedHistory(item);
    setShowDetailModal(true);
  };

  // 내보내기
  const handleExport = async () => {
    const data = history.map((item) => ({
      날짜: formatDate(item.sentAt),
      제목: item.subject,
      수신자: item.recipients.map((r) => r.email).join(', '),
      수신자수: item.recipients.length,
      타입: item.type === 'bulk' ? '대량 발송' : '단일 발송',
      상태: SEND_STATUS_LABELS[item.status],
    }));
    await exportCsv(data, 'email-history.csv');
  };

  const statusOptions = [
    { value: '', label: '전체 상태' },
    { value: 'success', label: '성공' },
    { value: 'failed', label: '실패' },
    { value: 'pending', label: '대기' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">발송 기록</h1>
          <p className="text-foreground-muted mt-1">
            이메일 발송 이력을 확인하세요
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={handleExport}
          disabled={history.length === 0}
          leftIcon={<Download className="h-4 w-4" />}
        >
          내보내기
        </Button>
      </div>

      {/* 검색 및 필터 */}
      <div className="flex items-center gap-4">
        <div className="flex-1 max-w-md">
          <Input
            placeholder="제목 또는 수신자로 검색"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-40">
          <Select
            options={statusOptions}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
        <span className="text-foreground-muted">
          {filteredHistory.length} / {historyTotal}건
        </span>
      </div>

      {/* 발송 기록 테이블 */}
      <div className="rounded-xl border border-border bg-background-secondary overflow-hidden">
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.Head>날짜</Table.Head>
              <Table.Head>제목</Table.Head>
              <Table.Head>수신자</Table.Head>
              <Table.Head>타입</Table.Head>
              <Table.Head>상태</Table.Head>
              <Table.Head align="right">작업</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {filteredHistory.length > 0 ? (
              filteredHistory.map((item) => (
                <Table.Row key={item.id}>
                  <Table.Cell className="text-foreground-muted whitespace-nowrap">
                    {formatDate(item.sentAt, 'short')}
                  </Table.Cell>
                  <Table.Cell className="font-medium truncate max-w-[200px]">
                    {item.subject}
                  </Table.Cell>
                  <Table.Cell>
                    <span className="text-foreground-muted">
                      {item.recipients.length}명
                    </span>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge size="sm" variant={item.type === 'bulk' ? 'info' : 'default'}>
                      {item.type === 'bulk' ? '대량' : '단일'}
                    </Badge>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge size="sm" variant={statusVariants[item.status]}>
                      <span className="flex items-center gap-1">
                        {statusIcons[item.status]}
                        {SEND_STATUS_LABELS[item.status]}
                      </span>
                    </Badge>
                  </Table.Cell>
                  <Table.Cell align="right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewDetail(item)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))
            ) : (
              <Table.Empty
                message={searchTerm || statusFilter ? '검색 결과가 없습니다.' : '발송 기록이 없습니다.'}
                colSpan={6}
              />
            )}
          </Table.Body>
        </Table>
      </div>

      {/* 상세 보기 모달 */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="발송 상세"
        size="lg"
      >
        {selectedHistory && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-foreground-muted">발송일시</p>
                <p className="font-medium">{formatDate(selectedHistory.sentAt)}</p>
              </div>
              <div>
                <p className="text-sm text-foreground-muted">상태</p>
                <Badge variant={statusVariants[selectedHistory.status]}>
                  {SEND_STATUS_LABELS[selectedHistory.status]}
                </Badge>
              </div>
            </div>

            <div>
              <p className="text-sm text-foreground-muted">제목</p>
              <p className="font-medium">{selectedHistory.subject}</p>
            </div>

            <div>
              <p className="text-sm text-foreground-muted mb-2">
                수신자 ({selectedHistory.recipients.length}명)
              </p>
              <div className="max-h-40 overflow-y-auto space-y-1">
                {selectedHistory.recipients.map((recipient, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 bg-background-tertiary rounded"
                  >
                    <span>{recipient.email}</span>
                    {recipient.name && (
                      <span className="text-foreground-muted">{recipient.name}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {selectedHistory.result && 'total' in selectedHistory.result && (
              <div className="grid grid-cols-3 gap-4 p-4 bg-background-tertiary rounded-lg">
                <div className="text-center">
                  <p className="text-2xl font-bold">{selectedHistory.result.total}</p>
                  <p className="text-sm text-foreground-muted">총 발송</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-success">
                    {selectedHistory.result.success}
                  </p>
                  <p className="text-sm text-foreground-muted">성공</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-error">
                    {selectedHistory.result.failed}
                  </p>
                  <p className="text-sm text-foreground-muted">실패</p>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
