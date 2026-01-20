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
  FolderPlus,
  Users,
  ChevronRight,
  MoreHorizontal,
  Move,
} from 'lucide-react';
import { Button, Input, Modal, ConfirmDialog, Table, Select, Badge } from '@/components/ui';
import { useEmailStore } from '@/stores';
import { useFileImport } from '@/hooks/useFileImport';
import { isValidEmail, cn } from '@/lib/utils';
import type { EmailRecipient, RecipientGroup } from '@shared/types/email.types';

// 그룹 색상 옵션
const GROUP_COLORS = [
  { value: '#ef4444', label: '빨강' },
  { value: '#f97316', label: '주황' },
  { value: '#eab308', label: '노랑' },
  { value: '#22c55e', label: '초록' },
  { value: '#3b82f6', label: '파랑' },
  { value: '#8b5cf6', label: '보라' },
  { value: '#ec4899', label: '핑크' },
  { value: '#6b7280', label: '회색' },
];

export const Recipients = () => {
  const {
    recipients,
    groups,
    loadRecipients,
    loadGroups,
    addRecipient,
    addRecipients,
    updateRecipient,
    deleteRecipient,
    clearRecipients,
    addGroup,
    updateGroup,
    deleteGroup,
    moveRecipientsToGroup,
    getRecipientsByGroup,
  } = useEmailStore();
  const { isImporting, importedData, importExcel, importCsv, exportCsv, clearImportedData } =
    useFileImport();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null); // null = 전체, 'ungrouped' = 미지정
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showDeleteGroupConfirm, setShowDeleteGroupConfirm] = useState(false);
  const [editingRecipient, setEditingRecipient] = useState<EmailRecipient | null>(null);
  const [editingGroup, setEditingGroup] = useState<RecipientGroup | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<RecipientGroup | null>(null);

  // 선택된 수신자
  const [selectedRecipients, setSelectedRecipients] = useState<Set<string>>(new Set());
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [moveTargetGroupId, setMoveTargetGroupId] = useState<string>('');

  // 폼 상태
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [recipientGroupId, setRecipientGroupId] = useState<string>('');
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [newVarKey, setNewVarKey] = useState('');
  const [newVarValue, setNewVarValue] = useState('');

  // 그룹 폼 상태
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [groupColor, setGroupColor] = useState('#3b82f6');

  // 컬럼 매핑 상태
  const [emailColumn, setEmailColumn] = useState('');
  const [nameColumn, setNameColumn] = useState('');
  const [importGroupId, setImportGroupId] = useState<string>('');

  useEffect(() => {
    loadRecipients();
    loadGroups();
  }, [loadRecipients, loadGroups]);

  // 그룹별 + 검색 필터링
  const filteredRecipients = useMemo(() => {
    let filtered = recipients;
    
    // 그룹 필터
    if (selectedGroupId === 'ungrouped') {
      filtered = filtered.filter((r) => !r.groupId);
    } else if (selectedGroupId) {
      filtered = filtered.filter((r) => r.groupId === selectedGroupId);
    }
    
    // 검색 필터
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.email.toLowerCase().includes(term) ||
          r.name?.toLowerCase().includes(term)
      );
    }
    
    return filtered;
  }, [recipients, selectedGroupId, searchTerm]);

  // 그룹별 수신자 수
  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = { ungrouped: 0 };
    groups.forEach((g) => (counts[g.id] = 0));
    recipients.forEach((r) => {
      if (r.groupId && counts[r.groupId] !== undefined) {
        counts[r.groupId]++;
      } else {
        counts.ungrouped++;
      }
    });
    return counts;
  }, [recipients, groups]);

  // 변수 추가
  const handleAddVariable = () => {
    if (!newVarKey.trim() || !newVarValue.trim()) return;
    setVariables({ ...variables, [newVarKey.trim()]: newVarValue.trim() });
    setNewVarKey('');
    setNewVarValue('');
  };

  // 변수 삭제
  const handleRemoveVariable = (key: string) => {
    const newVars = { ...variables };
    delete newVars[key];
    setVariables(newVars);
  };

  // 폼 초기화
  const resetForm = () => {
    setEmail('');
    setName('');
    setRecipientGroupId('');
    setVariables({});
    setNewVarKey('');
    setNewVarValue('');
  };

  // 그룹 폼 초기화
  const resetGroupForm = () => {
    setGroupName('');
    setGroupDescription('');
    setGroupColor('#3b82f6');
    setEditingGroup(null);
  };

  // 수신자 추가
  const handleAdd = () => {
    if (!email || !isValidEmail(email)) return;
    addRecipient({ 
      email, 
      name: name || undefined, 
      groupId: recipientGroupId || undefined,
      variables: Object.keys(variables).length > 0 ? variables : undefined 
    });
    resetForm();
    setShowAddModal(false);
  };

  // 수신자 수정
  const handleEdit = () => {
    if (!editingRecipient || !email) return;
    updateRecipient(editingRecipient.id, {
      email,
      name: name || undefined,
      groupId: recipientGroupId || undefined,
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
    setRecipientGroupId(recipient.groupId || '');
    setVariables(recipient.variables || {});
    setShowEditModal(true);
  };

  // 그룹 추가/수정
  const handleGroupSubmit = () => {
    if (!groupName.trim()) return;
    
    if (editingGroup) {
      updateGroup(editingGroup.id, {
        name: groupName,
        description: groupDescription || undefined,
        color: groupColor,
      });
    } else {
      addGroup({
        name: groupName,
        description: groupDescription || undefined,
        color: groupColor,
      });
    }
    
    resetGroupForm();
    setShowGroupModal(false);
  };

  // 그룹 수정 모달 열기
  const openEditGroupModal = (group: RecipientGroup) => {
    setEditingGroup(group);
    setGroupName(group.name);
    setGroupDescription(group.description || '');
    setGroupColor(group.color);
    setShowGroupModal(true);
  };

  // 그룹 삭제 확인 열기
  const openDeleteGroupConfirm = (group: RecipientGroup) => {
    setDeletingGroup(group);
    setShowDeleteGroupConfirm(true);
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
  const [importError, setImportError] = useState<string | null>(null);
  
  const handleApplyImport = () => {
    if (!importedData || !emailColumn || !nameColumn) {
      setImportError('이메일과 이름 컬럼을 모두 선택해주세요.');
      return;
    }

    setImportError(null);
    let skippedCount = 0;
    const validRecipients: { email: string; name: string; groupId?: string; variables?: Record<string, string> }[] = [];

    importedData.data.forEach((row) => {
      const emailValue = row[emailColumn]?.trim();
      const nameValue = row[nameColumn]?.trim();

      // 이메일과 이름 둘 다 필수
      if (!emailValue || !nameValue) {
        skippedCount++;
        return;
      }

      // 유효한 이메일인지 검사
      if (!isValidEmail(emailValue)) {
        skippedCount++;
        return;
      }

      // 나머지 컬럼은 변수로
      const recipientVariables: Record<string, string> = {};
      for (const [key, value] of Object.entries(row)) {
        if (key !== emailColumn && key !== nameColumn && value?.trim()) {
          recipientVariables[key] = value.trim();
        }
      }

      validRecipients.push({
        email: emailValue,
        name: nameValue,
        groupId: importGroupId || undefined,
        variables: Object.keys(recipientVariables).length > 0 ? recipientVariables : undefined,
      });
    });

    if (validRecipients.length === 0) {
      setImportError('유효한 수신자가 없습니다. 이메일과 이름이 모두 입력된 행이 필요합니다.');
      return;
    }

    addRecipients(validRecipients);
    
    // 결과 알림
    const message = skippedCount > 0
      ? `${validRecipients.length}명 추가 완료. ${skippedCount}개 행 건너뜀 (이메일/이름 누락 또는 잘못된 형식)`
      : `${validRecipients.length}명 추가 완료`;
    alert(message);

    clearImportedData();
    setShowImportModal(false);
    setEmailColumn('');
    setNameColumn('');
    setImportGroupId('');
    setImportError(null);
  };

  // 내보내기
  const handleExport = async () => {
    const dataToExport = selectedGroupId === null 
      ? recipients 
      : filteredRecipients;
    
    const data = dataToExport.map((r) => {
      const groupName = r.groupId ? groups.find(g => g.id === r.groupId)?.name || '' : '';
      return {
        email: r.email,
        name: r.name || '',
        group: groupName,
        ...r.variables,
      };
    });
    await exportCsv(data, 'recipients.csv');
  };

  // 컬럼 옵션 생성
  const columnOptions = importedData
    ? [
        { value: '', label: '선택하세요' },
        ...importedData.columns.map((col) => ({ value: col, label: col })),
      ]
    : [];

  // 그룹 옵션 생성
  const groupOptions = [
    { value: '', label: '그룹 미지정' },
    ...groups.map((g) => ({ value: g.id, label: g.name })),
  ];

  // 수신자 선택 토글
  const toggleRecipientSelection = (id: string) => {
    const newSelected = new Set(selectedRecipients);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedRecipients(newSelected);
  };

  // 전체 선택/해제
  const toggleSelectAll = () => {
    if (selectedRecipients.size === filteredRecipients.length) {
      setSelectedRecipients(new Set());
    } else {
      setSelectedRecipients(new Set(filteredRecipients.map(r => r.id)));
    }
  };

  // 선택된 수신자 이동
  const handleMoveRecipients = () => {
    moveRecipientsToGroup(
      Array.from(selectedRecipients), 
      moveTargetGroupId || null
    );
    setSelectedRecipients(new Set());
    setShowMoveModal(false);
    setMoveTargetGroupId('');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">수신자 관리</h1>
          <p className="text-[#888] mt-1">
            이메일 수신자를 그룹별로 등록하고 관리하세요
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowGroupModal(true)}
            leftIcon={<FolderPlus className="h-4 w-4" />}
          >
            그룹 추가
          </Button>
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
            수신자 추가
          </Button>
        </div>
      </div>

      <div className="flex gap-6">
        {/* 사이드바 - 그룹 목록 */}
        <div className="w-64 flex-shrink-0">
          <div className="rounded-xl border border-[#333] bg-[#141414] overflow-hidden">
            <div className="p-3 border-b border-[#333]">
              <h3 className="font-medium text-white text-sm">그룹</h3>
            </div>
            <div className="p-2">
              {/* 전체 */}
              <button
                onClick={() => setSelectedGroupId(null)}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors",
                  selectedGroupId === null 
                    ? "bg-blue-500/20 text-blue-400" 
                    : "text-[#888] hover:bg-[#1f1f1f] hover:text-white"
                )}
              >
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  <span className="text-sm">전체</span>
                </div>
                <span className="text-xs">{recipients.length}</span>
              </button>

              {/* 미지정 */}
              <button
                onClick={() => setSelectedGroupId('ungrouped')}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors",
                  selectedGroupId === 'ungrouped' 
                    ? "bg-blue-500/20 text-blue-400" 
                    : "text-[#888] hover:bg-[#1f1f1f] hover:text-white"
                )}
              >
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#555]" />
                  <span className="text-sm">미지정</span>
                </div>
                <span className="text-xs">{groupCounts.ungrouped}</span>
              </button>

              {/* 그룹 목록 */}
              {groups.map((group) => (
                <div
                  key={group.id}
                  className={cn(
                    "group flex items-center justify-between px-3 py-2 rounded-lg transition-colors",
                    selectedGroupId === group.id 
                      ? "bg-blue-500/20" 
                      : "hover:bg-[#1f1f1f]"
                  )}
                >
                  <button
                    onClick={() => setSelectedGroupId(group.id)}
                    className={cn(
                      "flex items-center gap-2 flex-1 text-left",
                      selectedGroupId === group.id ? "text-blue-400" : "text-[#888] hover:text-white"
                    )}
                  >
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: group.color }}
                    />
                    <span className="text-sm truncate">{group.name}</span>
                  </button>
                  <div className="flex items-center gap-1">
                    <span className={cn(
                      "text-xs",
                      selectedGroupId === group.id ? "text-blue-400" : "text-[#666]"
                    )}>
                      {groupCounts[group.id] || 0}
                    </span>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditGroupModal(group);
                        }}
                        className="p-1 text-[#666] hover:text-white"
                      >
                        <Edit className="h-3 w-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openDeleteGroupConfirm(group);
                        }}
                        className="p-1 text-[#666] hover:text-red-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 메인 영역 */}
        <div className="flex-1 space-y-4">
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
              {selectedRecipients.size > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-blue-400">
                    {selectedRecipients.size}명 선택됨
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowMoveModal(true)}
                    leftIcon={<Move className="h-4 w-4" />}
                  >
                    그룹 이동
                  </Button>
                </div>
              )}
              <span className="text-[#888]">
                {filteredRecipients.length}명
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
          <div className="rounded-xl border border-[#333] bg-[#141414] overflow-hidden">
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.Head className="w-10">
                    <input
                      type="checkbox"
                      checked={filteredRecipients.length > 0 && selectedRecipients.size === filteredRecipients.length}
                      onChange={toggleSelectAll}
                      className="rounded border-[#444] bg-[#1f1f1f]"
                    />
                  </Table.Head>
                  <Table.Head>이메일</Table.Head>
                  <Table.Head>이름</Table.Head>
                  <Table.Head>그룹</Table.Head>
                  <Table.Head>변수</Table.Head>
                  <Table.Head align="right">작업</Table.Head>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {filteredRecipients.length > 0 ? (
                  filteredRecipients.map((recipient) => {
                    const group = recipient.groupId 
                      ? groups.find(g => g.id === recipient.groupId) 
                      : null;
                    return (
                      <Table.Row key={recipient.id}>
                        <Table.Cell>
                          <input
                            type="checkbox"
                            checked={selectedRecipients.has(recipient.id)}
                            onChange={() => toggleRecipientSelection(recipient.id)}
                            className="rounded border-[#444] bg-[#1f1f1f]"
                          />
                        </Table.Cell>
                        <Table.Cell className="font-medium">{recipient.email}</Table.Cell>
                        <Table.Cell className="text-foreground-muted">
                          {recipient.name || '-'}
                        </Table.Cell>
                        <Table.Cell>
                          {group ? (
                            <Badge 
                              size="sm"
                              style={{ 
                                backgroundColor: `${group.color}20`,
                                color: group.color,
                                borderColor: `${group.color}40`
                              }}
                            >
                              {group.name}
                            </Badge>
                          ) : (
                            <span className="text-[#555] text-sm">미지정</span>
                          )}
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
                    );
                  })
                ) : (
                  <Table.Empty
                    message={
                      searchTerm
                        ? '검색 결과가 없습니다.'
                        : selectedGroupId === 'ungrouped'
                        ? '미지정 수신자가 없습니다.'
                        : selectedGroupId
                        ? '이 그룹에 수신자가 없습니다.'
                        : '수신자가 없습니다. 수신자를 추가하거나 파일을 가져오세요.'
                    }
                    colSpan={6}
                  />
                )}
              </Table.Body>
            </Table>
          </div>
        </div>
      </div>

      {/* 수신자 추가 모달 */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          resetForm();
        }}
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
          <Select
            label="그룹"
            options={groupOptions}
            value={recipientGroupId}
            onChange={(e) => setRecipientGroupId(e.target.value)}
          />
          
          {/* 변수 섹션 */}
          <div>
            <label className="block text-sm font-medium text-[#888] mb-2">
              변수 (템플릿에서 {'{{변수명}}'} 형식으로 사용)
            </label>
            
            {/* 변수 추가 입력 */}
            <div className="flex gap-2 mb-2">
              <Input
                placeholder="변수명"
                value={newVarKey}
                onChange={(e) => setNewVarKey(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddVariable()}
              />
              <Input
                placeholder="값"
                value={newVarValue}
                onChange={(e) => setNewVarValue(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddVariable()}
              />
              <button
                onClick={handleAddVariable}
                className="px-3 py-2 rounded-lg bg-[#1f1f1f] border border-[#333] text-white hover:bg-[#2a2a2a] transition-colors"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
            
            {/* 추가된 변수 목록 */}
            {Object.keys(variables).length > 0 && (
              <div className="space-y-1 mt-3">
                {Object.entries(variables).map(([key, value]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between p-2 bg-[#1a1a1a] rounded-lg border border-[#333]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-blue-400 font-mono text-sm">{`{{${key}}}`}</span>
                      <span className="text-[#666]">=</span>
                      <span className="text-white">{value}</span>
                    </div>
                    <button
                      onClick={() => handleRemoveVariable(key)}
                      className="text-[#666] hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => {
              setShowAddModal(false);
              resetForm();
            }}>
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
        onClose={() => {
          setShowEditModal(false);
          resetForm();
        }}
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
          <Select
            label="그룹"
            options={groupOptions}
            value={recipientGroupId}
            onChange={(e) => setRecipientGroupId(e.target.value)}
          />
          
          {/* 변수 섹션 */}
          <div>
            <label className="block text-sm font-medium text-[#888] mb-2">
              변수 (템플릿에서 {'{{변수명}}'} 형식으로 사용)
            </label>
            
            {/* 변수 추가 입력 */}
            <div className="flex gap-2 mb-2">
              <Input
                placeholder="변수명"
                value={newVarKey}
                onChange={(e) => setNewVarKey(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddVariable()}
              />
              <Input
                placeholder="값"
                value={newVarValue}
                onChange={(e) => setNewVarValue(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddVariable()}
              />
              <button
                onClick={handleAddVariable}
                className="px-3 py-2 rounded-lg bg-[#1f1f1f] border border-[#333] text-white hover:bg-[#2a2a2a] transition-colors"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
            
            {/* 추가된 변수 목록 */}
            {Object.keys(variables).length > 0 && (
              <div className="space-y-1 mt-3">
                {Object.entries(variables).map(([key, value]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between p-2 bg-[#1a1a1a] rounded-lg border border-[#333]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-blue-400 font-mono text-sm">{`{{${key}}}`}</span>
                      <span className="text-[#666]">=</span>
                      <span className="text-white">{value}</span>
                    </div>
                    <button
                      onClick={() => handleRemoveVariable(key)}
                      className="text-[#666] hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => {
              setShowEditModal(false);
              resetForm();
            }}>
              취소
            </Button>
            <Button onClick={handleEdit} disabled={!email || !isValidEmail(email)}>
              저장
            </Button>
          </div>
        </div>
      </Modal>

      {/* 그룹 추가/수정 모달 */}
      <Modal
        isOpen={showGroupModal}
        onClose={() => {
          setShowGroupModal(false);
          resetGroupForm();
        }}
        title={editingGroup ? '그룹 수정' : '그룹 추가'}
        size="md"
      >
        <div className="space-y-4">
          <Input
            label="그룹 이름 *"
            placeholder="그룹 이름을 입력하세요"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
          <Input
            label="설명"
            placeholder="그룹 설명 (선택사항)"
            value={groupDescription}
            onChange={(e) => setGroupDescription(e.target.value)}
          />
          <div>
            <label className="block text-sm font-medium text-[#888] mb-2">
              그룹 색상
            </label>
            <div className="flex gap-2 flex-wrap">
              {GROUP_COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setGroupColor(c.value)}
                  className={cn(
                    "w-8 h-8 rounded-full border-2 transition-all",
                    groupColor === c.value 
                      ? "border-white scale-110" 
                      : "border-transparent hover:scale-105"
                  )}
                  style={{ backgroundColor: c.value }}
                  title={c.label}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => {
              setShowGroupModal(false);
              resetGroupForm();
            }}>
              취소
            </Button>
            <Button onClick={handleGroupSubmit} disabled={!groupName.trim()}>
              {editingGroup ? '저장' : '추가'}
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
          setImportError(null);
          setEmailColumn('');
          setNameColumn('');
          setImportGroupId('');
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
              <div className="flex items-center justify-between">
                <p className="text-foreground-muted">
                  <span className="text-white font-medium">{importedData.rowCount}개</span>의 행, 
                  <span className="text-white font-medium"> {importedData.columns.length}개</span>의 컬럼
                </p>
                <Badge variant="info">{importedData.columns.join(', ')}</Badge>
              </div>
              
              {/* 데이터 미리보기 */}
              <div className="border border-[#333] rounded-lg overflow-hidden">
                <div className="bg-[#1a1a1a] px-3 py-2 border-b border-[#333]">
                  <p className="text-sm text-[#888]">데이터 미리보기 (처음 5개 행)</p>
                </div>
                <div className="overflow-x-auto max-h-48 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#1f1f1f] sticky top-0">
                      <tr>
                        {importedData.columns.map((col) => (
                          <th key={col} className="px-3 py-2 text-left text-[#888] font-medium border-b border-[#333]">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {importedData.data.slice(0, 5).map((row, idx) => (
                        <tr key={idx} className="border-b border-[#2a2a2a] hover:bg-[#1a1a1a]">
                          {importedData.columns.map((col) => (
                            <td key={col} className="px-3 py-2 text-white whitespace-nowrap">
                              {row[col] || <span className="text-[#555]">-</span>}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              
              {/* 에러 메시지 */}
              {importError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <p className="text-red-400 text-sm">{importError}</p>
                </div>
              )}
              
              {/* 컬럼 매핑 */}
              <div className="grid grid-cols-3 gap-4">
                <Select
                  label="이메일 컬럼 *"
                  options={columnOptions}
                  value={emailColumn}
                  onChange={(e) => {
                    setEmailColumn(e.target.value);
                    setImportError(null);
                  }}
                />
                <Select
                  label="이름 컬럼 *"
                  options={columnOptions}
                  value={nameColumn}
                  onChange={(e) => {
                    setNameColumn(e.target.value);
                    setImportError(null);
                  }}
                />
                <Select
                  label="가져올 그룹"
                  options={groupOptions}
                  value={importGroupId}
                  onChange={(e) => setImportGroupId(e.target.value)}
                />
              </div>
              
              <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <p className="text-blue-400 text-sm">
                  ⚠️ 이메일과 이름은 필수입니다. 둘 중 하나라도 비어있는 행은 건너뜁니다.
                </p>
                <p className="text-blue-400/70 text-xs mt-1">
                  나머지 컬럼은 변수로 자동 매핑됩니다. (예: 회사, 직책 → {`{{회사}}, {{직책}}`})
                </p>
              </div>
              
              <div className="flex justify-end gap-3 pt-4">
                <Button variant="secondary" onClick={() => {
                  clearImportedData();
                  setImportError(null);
                }}>
                  취소
                </Button>
                <Button 
                  onClick={handleApplyImport} 
                  disabled={!emailColumn || !nameColumn}
                >
                  {importedData.rowCount}명 추가
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* 그룹 이동 모달 */}
      <Modal
        isOpen={showMoveModal}
        onClose={() => {
          setShowMoveModal(false);
          setMoveTargetGroupId('');
        }}
        title="그룹 이동"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-[#888]">
            {selectedRecipients.size}명의 수신자를 이동할 그룹을 선택하세요.
          </p>
          <Select
            label="이동할 그룹"
            options={groupOptions}
            value={moveTargetGroupId}
            onChange={(e) => setMoveTargetGroupId(e.target.value)}
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => {
              setShowMoveModal(false);
              setMoveTargetGroupId('');
            }}>
              취소
            </Button>
            <Button onClick={handleMoveRecipients}>
              이동
            </Button>
          </div>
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

      {/* 그룹 삭제 확인 */}
      <ConfirmDialog
        isOpen={showDeleteGroupConfirm}
        onClose={() => {
          setShowDeleteGroupConfirm(false);
          setDeletingGroup(null);
        }}
        onConfirm={() => {
          if (deletingGroup) {
            deleteGroup(deletingGroup.id);
            if (selectedGroupId === deletingGroup.id) {
              setSelectedGroupId(null);
            }
          }
          setShowDeleteGroupConfirm(false);
          setDeletingGroup(null);
        }}
        title="그룹 삭제"
        message={deletingGroup 
          ? `"${deletingGroup.name}" 그룹을 삭제하시겠습니까? 해당 그룹의 수신자는 미지정 상태로 변경됩니다.`
          : ''
        }
        confirmText="삭제"
        variant="danger"
      />
    </div>
  );
};
