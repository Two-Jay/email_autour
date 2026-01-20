# CLAUDE.md - Email Autour 개발 가이드

> 이 문서는 AI 어시스턴트가 프로젝트를 효율적으로 이해하고 20년차 시니어 프로그래머 수준의 코드를 작성하기 위한 가이드입니다.

---

## 📋 프로젝트 컨텍스트

### 프로젝트 개요
- **이름**: Email Autour
- **목적**: 이메일 자동화 데스크톱 애플리케이션
- **핵심 가치**: 단순함, 효율성, 신뢰성

### 핵심 기능 (우선순위 순)
1. 이메일 계정 관리 (SMTP/IMAP)
2. 단일/대량 이메일 발송
3. 템플릿 기반 발송 (변수 치환)
4. 수신자 관리 (Excel/CSV 지원)
5. 받은 메일 모니터링
6. 발송 기록 조회

---

## 🏗️ 아키텍처 원칙

### Electron 아키텍처
```
┌─────────────────────────────────────────────────────────────┐
│                      Main Process                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │ Email       │  │ File        │  │ electron-store      │  │
│  │ Service     │  │ Service     │  │ (설정/데이터 저장)   │  │
│  │ (Nodemailer)│  │ (xlsx,csv)  │  │                     │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
│                         │                                    │
│                    IPC Bridge                                │
│                         │                                    │
├─────────────────────────────────────────────────────────────┤
│                   Preload Script                             │
│              (contextBridge로 안전한 API 노출)                │
├─────────────────────────────────────────────────────────────┤
│                    Renderer Process                          │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                    React App                         │    │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐             │    │
│  │  │ Pages   │  │ Hooks   │  │ Store   │             │    │
│  │  └─────────┘  └─────────┘  └─────────┘             │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### 핵심 원칙
1. **Main Process**: Node.js API 사용 (파일, 네트워크, 시스템)
2. **Renderer Process**: UI 렌더링만 담당 (순수 React)
3. **IPC 통신**: contextBridge를 통한 안전한 통신만 허용
4. **nodeIntegration: false** 필수 (보안)

---

## 📁 프로젝트 구조

```
email_autour/
├── src/
│   ├── main/                    # Electron Main Process
│   │   ├── index.ts             # 앱 엔트리, 윈도우 생성
│   │   ├── preload.ts           # Preload 스크립트
│   │   ├── ipc/                 # IPC 핸들러
│   │   │   ├── index.ts         # IPC 핸들러 등록
│   │   │   ├── email.ipc.ts     # 이메일 관련 IPC
│   │   │   ├── file.ipc.ts      # 파일 관련 IPC
│   │   │   └── store.ipc.ts     # 저장소 관련 IPC
│   │   ├── services/            # 비즈니스 로직
│   │   │   ├── email.service.ts # 이메일 발송/수신
│   │   │   ├── file.service.ts  # Excel/CSV 처리
│   │   │   └── store.service.ts # electron-store 래퍼
│   │   └── utils/               # Main 유틸리티
│   │
│   ├── renderer/                # React 앱 (Renderer Process)
│   │   ├── App.tsx              # 앱 루트
│   │   ├── main.tsx             # React 엔트리
│   │   ├── components/          # 재사용 컴포넌트
│   │   │   ├── ui/              # 기본 UI 컴포넌트
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Input.tsx
│   │   │   │   ├── Modal.tsx
│   │   │   │   ├── Toast.tsx
│   │   │   │   ├── Table.tsx
│   │   │   │   └── Skeleton.tsx
│   │   │   ├── layout/          # 레이아웃 컴포넌트
│   │   │   │   ├── Header.tsx
│   │   │   │   ├── TabNav.tsx
│   │   │   │   └── Layout.tsx
│   │   │   ├── editor/          # 이메일 에디터
│   │   │   │   ├── EmailEditor.tsx
│   │   │   │   ├── Toolbar.tsx
│   │   │   │   └── extensions/  # TipTap 확장
│   │   │   └── email/           # 이메일 관련
│   │   │       ├── RecipientList.tsx
│   │   │       ├── AttachmentList.tsx
│   │   │       └── SendProgress.tsx
│   │   ├── pages/               # 페이지 컴포넌트
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Compose.tsx      # 이메일 발송
│   │   │   ├── Templates.tsx
│   │   │   ├── Recipients.tsx
│   │   │   ├── History.tsx
│   │   │   ├── Monitor.tsx
│   │   │   └── Settings.tsx
│   │   ├── hooks/               # 커스텀 훅
│   │   │   ├── useEmail.ts
│   │   │   ├── useStore.ts
│   │   │   ├── useToast.ts
│   │   │   └── useFileImport.ts
│   │   ├── stores/              # 상태 관리 (Zustand 권장)
│   │   │   ├── emailStore.ts
│   │   │   ├── settingsStore.ts
│   │   │   └── uiStore.ts
│   │   ├── styles/              # 스타일
│   │   │   ├── globals.css      # Tailwind + 전역 스타일
│   │   │   └── fonts.css        # 폰트 정의
│   │   └── lib/                 # 유틸리티
│   │       ├── utils.ts         # 공통 유틸
│   │       ├── constants.ts     # 상수
│   │       └── api.ts           # IPC 래퍼
│   │
│   └── shared/                  # Main/Renderer 공유
│       ├── types/               # TypeScript 타입
│       │   ├── email.types.ts
│       │   ├── settings.types.ts
│       │   └── ipc.types.ts
│       ├── schemas/             # Zod 스키마
│       │   ├── email.schema.ts
│       │   └── settings.schema.ts
│       └── constants/           # 공유 상수
│           └── ipc-channels.ts  # IPC 채널명
│
├── public/                      # 정적 파일
├── resources/                   # 빌드 리소스 (아이콘 등)
├── scripts/                     # 개발 환경 스크립트
│   ├── setup.ps1               # Windows 설치 스크립트
│   └── setup.sh                # macOS/Linux 설치 스크립트
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── electron-builder.json
├── REQUIREMENTS.md
└── CLAUDE.md
```

---

## 💻 코딩 컨벤션

### TypeScript
```typescript
// ✅ 명시적 타입 선언
interface EmailRecipient {
  email: string;
  name?: string;
  variables?: Record<string, string>;
}

// ✅ 함수는 화살표 함수 + 명시적 반환 타입
const sendEmail = async (recipient: EmailRecipient): Promise<SendResult> => {
  // ...
};

// ✅ enum 대신 const 객체 + as const
const SendStatus = {
  PENDING: 'pending',
  SUCCESS: 'success',
  FAILED: 'failed',
} as const;
type SendStatus = typeof SendStatus[keyof typeof SendStatus];

// ❌ any 금지, unknown 사용 후 타입 가드
// ❌ 타입 단언(as) 최소화
```

### React 컴포넌트
```typescript
// ✅ 함수 컴포넌트 + Props 인터페이스
interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

const Button = ({ 
  variant = 'primary', 
  size = 'md', 
  disabled = false,
  onClick,
  children 
}: ButtonProps) => {
  return (
    <button
      className={cn(
        'rounded transition-colors',
        variants[variant],
        sizes[size],
        disabled && 'opacity-50 cursor-not-allowed'
      )}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
};

// ✅ 컴포넌트 파일 구조
// 1. imports
// 2. types/interfaces
// 3. constants
// 4. component
// 5. export
```

### 파일/폴더 네이밍
```
컴포넌트: PascalCase.tsx     (Button.tsx, EmailEditor.tsx)
훅:      camelCase.ts       (useEmail.ts, useToast.ts)
유틸:    camelCase.ts       (utils.ts, formatDate.ts)
타입:    kebab-case.types.ts (email.types.ts)
상수:    kebab-case.ts      (ipc-channels.ts)
```

### Import 순서
```typescript
// 1. React/외부 라이브러리
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';

// 2. 내부 컴포넌트
import { Button, Input } from '@/components/ui';
import { Layout } from '@/components/layout';

// 3. 훅/스토어
import { useEmail } from '@/hooks/useEmail';
import { useSettingsStore } from '@/stores/settingsStore';

// 4. 유틸/타입
import { cn, formatDate } from '@/lib/utils';
import type { EmailRecipient } from '@/shared/types';

// 5. 스타일 (필요시)
import './styles.css';
```

---

## 🔒 보안 원칙

### Electron 보안 필수 설정
```typescript
// main/index.ts
const mainWindow = new BrowserWindow({
  webPreferences: {
    nodeIntegration: false,        // 필수: Node.js 직접 접근 차단
    contextIsolation: true,        // 필수: 컨텍스트 격리
    sandbox: true,                 // 권장: 샌드박스 활성화
    preload: path.join(__dirname, 'preload.js'),
  },
});
```

### IPC 통신 패턴
```typescript
// shared/constants/ipc-channels.ts
export const IPC_CHANNELS = {
  EMAIL: {
    SEND: 'email:send',
    SEND_BULK: 'email:send-bulk',
    FETCH: 'email:fetch',
  },
  FILE: {
    IMPORT: 'file:import',
    EXPORT: 'file:export',
  },
  STORE: {
    GET: 'store:get',
    SET: 'store:set',
  },
} as const;

// main/preload.ts
import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/constants/ipc-channels';

contextBridge.exposeInMainWorld('electronAPI', {
  email: {
    send: (data: EmailData) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL.SEND, data),
    sendBulk: (data: BulkEmailData) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL.SEND_BULK, data),
  },
  file: {
    import: (type: 'excel' | 'csv') => ipcRenderer.invoke(IPC_CHANNELS.FILE.IMPORT, type),
  },
  store: {
    get: <T>(key: string) => ipcRenderer.invoke(IPC_CHANNELS.STORE.GET, key) as Promise<T>,
    set: <T>(key: string, value: T) => ipcRenderer.invoke(IPC_CHANNELS.STORE.SET, key, value),
  },
});

// renderer/lib/api.ts - Renderer에서 사용
export const api = window.electronAPI;
```

### 민감 정보 저장
```typescript
// 앱 비밀번호는 암호화하여 저장
import { safeStorage } from 'electron';

const encryptPassword = (password: string): string => {
  if (safeStorage.isEncryptionAvailable()) {
    return safeStorage.encryptString(password).toString('base64');
  }
  throw new Error('Encryption not available');
};

const decryptPassword = (encrypted: string): string => {
  return safeStorage.decryptString(Buffer.from(encrypted, 'base64'));
};
```

---

## ⚡ 성능 최적화

### React 최적화
```typescript
// ✅ 무거운 연산은 useMemo
const filteredRecipients = useMemo(() => {
  return recipients.filter(r => r.email.includes(searchTerm));
}, [recipients, searchTerm]);

// ✅ 콜백은 useCallback
const handleSend = useCallback(async () => {
  await api.email.send(emailData);
}, [emailData]);

// ✅ 큰 리스트는 가상화 (TanStack Virtual 또는 react-window)
import { useVirtualizer } from '@tanstack/react-virtual';

// ✅ 컴포넌트 lazy loading
const Templates = lazy(() => import('./pages/Templates'));

// ✅ 상태 분리 - 자주 변경되는 상태는 별도 컴포넌트로
const SendProgress = memo(({ progress }: { progress: number }) => (
  <div className="h-2 bg-gray-200 rounded">
    <div 
      className="h-full bg-white rounded transition-all" 
      style={{ width: `${progress}%` }} 
    />
  </div>
));
```

### 대량 발송 최적화
```typescript
// ✅ 청크 단위 처리 + 랜덤 딜레이
const sendBulkEmails = async (
  recipients: EmailRecipient[],
  template: EmailTemplate,
  options: SendOptions
) => {
  const results: SendResult[] = [];
  
  for (const recipient of recipients) {
    // 시간당 발송 제한 체크
    await checkRateLimit(options.maxPerHour);
    
    // 랜덤 슬리퍼
    if (options.randomSleep) {
      const delay = randomBetween(options.sleepMin, options.sleepMax);
      await sleep(delay * 1000);
    }
    
    try {
      const result = await sendSingleEmail(recipient, template);
      results.push(result);
    } catch (error) {
      if (options.onFailure === 'stop') throw error;
      if (options.onFailure === 'retry') {
        // 재시도 로직
      }
      results.push({ success: false, error, recipient });
    }
    
    // 진행률 업데이트 (IPC로 Renderer에 전달)
    sendProgress(results.length / recipients.length * 100);
  }
  
  return results;
};
```

---

## 🧩 컴포넌트 설계 패턴

### Compound Component 패턴
```typescript
// 복합 컴포넌트 예시: Table
interface TableProps {
  children: React.ReactNode;
}

const Table = ({ children }: TableProps) => (
  <table className="w-full">{children}</table>
);

Table.Header = ({ children }: { children: React.ReactNode }) => (
  <thead className="bg-gray-900">{children}</thead>
);

Table.Body = ({ children }: { children: React.ReactNode }) => (
  <tbody>{children}</tbody>
);

Table.Row = ({ children }: { children: React.ReactNode }) => (
  <tr className="border-b border-gray-800">{children}</tr>
);

// 사용
<Table>
  <Table.Header>...</Table.Header>
  <Table.Body>...</Table.Body>
</Table>
```

### Custom Hook 패턴
```typescript
// ✅ 비즈니스 로직 캡슐화
const useEmailSender = () => {
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const { addToast } = useToast();

  const send = async (data: EmailData) => {
    setStatus('sending');
    try {
      await api.email.send(data);
      setStatus('success');
      addToast({ type: 'success', message: '발송 완료' });
    } catch (error) {
      setStatus('error');
      addToast({ type: 'error', message: '발송 실패' });
    }
  };

  const sendBulk = async (data: BulkEmailData) => {
    setStatus('sending');
    // 진행률 구독
    const unsubscribe = api.email.onProgress((p) => setProgress(p));
    
    try {
      const result = await api.email.sendBulk(data);
      setStatus('success');
      addToast({ 
        type: 'success', 
        message: `성공 ${result.success}건, 실패 ${result.failed}건` 
      });
    } finally {
      unsubscribe();
    }
  };

  return { status, progress, send, sendBulk };
};
```

---

## 🗃️ 상태 관리 (Zustand)

```typescript
// stores/settingsStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  theme: 'dark' | 'light';
  font: string;
  fontSize: 'sm' | 'md' | 'lg';
  sendOptions: {
    randomSleep: boolean;
    sleepMin: number;
    sleepMax: number;
    maxPerHour: number;
    onFailure: 'retry' | 'skip' | 'stop';
    maxRetries: number;
  };
  
  // Actions
  setTheme: (theme: 'dark' | 'light') => void;
  setFont: (font: string) => void;
  updateSendOptions: (options: Partial<SettingsState['sendOptions']>) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      font: 'Pretendard',
      fontSize: 'md',
      sendOptions: {
        randomSleep: true,
        sleepMin: 0.2,
        sleepMax: 2.0,
        maxPerHour: 100,
        onFailure: 'retry',
        maxRetries: 3,
      },
      
      setTheme: (theme) => set({ theme }),
      setFont: (font) => set({ font }),
      updateSendOptions: (options) => 
        set((state) => ({ 
          sendOptions: { ...state.sendOptions, ...options } 
        })),
    }),
    { name: 'email-autour-settings' }
  )
);
```

---

## 🧪 에러 처리

### 에러 타입 정의
```typescript
// shared/types/errors.ts
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public recoverable: boolean = true
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class EmailError extends AppError {
  constructor(
    message: string,
    public recipient?: string,
    code = 'EMAIL_ERROR'
  ) {
    super(message, code);
    this.name = 'EmailError';
  }
}

// 에러 코드 상수
export const ErrorCodes = {
  SMTP_CONNECTION_FAILED: 'SMTP_CONNECTION_FAILED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  FILE_PARSE_ERROR: 'FILE_PARSE_ERROR',
} as const;
```

### 에러 처리 패턴
```typescript
// Main Process
ipcMain.handle(IPC_CHANNELS.EMAIL.SEND, async (_, data: EmailData) => {
  try {
    return await emailService.send(data);
  } catch (error) {
    // 에러를 구조화하여 반환 (IPC는 Error 객체 직렬화 불가)
    if (error instanceof EmailError) {
      return { success: false, error: { code: error.code, message: error.message } };
    }
    return { success: false, error: { code: 'UNKNOWN', message: 'Unknown error' } };
  }
});

// Renderer - 전역 에러 바운더리
const ErrorFallback = ({ error, resetErrorBoundary }: FallbackProps) => (
  <div className="p-8 text-center">
    <h2 className="text-xl mb-4">오류가 발생했습니다</h2>
    <p className="text-gray-400 mb-4">{error.message}</p>
    <Button onClick={resetErrorBoundary}>다시 시도</Button>
  </div>
);
```

---

## 📝 개발 가이드라인

### DO (해야 할 것)
- ✅ 모든 함수/컴포넌트에 명확한 타입 정의
- ✅ 에러 상황 항상 고려하고 사용자에게 피드백
- ✅ 긴 작업은 진행률 표시
- ✅ 중요 액션은 확인 다이얼로그
- ✅ 민감 정보는 암호화 저장
- ✅ IPC 통신은 항상 preload를 통해
- ✅ 컴포넌트는 단일 책임 원칙
- ✅ 비즈니스 로직은 커스텀 훅으로 분리

### DON'T (하지 말 것)
- ❌ any 타입 사용
- ❌ nodeIntegration: true 설정
- ❌ Renderer에서 직접 Node.js API 호출
- ❌ 비밀번호 평문 저장
- ❌ 무한 루프/재귀 가능성 있는 코드
- ❌ 에러 무시 (empty catch)
- ❌ 하드코딩된 문자열 (상수로 분리)
- ❌ 거대한 컴포넌트 (300줄 이상)

---

## 🎨 UI 구현 가이드

### Tailwind 클래스 패턴
```typescript
// ✅ cn 유틸리티로 조건부 클래스 결합
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

// 사용
<div className={cn(
  'p-4 rounded-lg transition-colors',
  isActive && 'bg-white/10',
  isDisabled && 'opacity-50'
)} />
```

### 다크/라이트 테마
```typescript
// tailwind.config.js
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 모노톤 팔레트
        background: {
          DEFAULT: 'var(--background)',
          secondary: 'var(--background-secondary)',
        },
        foreground: {
          DEFAULT: 'var(--foreground)',
          muted: 'var(--foreground-muted)',
        },
      },
    },
  },
};

// globals.css
:root {
  --background: #ffffff;
  --background-secondary: #f5f5f5;
  --foreground: #171717;
  --foreground-muted: #737373;
}

.dark {
  --background: #0a0a0a;
  --background-secondary: #171717;
  --foreground: #fafafa;
  --foreground-muted: #a3a3a3;
}
```

---

## 📦 의존성 관리

### 개발 환경 요구사항
```bash
Node.js >= 20.11.0 (LTS)
npm >= 10.x
```

### 핵심 의존성 (LTS 기준 2026-01)
```json
{
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "electron-store": "^8.2.0",
    "nodemailer": "^6.9.0",
    "imap": "^0.8.19",
    "mailparser": "^3.7.0",
    "exceljs": "^4.4.0",
    "papaparse": "^5.4.0",
    "@tiptap/react": "^2.4.0",
    "@tiptap/starter-kit": "^2.4.0",
    "@tiptap/extension-image": "^2.4.0",
    "@tanstack/react-table": "^8.17.0",
    "react-hook-form": "^7.52.0",
    "zod": "^3.23.0",
    "zustand": "^4.5.0",
    "lucide-react": "^0.400.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.3.0"
  },
  "devDependencies": {
    "electron": "^29.0.0",
    "electron-builder": "^24.13.0",
    "vite": "^5.4.0",
    "typescript": "^5.4.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@types/node": "^20.x"
  }
}
```

### 새 패키지 추가 기준
1. 필수 기능인가? 직접 구현 대비 이점이 명확한가?
2. 유지보수가 활발한가? (최근 커밋, 이슈 대응)
3. 번들 사이즈 영향은?
4. 보안 취약점은 없는가?

### 버전 업데이트 정책
- **Major 업데이트**: 충분한 테스트 후 적용
- **Minor 업데이트**: 변경사항 확인 후 적용
- **Patch 업데이트**: 보안 패치는 즉시 적용

---

## 🚀 개발 워크플로우

### 개발 환경 자동 설치

프로젝트에는 개발 환경이 없는 컴퓨터에서도 자동으로 필수 도구를 설치하는 스크립트가 포함되어 있습니다.

```bash
# Windows (PowerShell 관리자 권한)
.\scripts\setup.ps1

# macOS / Linux
chmod +x scripts/setup.sh
./scripts/setup.sh
```

#### setup 스크립트 구현 가이드
```powershell
# scripts/setup.ps1 (Windows)
$ErrorActionPreference = "Stop"

Write-Host "🔍 개발 환경 확인 중..." -ForegroundColor Cyan

# Node.js 확인
$nodeVersion = $null
try {
    $nodeVersion = node -v 2>$null
} catch {}

if (-not $nodeVersion) {
    Write-Host "❌ Node.js가 설치되어 있지 않습니다." -ForegroundColor Red
    Write-Host "📦 Node.js LTS 설치 중..." -ForegroundColor Yellow
    
    # winget으로 설치 (Windows 10 이상)
    winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
    
    # 환경 변수 새로고침
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
} else {
    Write-Host "✅ Node.js $nodeVersion 확인됨" -ForegroundColor Green
}

# npm 버전 확인
$npmVersion = npm -v
Write-Host "✅ npm v$npmVersion 확인됨" -ForegroundColor Green

# 의존성 설치
Write-Host "📦 의존성 설치 중..." -ForegroundColor Yellow
npm install

Write-Host "✅ 설치 완료!" -ForegroundColor Green
Write-Host "🚀 npm run dev 로 개발 서버를 시작하세요." -ForegroundColor Cyan
```

```bash
# scripts/setup.sh (macOS/Linux)
#!/bin/bash
set -e

echo "🔍 개발 환경 확인 중..."

# Node.js 확인
if ! command -v node &> /dev/null; then
    echo "❌ Node.js가 설치되어 있지 않습니다."
    echo "📦 nvm을 통해 Node.js LTS 설치 중..."
    
    # nvm 설치
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
    
    # nvm 로드
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
    
    # Node.js LTS 설치
    nvm install --lts
    nvm use --lts
else
    echo "✅ Node.js $(node -v) 확인됨"
fi

# npm 확인
echo "✅ npm v$(npm -v) 확인됨"

# 의존성 설치
echo "📦 의존성 설치 중..."
npm install

echo "✅ 설치 완료!"
echo "🚀 npm run dev 로 개발 서버를 시작하세요."
```

### 브랜치 전략
```
main        - 프로덕션 릴리즈
├── develop - 개발 통합
    ├── feature/xxx - 기능 개발
    ├── fix/xxx     - 버그 수정
    └── refactor/xxx - 리팩토링
```

### 커밋 메시지
```
feat: 대량 메일 발송 기능 추가
fix: 이메일 발송 실패 시 재시도 로직 수정
refactor: EmailService 클래스 분리
style: 버튼 컴포넌트 hover 효과 개선
docs: README 설치 가이드 추가
chore: 의존성 업데이트
```

---

## ⚠️ 주의사항

1. **Electron 버전 호환성**: Node.js 버전과 Electron 버전 호환 확인
2. **크로스 플랫폼**: 경로 구분자 등 OS 차이 고려 (path.join 사용)
3. **한글 인코딩**: CSV 파일 EUC-KR 인코딩 처리 필수
4. **메모리 누수**: 이벤트 리스너 정리, 인터벌 해제 철저히
5. **빌드 테스트**: Windows/macOS 모두에서 빌드 테스트

---

*이 문서는 프로젝트 진행에 따라 지속적으로 업데이트됩니다.*
