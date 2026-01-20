import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Upload,
  Trash2,
  Edit,
  Search,
  FileSpreadsheet,
  FileText,
  Download,
} from 'lucide-react';
import { Button, Input, Modal, ConfirmDialog, Table, Select, Badge } from '@/components/ui';
import { useEmailStore } from '@/stores';
import { useFileImport } from '@/hooks/useFileImport';
import { isValidEmail } from '@/lib/utils';
import type { EmailRecipient } from '@shared/types/email.types';

export const Recipients = () => {
  const {
    recipients,
    loadRecipients,
    addRecipient,
    addRecipients,
    updateRecipient,
    deleteRecipient,
    clearRecipients,
  } = useEmailStore();
  const { isImporting, importedData, importExcel, importCsv, exportCsv, clearImportedData } =
    useFileImport();

  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [editingRecipient, setEditingRecipient] = useState<EmailRecipient | null>(null);

  // 폼 상태
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [variables, setVariables] = useState<Record<string, string>>({});

  // 컬럼 매핑 상태
  const [emailColumn, setEmailColumn] = useState('');
  const [nameColumn, setNameColumn] = useState('');

  useEffect(() => {
    loadRecipients();
  }, [loadRecipients]);

  // 검색 필터링
  const filteredRecipients = useMemo(() => {
    if (!searchTerm) return recipients;
    const term = searchTerm.toLowerCase();
    return recipients.filter(
      (r) =>
        r.email.toLowerCase().includes(term) ||
        r.name?.toLowerCase().includes(term)
    );
  }, [recipients, searchTerm]);

  // 수신자 추가
  const handleAdd = () => {
    if (!email || !isValidEmail(email)) return;
    addRecipient({ email, name: name || undefined, variables: Object.keys(variables).length > 0 ? variables : undefined });
    setEmail('');
    setName('');
    setVariables({});
    setShowAddModal(false);
  };

  // 수신자 수정
  const handleEdit = () => {
    if (!editingRecipient || !email) return;
    updateRecipient(editingRecipient.id, {
      email,
      name: name || undefined,
      variables: Object.keys(variables).length > 0 ? variables : undefined,
    });
    setShowEditModal(false);
    setEditingRecipient(null);
  };

  // 수정 모달 열기
  const openEditModal = (recipient: EmailRecipient) => {
    setEditingRecipient(recipient);
    setEmail(recipient.email);
    setName(recipient.name || '');
    setVariables(recipient.variables || {});
    setShowEditModal(true);
  };

  // 파일 가져오기
  const handleImport = async (type: 'excel' | 'csv') => {
    if (type === 'excel') {
      await importExcel();
    } else {
      await importCsv();
    }
  };

  // 가져오기 적용
  const handleApplyImport = () => {
    if (!importedData || !emailColumn) return;

    const newRecipients = importedData.data
      .filter((row) => {
        const emailValue = row[emailColumn];
        return emailValue && isValidEmail(emailValue);
      })
      .map((row) => {
        const recipientVariables: Record<string, string> = {};
        for (const [key, value] of Object.entries(row)) {
          if (key !== emailColumn && key !== nameColumn && value) {
            recipientVariables[key] = value;
          }
        }
        return {
          email: row[emailColumn],
          name: nameColumn ? row[nameColumn] : undefined,
          variables: Object.keys(recipientVariables).length > 0 ? recipientVariables : undefined,
        };
      });

    addRecipients(newRecipients);
    clearImportedData();
    setShowImportModal(false);
    setEmailColumn('');
    setNameColumn('');
  };

  // 내보내기
  const handleExport = async () => {
    const data = recipients.map((r) => ({
      email: r.email,
      name: r.name || '',
      ...r.variables,
    }));
    await exportCsv(data, 'recipients.csv');
  };

  // 컬럼 옵션 생성
  const columnOptions = importedData
    ? [
        { value: '', label: '선택하세요' },
        ...importedData.columns.map((col) => ({ value: col, label: col })),
      ]
    : [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">수신자 관리</h1>
          <p className="text-foreground-muted mt-1">
            이메일 수신자를 등록하고 관리하세요
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowImportModal(true)}
            leftIcon={<Upload className="h-4 w-4" />}
          >
            가져오기
          </Button>
          <Button
            variant="secondary"
            onClick={handleExport}
            disabled={recipients.length === 0}
            leftIcon={<Download className="h-4 w-4" />}
          >
            내보내기
          </Button>
          <Button onClick={() => setShowAddModal(true)} leftIcon={<Plus className="h-4 w-4" />}>
            추가
          </Button>
        </div>
      </div>

      {/* 검색 및 필터 */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 max-w-md">
          <Input
            placeholder="이메일 또는 이름으로 검색"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="flex items-center gap-4">
          <span className="text-foreground-muted">
            총 {recipients.length}명
          </span>
          {recipients.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowClearConfirm(true)}
              className="text-error hover:text-error"
            >
              전체 삭제
            </Button>
          )}
        </div>
      </div>

      {/* 수신자 목록 */}
      <div className="rounded-xl border border-border bg-background-secondary overflow-hidden">
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.Head>이메일</Table.Head>
              <Table.Head>이름</Table.Head>
              <Table.Head>변수</Table.Head>
              <Table.Head align="right">작업</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {filteredRecipients.length > 0 ? (
              filteredRecipients.map((recipient) => (
                <Table.Row key={recipient.id}>
                  <Table.Cell className="font-medium">{recipient.email}</Table.Cell>
                  <Table.Cell className="text-foreground-muted">
                    {recipient.name || '-'}
                  </Table.Cell>
                  <Table.Cell>
                    {recipient.variables && Object.keys(recipient.variables).length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(recipient.variables)
                          .slice(0, 2)
                          .map(([key, value]) => (
                            <Badge key={key} size="sm">
                              {key}: {value}
                            </Badge>
                          ))}
                        {Object.keys(recipient.variables).length > 2 && (
                          <Badge size="sm" variant="info">
                            +{Object.keys(recipient.variables).length - 2}
                          </Badge>
                        )}
                      </div>
                    ) : (
                      <span className="text-foreground-muted">-</span>
                    )}
                  </Table.Cell>
                  <Table.Cell align="right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditModal(recipient)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteRecipient(recipient.id)}
                      >
                        <Trash2 className="h-4 w-4 text-error" />
                      </Button>
                    </div>
                  </Table.Cell>
                </Table.Row>
              ))
            ) : (
              <Table.Empty
                message={
                  searchTerm
                    ? '검색 결과가 없습니다.'
                    : '수신자가 없습니다. 수신자를 추가하거나 파일을 가져오세요.'
                }
                colSpan={4}
              />
            )}
          </Table.Body>
        </Table>
      </div>

      {/* 수신자 추가 모달 */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="수신자 추가"
        size="md"
      >
        <div className="space-y-4">
          <Input
            label="이메일 *"
            type="email"
            placeholder="email@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={email && !isValidEmail(email) ? '유효한 이메일 주소를 입력하세요' : undefined}
          />
          <Input
            label="이름"
            placeholder="수신자 이름 (선택사항)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setShowAddModal(false)}>
              취소
            </Button>
            <Button onClick={handleAdd} disabled={!email || !isValidEmail(email)}>
              추가
            </Button>
          </div>
        </div>
      </Modal>

      {/* 수신자 수정 모달 */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="수신자 수정"
        size="md"
      >
        <div className="space-y-4">
          <Input
            label="이메일 *"
            type="email"
            placeholder="email@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={email && !isValidEmail(email) ? '유효한 이메일 주소를 입력하세요' : undefined}
          />
          <Input
            label="이름"
            placeholder="수신자 이름 (선택사항)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setShowEditModal(false)}>
              취소
            </Button>
            <Button onClick={handleEdit} disabled={!email || !isValidEmail(email)}>
              저장
            </Button>
          </div>
        </div>
      </Modal>

      {/* 파일 가져오기 모달 */}
      <Modal
        isOpen={showImportModal}
        onClose={() => {
          setShowImportModal(false);
          clearImportedData();
        }}
        title="수신자 가져오기"
        size="lg"
      >
        <div className="space-y-4">
          {!importedData ? (
            <div className="flex gap-4">
              <button
                onClick={() => handleImport('excel')}
                disabled={isImporting}
                className="flex-1 p-6 border-2 border-dashed border-border rounded-xl hover:border-foreground-muted transition-colors text-center"
              >
                <FileSpreadsheet className="h-12 w-12 mx-auto mb-3 text-foreground-muted" />
                <p className="font-medium">Excel 파일</p>
                <p className="text-sm text-foreground-muted">.xlsx, .xls</p>
              </button>
              <button
                onClick={() => handleImport('csv')}
                disabled={isImporting}
                className="flex-1 p-6 border-2 border-dashed border-border rounded-xl hover:border-foreground-muted transition-colors text-center"
              >
                <FileText className="h-12 w-12 mx-auto mb-3 text-foreground-muted" />
                <p className="font-medium">CSV 파일</p>
                <p className="text-sm text-foreground-muted">.csv</p>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-foreground-muted">
                {importedData.rowCount}개의 행을 불러왔습니다. 컬럼을 매핑해주세요.
              </p>
              <Select
                label="이메일 컬럼 *"
                options={columnOptions}
                value={emailColumn}
                onChange={(e) => setEmailColumn(e.target.value)}
              />
              <Select
                label="이름 컬럼 (선택사항)"
                options={columnOptions}
                value={nameColumn}
                onChange={(e) => setNameColumn(e.target.value)}
              />
              <p className="text-sm text-foreground-muted">
                나머지 컬럼은 변수로 자동 매핑됩니다.
              </p>
              <div className="flex justify-end gap-3 pt-4">
                <Button variant="secondary" onClick={() => clearImportedData()}>
                  다시 선택
                </Button>
                <Button onClick={handleApplyImport} disabled={!emailColumn}>
                  적용
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* 전체 삭제 확인 */}
      <ConfirmDialog
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={() => {
          clearRecipients();
          setShowClearConfirm(false);
        }}
        title="전체 삭제"
        message={`${recipients.length}명의 수신자를 모두 삭제하시겠습니까?`}
        confirmText="전체 삭제"
        variant="danger"
      />
    </div>
  );
};
