import { useEffect, useState } from 'react';
import {
  User,
  Mail,
  Server,
  Send,
  Clock,
  Database,
  Palette,
  Plus,
  Trash2,
  Edit,
  Check,
  Loader2,
} from 'lucide-react';
import { Button, Input, Select, Checkbox, Modal, ConfirmDialog, Tabs } from '@/components/ui';
import { useSettingsStore, useUIStore } from '@/stores';
import { useEmail } from '@/hooks/useEmail';
import { SMTP_PRESETS, IMAP_PRESETS } from '@shared/types/settings.types';
import type { AccountSettings } from '@shared/types/settings.types';

export const Settings = () => {
  const {
    settings,
    loadSettings,
    saveSettings,
    addAccount,
    updateAccount,
    removeAccount,
    setDefaultAccount,
    updateSendSettings,
    updateMonitoringSettings,
    updateDataSettings,
    isLoading,
  } = useSettingsStore();
  const { updateSettings: updateUISettings, settings: uiSettings } = useUIStore();
  const { testConnection } = useEmail();

  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountSettings | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [testingConnection, setTestingConnection] = useState<{ id: string; type: 'smtp' | 'imap' } | null>(null);

  // 계정 폼 상태
  const [accountForm, setAccountForm] = useState({
    name: '',
    senderName: '',
    email: '',
    password: '',
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    smtpSecure: false,
    imapHost: 'imap.gmail.com',
    imapPort: 993,
    imapTls: true,
    isDefault: false,
  });

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  // 계정 추가/수정 모달 열기
  const openAccountModal = (account?: AccountSettings) => {
    if (account) {
      setEditingAccount(account);
      setAccountForm({
        name: account.name,
        senderName: account.senderName || '',
        email: account.email,
        password: '', // 비밀번호는 표시하지 않음
        smtpHost: account.smtp.host,
        smtpPort: account.smtp.port,
        smtpSecure: account.smtp.secure,
        imapHost: account.imap.host,
        imapPort: account.imap.port,
        imapTls: account.imap.tls,
        isDefault: account.isDefault,
      });
    } else {
      setEditingAccount(null);
      setAccountForm({
        name: '',
        senderName: '',
        email: '',
        password: '',
        smtpHost: 'smtp.gmail.com',
        smtpPort: 587,
        smtpSecure: false,
        imapHost: 'imap.gmail.com',
        imapPort: 993,
        imapTls: true,
        isDefault: settings.accounts.length === 0,
      });
    }
    setShowAccountModal(true);
  };

  // 프리셋 적용
  const applyPreset = (provider: 'gmail' | 'naver' | 'daum' | 'outlook') => {
    const smtp = SMTP_PRESETS[provider];
    const imap = IMAP_PRESETS[provider];
    setAccountForm((prev) => ({
      ...prev,
      smtpHost: smtp.host,
      smtpPort: smtp.port,
      smtpSecure: smtp.secure,
      imapHost: imap.host,
      imapPort: imap.port,
      imapTls: imap.tls,
    }));
  };

  // 계정 저장
  const handleSaveAccount = () => {
    const accountData = {
      name: accountForm.name,
      senderName: accountForm.senderName || undefined,
      email: accountForm.email,
      encryptedPassword: accountForm.password, // Main Process에서 암호화
      smtp: {
        host: accountForm.smtpHost,
        port: accountForm.smtpPort,
        secure: accountForm.smtpSecure,
      },
      imap: {
        host: accountForm.imapHost,
        port: accountForm.imapPort,
        tls: accountForm.imapTls,
      },
      isDefault: accountForm.isDefault,
    };

    if (editingAccount) {
      updateAccount(editingAccount.id, {
        ...accountData,
        encryptedPassword: accountForm.password || editingAccount.encryptedPassword,
      });
    } else {
      addAccount(accountData);
    }

    setShowAccountModal(false);
    saveSettings();
  };

  // 연결 테스트
  const handleTestConnection = async (accountId: string, type: 'smtp' | 'imap') => {
    setTestingConnection({ id: accountId, type });
    await testConnection(accountId, type);
    setTestingConnection(null);
  };

  // 계정 삭제
  const handleDeleteAccount = () => {
    if (deleteTargetId) {
      removeAccount(deleteTargetId);
      setShowDeleteConfirm(false);
      setDeleteTargetId(null);
      saveSettings();
    }
  };

  // 설정 저장
  const handleSave = async () => {
    await saveSettings();
  };

  const providerOptions = [
    { value: '', label: '프리셋 선택' },
    { value: 'gmail', label: 'Gmail' },
    { value: 'naver', label: 'Naver' },
    { value: 'daum', label: 'Daum' },
    { value: 'outlook', label: 'Outlook' },
  ];

  const themeOptions = [
    { value: 'dark', label: '다크' },
    { value: 'light', label: '라이트' },
  ];

  const fontOptions = [
    { value: 'Pretendard', label: 'Pretendard' },
    { value: 'Noto Sans KR', label: 'Noto Sans KR' },
    { value: 'IBM Plex Sans KR', label: 'IBM Plex Sans KR' },
    { value: 'system', label: '시스템 폰트' },
  ];

  const fontSizeOptions = [
    { value: 'sm', label: '소' },
    { value: 'md', label: '중' },
    { value: 'lg', label: '대' },
  ];

  const encodingOptions = [
    { value: 'utf-8', label: 'UTF-8' },
    { value: 'euc-kr', label: 'EUC-KR' },
    { value: 'auto', label: '자동 감지' },
  ];

  const failureOptions = [
    { value: 'retry', label: '재시도' },
    { value: 'skip', label: '건너뛰기' },
    { value: 'stop', label: '중단' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">설정</h1>
          <p className="text-foreground-muted mt-1">애플리케이션 설정을 관리하세요</p>
        </div>
        <Button onClick={handleSave} loading={isLoading}>
          저장
        </Button>
      </div>

      {/* 탭 기반 설정 */}
      <Tabs defaultTab="accounts">
        <Tabs.List>
          <Tabs.Trigger value="accounts">
            <User className="h-4 w-4 mr-2" />
            계정
          </Tabs.Trigger>
          <Tabs.Trigger value="send">
            <Send className="h-4 w-4 mr-2" />
            발송
          </Tabs.Trigger>
          <Tabs.Trigger value="monitoring">
            <Clock className="h-4 w-4 mr-2" />
            모니터링
          </Tabs.Trigger>
          <Tabs.Trigger value="data">
            <Database className="h-4 w-4 mr-2" />
            데이터
          </Tabs.Trigger>
          <Tabs.Trigger value="ui">
            <Palette className="h-4 w-4 mr-2" />
            UI
          </Tabs.Trigger>
        </Tabs.List>

        {/* 계정 설정 */}
        <Tabs.Content value="accounts" className="mt-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">이메일 계정</h3>
              <Button
                onClick={() => openAccountModal()}
                leftIcon={<Plus className="h-4 w-4" />}
              >
                계정 추가
              </Button>
            </div>

            {settings.accounts.length > 0 ? (
              <div className="space-y-3">
                {settings.accounts.map((account) => (
                  <div
                    key={account.id}
                    className="flex items-center justify-between p-4 rounded-xl border border-border bg-background-secondary"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-background-tertiary flex items-center justify-center">
                        <Mail className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{account.name}</p>
                          {account.senderName && (
                            <span className="px-2 py-0.5 text-xs bg-blue-500/20 text-blue-300 rounded border border-blue-500/30">
                              {account.senderName}
                            </span>
                          )}
                          {account.isDefault && (
                            <span className="px-2 py-0.5 text-xs bg-foreground text-background rounded">
                              기본
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-foreground-muted">{account.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleTestConnection(account.id, 'smtp')}
                        disabled={testingConnection?.id === account.id}
                      >
                        {testingConnection?.id === account.id && testingConnection?.type === 'smtp' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'SMTP 테스트'
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleTestConnection(account.id, 'imap')}
                        disabled={testingConnection?.id === account.id}
                      >
                        {testingConnection?.id === account.id && testingConnection?.type === 'imap' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'IMAP 테스트'
                        )}
                      </Button>
                      {!account.isDefault && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setDefaultAccount(account.id);
                            saveSettings();
                          }}
                        >
                          기본 설정
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openAccountModal(account)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDeleteTargetId(account.id);
                          setShowDeleteConfirm(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-error" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-foreground-muted border-2 border-dashed border-border rounded-xl">
                <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>등록된 계정이 없습니다.</p>
                <p className="text-sm mt-1">계정을 추가하여 이메일 발송을 시작하세요.</p>
              </div>
            )}
          </div>
        </Tabs.Content>

        {/* 발송 설정 */}
        <Tabs.Content value="send" className="mt-6">
          <div className="space-y-6 max-w-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">랜덤 슬리퍼</p>
                <p className="text-sm text-foreground-muted">대량 발송 시 랜덤 딜레이 적용</p>
              </div>
              <Checkbox
                checked={settings.send.randomSleep}
                onChange={(e) => updateSendSettings({ randomSleep: e.target.checked })}
              />
            </div>

            {settings.send.randomSleep && (
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="최소 딜레이 (초)"
                  type="number"
                  step="0.1"
                  min="0"
                  max="60"
                  value={settings.send.sleepMin}
                  onChange={(e) => updateSendSettings({ sleepMin: parseFloat(e.target.value) })}
                />
                <Input
                  label="최대 딜레이 (초)"
                  type="number"
                  step="0.1"
                  min="0"
                  max="300"
                  value={settings.send.sleepMax}
                  onChange={(e) => updateSendSettings({ sleepMax: parseFloat(e.target.value) })}
                />
              </div>
            )}

            <Input
              label="시간당 발송 제한"
              type="number"
              min="0"
              max="1000"
              value={settings.send.maxPerHour}
              onChange={(e) => updateSendSettings({ maxPerHour: parseInt(e.target.value) })}
            />
            <p className="text-sm text-foreground-muted -mt-4">0 = 무제한</p>

            <Select
              label="발송 실패 시 동작"
              options={failureOptions}
              value={settings.send.onFailure}
              onChange={(e) => updateSendSettings({ onFailure: e.target.value as 'retry' | 'skip' | 'stop' })}
            />

            {settings.send.onFailure === 'retry' && (
              <Input
                label="최대 재시도 횟수"
                type="number"
                min="0"
                max="10"
                value={settings.send.maxRetries}
                onChange={(e) => updateSendSettings({ maxRetries: parseInt(e.target.value) })}
              />
            )}
          </div>
        </Tabs.Content>

        {/* 모니터링 설정 */}
        <Tabs.Content value="monitoring" className="mt-6">
          <div className="space-y-6 max-w-xl">
            <Input
              label="모니터링 주기 (분)"
              type="number"
              min="1"
              max="60"
              value={settings.monitoring.interval}
              onChange={(e) => updateMonitoringSettings({ interval: parseInt(e.target.value) })}
            />

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">자동 시작</p>
                <p className="text-sm text-foreground-muted">앱 시작 시 자동으로 모니터링 시작</p>
              </div>
              <Checkbox
                checked={settings.monitoring.autoStart}
                onChange={(e) => updateMonitoringSettings({ autoStart: e.target.checked })}
              />
            </div>
          </div>
        </Tabs.Content>

        {/* 데이터 설정 */}
        <Tabs.Content value="data" className="mt-6">
          <div className="space-y-6 max-w-xl">
            <Select
              label="기본 파일 인코딩"
              options={encodingOptions}
              value={settings.data.defaultEncoding}
              onChange={(e) => updateDataSettings({ defaultEncoding: e.target.value as 'utf-8' | 'euc-kr' | 'auto' })}
            />
            <p className="text-sm text-foreground-muted -mt-4">
              CSV 파일 불러오기 시 사용할 인코딩을 선택하세요.
            </p>
          </div>
        </Tabs.Content>

        {/* UI 설정 */}
        <Tabs.Content value="ui" className="mt-6">
          <div className="space-y-6 max-w-xl">
            <Select
              label="테마"
              options={themeOptions}
              value={uiSettings.theme}
              onChange={(e) => updateUISettings({ theme: e.target.value as 'dark' | 'light' })}
            />

            <Select
              label="폰트"
              options={fontOptions}
              value={uiSettings.fontFamily}
              onChange={(e) => updateUISettings({ fontFamily: e.target.value as typeof uiSettings.fontFamily })}
            />

            <Select
              label="폰트 크기"
              options={fontSizeOptions}
              value={uiSettings.fontSize}
              onChange={(e) => updateUISettings({ fontSize: e.target.value as 'sm' | 'md' | 'lg' })}
            />
          </div>
        </Tabs.Content>
      </Tabs>

      {/* 계정 추가/수정 모달 */}
      <Modal
        isOpen={showAccountModal}
        onClose={() => setShowAccountModal(false)}
        title={editingAccount ? '계정 수정' : '계정 추가'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="계정 이름"
              placeholder="예: 회사 메일"
              value={accountForm.name}
              onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
            />
            <Select
              label="프리셋"
              options={providerOptions}
              onChange={(e) => e.target.value && applyPreset(e.target.value as 'gmail' | 'naver' | 'daum' | 'outlook')}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="발신자 이름"
              placeholder="예: 홍길동 (수신자에게 표시)"
              value={accountForm.senderName}
              onChange={(e) => setAccountForm({ ...accountForm, senderName: e.target.value })}
            />
            <Input
              label="이메일 주소"
              type="email"
              placeholder="email@example.com"
              value={accountForm.email}
              onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
            />
          </div>

          <Input
            label="앱 비밀번호"
            type="password"
            placeholder={editingAccount ? '변경하려면 입력하세요' : '앱 비밀번호를 입력하세요'}
            value={accountForm.password}
            onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })}
          />

          <div className="grid grid-cols-3 gap-4">
            <Input
              label="SMTP 서버"
              placeholder="smtp.example.com"
              value={accountForm.smtpHost}
              onChange={(e) => setAccountForm({ ...accountForm, smtpHost: e.target.value })}
            />
            <Input
              label="SMTP 포트"
              type="number"
              value={accountForm.smtpPort}
              onChange={(e) => setAccountForm({ ...accountForm, smtpPort: parseInt(e.target.value) })}
            />
            <div className="flex items-end pb-2">
              <Checkbox
                label="SSL/TLS"
                checked={accountForm.smtpSecure}
                onChange={(e) => setAccountForm({ ...accountForm, smtpSecure: e.target.checked })}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Input
              label="IMAP 서버"
              placeholder="imap.example.com"
              value={accountForm.imapHost}
              onChange={(e) => setAccountForm({ ...accountForm, imapHost: e.target.value })}
            />
            <Input
              label="IMAP 포트"
              type="number"
              value={accountForm.imapPort}
              onChange={(e) => setAccountForm({ ...accountForm, imapPort: parseInt(e.target.value) })}
            />
            <div className="flex items-end pb-2">
              <Checkbox
                label="TLS"
                checked={accountForm.imapTls}
                onChange={(e) => setAccountForm({ ...accountForm, imapTls: e.target.checked })}
              />
            </div>
          </div>

          <Checkbox
            label="기본 계정으로 설정"
            checked={accountForm.isDefault}
            onChange={(e) => setAccountForm({ ...accountForm, isDefault: e.target.checked })}
          />

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setShowAccountModal(false)}>
              취소
            </Button>
            <Button
              onClick={handleSaveAccount}
              disabled={!accountForm.name || !accountForm.email || (!editingAccount && !accountForm.password)}
            >
              저장
            </Button>
          </div>
        </div>
      </Modal>

      {/* 계정 삭제 확인 */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteAccount}
        title="계정 삭제"
        message="이 계정을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다."
        confirmText="삭제"
        variant="danger"
      />
    </div>
  );
};
