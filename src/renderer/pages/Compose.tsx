import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { Send, Paperclip, X, Users, Eye, FileIcon, Plus, FolderOpen } from 'lucide-react';
import { Button, Input, Select, Progress, Modal, Badge } from '@/components/ui';
import { EmailEditor } from '@/components/editor/EmailEditor';
import { useEmailStore, useSettingsStore } from '@/stores';
import { cn, formatFileSize, isValidEmail, replaceTemplateVariables } from '@/lib/utils';
import { MAX_ATTACHMENT_SIZE } from '@/lib/constants';

export const Compose = () => {
  // 임시 입력 상태 (추가 전)
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  // 전역 스토어에서 발송 상태와 액션 가져오기 (페이지 이동해도 발송 유지)
  const {
    templates,
    recipients,
    groups,
    loadGroups,
    attachments,
    addAttachment,
    removeAttachment,
    isSending,
    sendProgress: progress,
    sendEmail,
    sendBulkEmails,
    composeDraft,
    setComposeDraft,
    clearComposeDraft,
  } = useEmailStore();

  // composeDraft에서 상태 가져오기
  const {
    toList,
    ccList,
    bccList,
    subject,
    body,
    selectedAccountId,
    selectedTemplateId,
    isBulkMode,
    selectedGroupId,
    showCcBcc,
  } = composeDraft;

  // 상태 설정 헬퍼 함수들
  const setToList = (list: string[]) => setComposeDraft({ toList: list });
  const setCcList = (list: string[]) => setComposeDraft({ ccList: list });
  const setBccList = (list: string[]) => setComposeDraft({ bccList: list });
  const setSubject = (value: string) => setComposeDraft({ subject: value });
  const setBody = (value: string) => setComposeDraft({ body: value });
  const setSelectedAccountId = (id: string) => setComposeDraft({ selectedAccountId: id });
  const setSelectedTemplateId = (id: string) => setComposeDraft({ selectedTemplateId: id });
  const setIsBulkMode = (mode: boolean) => setComposeDraft({ isBulkMode: mode });
  const setSelectedGroupId = (id: string) => setComposeDraft({ selectedGroupId: id });
  const setShowCcBcc = (show: boolean) => setComposeDraft({ showCcBcc: show });

  // 그룹 목록 로드
  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  // 선택된 그룹의 수신자들
  const selectedRecipients = useMemo(() => {
    if (!selectedGroupId) return recipients;
    if (selectedGroupId === 'ungrouped') return recipients.filter(r => !r.groupId);
    return recipients.filter(r => r.groupId === selectedGroupId);
  }, [recipients, selectedGroupId]);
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

  // CC 추가
  const handleAddCc = () => {
    if (cc && isValidEmail(cc) && !ccList.includes(cc)) {
      setCcList([...ccList, cc]);
      setCc('');
    }
  };

  // CC 제거
  const handleRemoveCc = (email: string) => {
    setCcList(ccList.filter((e) => e !== email));
  };

  // BCC 추가
  const handleAddBcc = () => {
    if (bcc && isValidEmail(bcc) && !bccList.includes(bcc)) {
      setBccList([...bccList, bcc]);
      setBcc('');
    }
  };

  // BCC 제거
  const handleRemoveBcc = (email: string) => {
    setBccList(bccList.filter((e) => e !== email));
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

  // 첨부파일 input ref
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // 첨부파일 선택 버튼 클릭
  const handleAddAttachmentClick = () => {
    fileInputRef.current?.click();
  };

  // 파일 처리 공통 함수
  const processFiles = useCallback((files: FileList | File[]) => {
    Array.from(files).forEach((file) => {
      // 파일 크기 체크 (25MB 제한 - Gmail 기준)
      if (file.size > MAX_ATTACHMENT_SIZE) {
        alert(`${file.name}: 파일 크기는 25MB 이하만 가능합니다.`);
        return;
      }

      // 파일을 Base64로 읽기
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target?.result as string;
        if (base64) {
          // data:mime;base64, 부분 제거
          const base64Content = base64.split(',')[1];
          
          addAttachment({
            filename: file.name,
            content: base64Content,
            size: file.size,
            mimeType: file.type || 'application/octet-stream',
          });
        }
      };
      reader.readAsDataURL(file);
    });
  }, [addAttachment]);

  // 첨부파일 선택 처리
  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    processFiles(files);
    // input 초기화 (같은 파일 다시 선택 가능)
    event.target.value = '';
  }, [processFiles]);

  // 드래그 앤 드롭 핸들러
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFiles(files);
    }
  }, [processFiles]);

  // 총 첨부파일 크기
  const totalAttachmentSize = attachments.reduce((sum, att) => sum + att.size, 0);
  const isOverSizeLimit = totalAttachmentSize > MAX_ATTACHMENT_SIZE;

  // 단일 발송
  const handleSingleSend = async () => {
    if (toList.length === 0 || !subject || !body) return;
    
    const accountId = selectedAccountId || settings.accounts.find((a) => a.isDefault)?.id;
    if (!accountId) {
      alert('발신 계정을 선택해주세요.');
      return;
    }

    // 수신자별 변수 정보 수집 (recipients 스토어에서 찾기)
    // name 필드를 '이름' 변수로 자동 포함
    const recipientVariables: Record<string, Record<string, string>> = {};
    toList.forEach((email) => {
      const recipient = recipients.find((r) => r.email === email);
      if (recipient) {
        recipientVariables[email] = {
          이름: recipient.name || '',
          이메일: recipient.email || '',
          ...recipient.variables,
        };
      }
    });

    await sendEmail(
      {
        to: toList,
        cc: ccList.length > 0 ? ccList : undefined,
        bcc: bccList.length > 0 ? bccList : undefined,
        subject,
        body,
        recipientVariables: Object.keys(recipientVariables).length > 0 ? recipientVariables : undefined,
      },
      accountId
    );
  };

  // 대량 발송
  const handleBulkSend = async () => {
    if (selectedRecipients.length === 0 || !subject || !body) return;
    
    const accountId = selectedAccountId || settings.accounts.find((a) => a.isDefault)?.id;
    if (!accountId) {
      alert('발신 계정을 선택해주세요.');
      return;
    }

    // 항상 현재 에디터의 subject/body 사용 (템플릿 수정 반영)
    const bulkData = {
      recipients: selectedRecipients, // 선택된 그룹의 수신자만 발송
      template: {
        id: selectedTemplateId || 'temp',
        name: 'Current',
        subject, // 에디터에서 수정한 제목
        body,    // 에디터에서 수정한 본문
        variables: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      cc: ccList.length > 0 ? ccList : undefined,
      bcc: bccList.length > 0 ? bccList : undefined,
    };
    
    await sendBulkEmails(bulkData, accountId, settings.send);
  };

  // 발송 실행
  const handleSend = () => {
    if (isBulkMode) {
      handleBulkSend();
    } else {
      handleSingleSend();
    }
  };

  // 미리보기 데이터 (대량 발송 시 선택된 그룹의 첫 번째 수신자)
  const previewRecipient = (isBulkMode ? selectedRecipients[0] : recipients[0]) || { email: 'example@email.com', variables: {} };
  const previewSubject = replaceTemplateVariables(subject, previewRecipient.variables || {});
  const previewBody = replaceTemplateVariables(body, previewRecipient.variables || {});

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">이메일 발송</h1>
          <p className="text-[#888] mt-1">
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
            <div className="space-y-3">
              {/* To (받는사람) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-[#888]">
                    받는사람
                  </label>
                  {!showCcBcc && (
                    <button
                      onClick={() => setShowCcBcc(true)}
                      className="text-xs text-blue-400 hover:text-blue-300"
                    >
                      참조/숨은참조 추가
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="이메일 주소 입력"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleAddRecipient()}
                  />
                  <button
                    onClick={handleAddRecipient}
                    className="px-3 py-2.5 rounded-lg bg-[#1f1f1f] border border-[#333] text-white hover:bg-[#2a2a2a] transition-colors"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
                {toList.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {toList.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1f1f1f] border border-[#333] rounded-full text-sm text-white"
                      >
                        {email}
                        <button
                          onClick={() => handleRemoveRecipient(email)}
                          className="text-[#666] hover:text-white ml-1"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* CC (참조) */}
              {showCcBcc && (
                <div>
                  <label className="block text-sm font-medium text-[#888] mb-1.5">
                    참조 (CC)
                  </label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="참조 이메일 주소"
                      value={cc}
                      onChange={(e) => setCc(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAddCc()}
                    />
                    <button
                      onClick={handleAddCc}
                      className="px-3 py-2.5 rounded-lg bg-[#1f1f1f] border border-[#333] text-white hover:bg-[#2a2a2a] transition-colors"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  </div>
                  {ccList.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {ccList.map((email) => (
                        <span
                          key={email}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-500/20 border border-blue-500/30 rounded-full text-sm text-blue-300"
                        >
                          {email}
                          <button
                            onClick={() => handleRemoveCc(email)}
                            className="text-blue-400 hover:text-white ml-1"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* BCC (숨은참조) */}
              {showCcBcc && (
                <div>
                  <label className="block text-sm font-medium text-[#888] mb-1.5">
                    숨은참조 (BCC)
                  </label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="숨은참조 이메일 주소"
                      value={bcc}
                      onChange={(e) => setBcc(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAddBcc()}
                    />
                    <button
                      onClick={handleAddBcc}
                      className="px-3 py-2.5 rounded-lg bg-[#1f1f1f] border border-[#333] text-white hover:bg-[#2a2a2a] transition-colors"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  </div>
                  {bccList.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {bccList.map((email) => (
                        <span
                          key={email}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-500/20 border border-purple-500/30 rounded-full text-sm text-purple-300"
                        >
                          {email}
                          <button
                            onClick={() => handleRemoveBcc(email)}
                            className="text-purple-400 hover:text-white ml-1"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 수신자 (대량 모드) */}
          {isBulkMode && (
            <div className="space-y-3">
              {/* 그룹 선택 */}
              <div>
                <label className="block text-sm font-medium text-[#888] mb-1.5">
                  발송 대상 그룹
                </label>
                <Select
                  options={[
                    { value: '', label: `전체 수신자 (${recipients.length}명)` },
                    { value: 'ungrouped', label: `미지정 (${recipients.filter(r => !r.groupId).length}명)` },
                    ...groups.map((g) => ({
                      value: g.id,
                      label: `${g.name} (${recipients.filter(r => r.groupId === g.id).length}명)`,
                    })),
                  ]}
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                />
              </div>

              {/* 선택된 그룹 정보 */}
              <div className="p-4 rounded-lg border border-[#333] bg-[#1a1a1a]">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {selectedGroupId && selectedGroupId !== 'ungrouped' ? (
                        <>
                          <div 
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: groups.find(g => g.id === selectedGroupId)?.color || '#555' }}
                          />
                          <p className="font-medium text-white">
                            {groups.find(g => g.id === selectedGroupId)?.name || '그룹'}
                          </p>
                        </>
                      ) : selectedGroupId === 'ungrouped' ? (
                        <>
                          <div className="w-3 h-3 rounded-full bg-[#555]" />
                          <p className="font-medium text-white">미지정 수신자</p>
                        </>
                      ) : (
                        <p className="font-medium text-white">전체 수신자</p>
                      )}
                    </div>
                    <p className="text-sm text-[#888]">
                      {selectedRecipients.length}명의 수신자에게 발송됩니다
                    </p>
                  </div>
                  <FolderOpen className="h-8 w-8 text-[#555]" />
                </div>
                
                {/* 수신자 미리보기 */}
                {selectedRecipients.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[#333]">
                    <p className="text-xs text-[#666] mb-2">수신자 미리보기</p>
                    <div className="flex flex-wrap gap-1">
                      {selectedRecipients.slice(0, 5).map((r) => (
                        <Badge key={r.id} size="sm" variant="default">
                          {r.name || r.email}
                        </Badge>
                      ))}
                      {selectedRecipients.length > 5 && (
                        <Badge size="sm" variant="info">
                          +{selectedRecipients.length - 5}명
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 대량 발송 모드에서도 CC/BCC 지원 */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-[#888]">
                    참조/숨은참조 (선택사항)
                  </label>
                  {!showCcBcc && (
                    <button
                      onClick={() => setShowCcBcc(true)}
                      className="text-xs text-blue-400 hover:text-blue-300"
                    >
                      참조/숨은참조 추가
                    </button>
                  )}
                </div>
                
                {showCcBcc && (
                  <div className="space-y-3">
                    {/* CC */}
                    <div>
                      <label className="block text-sm font-medium text-[#888] mb-1.5">
                        참조 (CC)
                      </label>
                      <div className="flex gap-2">
                        <Input
                          placeholder="참조 이메일 주소"
                          value={cc}
                          onChange={(e) => setCc(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleAddCc()}
                        />
                        <button
                          onClick={handleAddCc}
                          className="px-3 py-2.5 rounded-lg bg-[#1f1f1f] border border-[#333] text-white hover:bg-[#2a2a2a] transition-colors"
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>
                      {ccList.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {ccList.map((email) => (
                            <span
                              key={email}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-500/20 border border-blue-500/30 rounded-full text-sm text-blue-300"
                            >
                              {email}
                              <button
                                onClick={() => handleRemoveCc(email)}
                                className="text-blue-400 hover:text-white ml-1"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* BCC */}
                    <div>
                      <label className="block text-sm font-medium text-[#888] mb-1.5">
                        숨은참조 (BCC)
                      </label>
                      <div className="flex gap-2">
                        <Input
                          placeholder="숨은참조 이메일 주소"
                          value={bcc}
                          onChange={(e) => setBcc(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleAddBcc()}
                        />
                        <button
                          onClick={handleAddBcc}
                          className="px-3 py-2.5 rounded-lg bg-[#1f1f1f] border border-[#333] text-white hover:bg-[#2a2a2a] transition-colors"
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>
                      {bccList.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {bccList.map((email) => (
                            <span
                              key={email}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-500/20 border border-purple-500/30 rounded-full text-sm text-purple-300"
                            >
                              {email}
                              <button
                                onClick={() => handleRemoveBcc(email)}
                                className="text-purple-400 hover:text-white ml-1"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 템플릿 선택 */}
          <div>
            <Select
              label="템플릿"
              options={templateOptions}
              value={selectedTemplateId}
              onChange={(e) => handleTemplateSelect(e.target.value)}
            />
            {selectedTemplateId && (() => {
              const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);
              if (selectedTemplate && selectedTemplate.variables.length > 0) {
                return (
                  <div className="mt-2 p-3 rounded-lg bg-[#1a1a2e] border border-[#333]">
                    <p className="text-xs text-[#888] mb-2">사용된 변수:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedTemplate.variables.map((v) => (
                        <Badge key={v} size="sm" variant="info">
                          {`{{${v}}}`}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-[#666] mt-2">
                      * 수신자 정보의 변수가 자동으로 치환됩니다. (이름 → {'{{이름}}'}, 이메일 → {'{{이메일}}'})
                    </p>
                  </div>
                );
              }
              return null;
            })()}
          </div>

          {/* 제목 */}
          <Input
            label="제목"
            placeholder="이메일 제목을 입력하세요"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />

          {/* 본문 (에디터) */}
          <div>
            <label className="block text-sm font-medium text-[#888] mb-1.5">
              본문
            </label>
            <div className="border border-[#333] rounded-lg overflow-hidden">
              <EmailEditor content={body} onChange={setBody} />
            </div>
          </div>
        </div>

        {/* 사이드바 */}
        <div className="space-y-4">
          {/* 첨부파일 */}
          <div className="p-4 rounded-xl border border-[#333] bg-[#141414]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium text-white">첨부파일</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleAddAttachmentClick}
                leftIcon={<Paperclip className="h-4 w-4" />}
              >
                추가
              </Button>
            </div>
            
            {/* 숨겨진 파일 입력 */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />

            {attachments.length > 0 ? (
              <div className="space-y-2">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center gap-3 p-3 bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] hover:border-[#444] transition-colors"
                  >
                    <div className="p-2 rounded-lg bg-[#252525]">
                      <FileIcon className="h-4 w-4 text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{att.filename}</p>
                      <p className="text-xs text-[#666]">
                        {formatFileSize(att.size)}
                      </p>
                    </div>
                    <button
                      onClick={() => removeAttachment(att.id)}
                      className="p-1.5 rounded-lg text-[#666] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2 border-t border-[#2a2a2a]">
                  <span className="text-xs text-[#666]">{attachments.length}개 파일</span>
                  <span
                    className={cn(
                      'text-sm font-medium',
                      isOverSizeLimit ? 'text-red-500' : 'text-[#888]'
                    )}
                  >
                    {formatFileSize(totalAttachmentSize)}
                    {isOverSizeLimit && ' (25MB 초과)'}
                  </span>
                </div>
              </div>
            ) : (
              <div 
                onClick={handleAddAttachmentClick}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all",
                  isDragOver 
                    ? "border-blue-500 bg-blue-500/10" 
                    : "border-[#333] hover:border-[#555] hover:bg-[#1a1a1a]"
                )}
              >
                <Paperclip className={cn(
                  "h-8 w-8 mx-auto mb-2 transition-colors",
                  isDragOver ? "text-blue-500" : "text-[#555]"
                )} />
                <p className={cn(
                  "text-sm transition-colors",
                  isDragOver ? "text-blue-400" : "text-[#666]"
                )}>
                  {isDragOver ? "파일을 놓으세요!" : "클릭하여 파일 첨부"}
                </p>
                <p className="text-xs text-[#555] mt-1">
                  또는 파일을 여기에 드래그
                </p>
              </div>
            )}
          </div>

          {/* 발송 진행률 */}
          {progress && (
            <div className="p-4 rounded-xl border border-[#333] bg-[#141414]">
              <h3 className="font-medium mb-3 text-white">발송 진행률</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-[#888]">진행률</span>
                  <span className="text-white font-mono">{progress.percentage.toFixed(1)}%</span>
                </div>
                <div className="h-2 bg-[#1f1f1f] rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${progress.percentage}%` }}
                  />
                </div>
              </div>
              <p className="text-sm text-[#888] mt-3">
                {progress.sent + progress.failed} / {progress.total} 발송 완료
              </p>
              {progress.failed > 0 && (
                <p className="text-sm text-red-500">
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
                (isBulkMode ? selectedRecipients.length === 0 : toList.length === 0)
              }
              leftIcon={<Send className="h-4 w-4" />}
            >
              {isBulkMode ? `${selectedRecipients.length}명에게 발송` : '발송'}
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
        size="full"
      >
        <div className="space-y-4">
          <div>
            <p className="text-sm text-[#888]">제목</p>
            <p className="font-medium text-white">{previewSubject}</p>
          </div>
          <div>
            <p className="text-sm text-[#888] mb-2">본문</p>
            <div
              className="p-4 bg-white text-black rounded-lg max-w-none email-preview max-h-[60vh] overflow-y-auto"
              dangerouslySetInnerHTML={{ __html: previewBody }}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
