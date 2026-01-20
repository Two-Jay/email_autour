import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Copy, Eye } from 'lucide-react';
import { Button, Input, Modal, ConfirmDialog, Table, Badge } from '@/components/ui';
import { EmailEditor } from '@/components/editor/EmailEditor';
import { useEmailStore } from '@/stores';
import { extractTemplateVariables, formatDate } from '@/lib/utils';
import type { EmailTemplate } from '@shared/types/email.types';

export const Templates = () => {
  const { templates, loadTemplates, addTemplate, updateTemplate, deleteTemplate } = useEmailStore();

  const [showEditor, setShowEditor] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<EmailTemplate | null>(null);

  // 폼 상태
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  // 에디터 열기 (신규)
  const handleNew = () => {
    setEditingTemplate(null);
    setName('');
    setSubject('');
    setBody('');
    setShowEditor(true);
  };

  // 에디터 열기 (수정)
  const handleEdit = (template: EmailTemplate) => {
    setEditingTemplate(template);
    setName(template.name);
    setSubject(template.subject);
    setBody(template.body);
    setShowEditor(true);
  };

  // 복제
  const handleDuplicate = (template: EmailTemplate) => {
    addTemplate({
      name: `${template.name} (복사본)`,
      subject: template.subject,
      body: template.body,
      variables: template.variables,
    });
  };

  // 저장
  const handleSave = () => {
    const variables = [
      ...extractTemplateVariables(subject),
      ...extractTemplateVariables(body),
    ];

    if (editingTemplate) {
      updateTemplate(editingTemplate.id, { name, subject, body, variables });
    } else {
      addTemplate({ name, subject, body, variables });
    }

    setShowEditor(false);
  };

  // 삭제 확인
  const handleDeleteClick = (id: string) => {
    setDeleteTargetId(id);
    setShowDeleteConfirm(true);
  };

  // 삭제 실행
  const handleDeleteConfirm = () => {
    if (deleteTargetId) {
      deleteTemplate(deleteTargetId);
      setShowDeleteConfirm(false);
      setDeleteTargetId(null);
    }
  };

  // 미리보기
  const handlePreview = (template: EmailTemplate) => {
    setPreviewTemplate(template);
    setShowPreview(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">템플릿</h1>
          <p className="text-foreground-muted mt-1">
            이메일 템플릿을 생성하고 관리하세요
          </p>
        </div>
        <Button onClick={handleNew} leftIcon={<Plus className="h-4 w-4" />}>
          새 템플릿
        </Button>
      </div>

      {/* 템플릿 목록 */}
      <div className="rounded-xl border border-border bg-background-secondary overflow-hidden">
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.Head>이름</Table.Head>
              <Table.Head>제목</Table.Head>
              <Table.Head>변수</Table.Head>
              <Table.Head>수정일</Table.Head>
              <Table.Head align="right">작업</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {templates.length > 0 ? (
              templates.map((template) => (
                <Table.Row key={template.id}>
                  <Table.Cell className="font-medium">{template.name}</Table.Cell>
                  <Table.Cell className="text-foreground-muted truncate max-w-[200px]">
                    {template.subject}
                  </Table.Cell>
                  <Table.Cell>
                    {template.variables.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {template.variables.slice(0, 3).map((v) => (
                          <Badge key={v} size="sm">
                            {`{{${v}}}`}
                          </Badge>
                        ))}
                        {template.variables.length > 3 && (
                          <Badge size="sm" variant="info">
                            +{template.variables.length - 3}
                          </Badge>
                        )}
                      </div>
                    ) : (
                      <span className="text-foreground-muted">-</span>
                    )}
                  </Table.Cell>
                  <Table.Cell className="text-foreground-muted">
                    {formatDate(template.updatedAt, 'short')}
                  </Table.Cell>
                  <Table.Cell align="right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handlePreview(template)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(template)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDuplicate(template)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteClick(template.id)}
                      >
                        <Trash2 className="h-4 w-4 text-error" />
                      </Button>
                    </div>
                  </Table.Cell>
                </Table.Row>
              ))
            ) : (
              <Table.Empty message="템플릿이 없습니다. 새 템플릿을 만들어보세요." colSpan={5} />
            )}
          </Table.Body>
        </Table>
      </div>

      {/* 템플릿 에디터 모달 */}
      <Modal
        isOpen={showEditor}
        onClose={() => setShowEditor(false)}
        title={editingTemplate ? '템플릿 수정' : '새 템플릿'}
        size="full"
      >
        <div className="space-y-4">
          <Input
            label="템플릿 이름"
            placeholder="템플릿 이름을 입력하세요"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="제목"
            placeholder="이메일 제목 (변수 사용: {{이름}})"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1.5">
              본문
            </label>
            <div className="border border-[#333] rounded-lg overflow-hidden">
              <EmailEditor content={body} onChange={setBody} />
            </div>
            <p className="text-sm text-foreground-muted mt-1">
              변수를 사용하려면 {`{{변수명}}`} 형식으로 입력하세요. 예: {`{{이름}}`}, {`{{회사}}`}
            </p>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setShowEditor(false)}>
              취소
            </Button>
            <Button onClick={handleSave} disabled={!name || !subject || !body}>
              저장
            </Button>
          </div>
        </div>
      </Modal>

      {/* 미리보기 모달 */}
      <Modal
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        title="템플릿 미리보기"
        size="lg"
      >
        {previewTemplate && (
          <div className="space-y-4">
            <div>
              <p className="text-sm text-foreground-muted">제목</p>
              <p className="font-medium">{previewTemplate.subject}</p>
            </div>
            {previewTemplate.variables.length > 0 && (
              <div>
                <p className="text-sm text-foreground-muted">사용된 변수</p>
                <div className="flex flex-wrap gap-2 mt-1">
                  {previewTemplate.variables.map((v) => (
                    <Badge key={v}>{`{{${v}}}`}</Badge>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="text-sm text-foreground-muted mb-2">본문</p>
              <div
                className="p-4 bg-white text-black rounded-lg prose prose-sm max-w-none email-preview"
                dangerouslySetInnerHTML={{ __html: previewTemplate.body }}
              />
            </div>
          </div>
        )}
      </Modal>

      {/* 삭제 확인 다이얼로그 */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        title="템플릿 삭제"
        message="이 템플릿을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다."
        confirmText="삭제"
        variant="danger"
      />
    </div>
  );
};
