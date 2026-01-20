// 탭 정의
export const TABS = [
  { id: 'dashboard', label: '대시보드', icon: 'LayoutDashboard' },
  { id: 'compose', label: '이메일 발송', icon: 'Mail' },
  { id: 'templates', label: '템플릿', icon: 'FileText' },
  { id: 'recipients', label: '수신자', icon: 'Users' },
  { id: 'history', label: '발송 기록', icon: 'History' },
  { id: 'monitor', label: '모니터링', icon: 'Inbox' },
  { id: 'settings', label: '설정', icon: 'Settings' },
] as const;

export type TabId = (typeof TABS)[number]['id'];

// 토스트 타입
export const TOAST_TYPES = {
  SUCCESS: 'success',
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info',
} as const;

export type ToastType = (typeof TOAST_TYPES)[keyof typeof TOAST_TYPES];

// 파일 필터
export const FILE_FILTERS = {
  EXCEL: [{ name: 'Excel Files', extensions: ['xlsx', 'xls'] }],
  CSV: [{ name: 'CSV Files', extensions: ['csv'] }],
  IMAGES: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'] }],
  DOCUMENTS: [{ name: 'Documents', extensions: ['pdf', 'doc', 'docx', 'hwp', 'txt'] }],
  ALL: [{ name: 'All Files', extensions: ['*'] }],
} as const;

// 첨부파일 용량 제한 (25MB - Gmail 기준)
export const MAX_ATTACHMENT_SIZE = 25 * 1024 * 1024;

// 이메일 발송 상태 라벨
export const SEND_STATUS_LABELS = {
  pending: '대기',
  sending: '발송 중',
  success: '성공',
  failed: '실패',
  retrying: '재시도 중',
} as const;
