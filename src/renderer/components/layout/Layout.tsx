import { type ReactNode } from 'react';
import { Header } from './Header';
import { TabNav } from './TabNav';
import { ToastContainer } from '../ui/Toast';
import { useUIStore } from '@/stores/uiStore';
import type { TabId } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface LayoutProps {
  children: ReactNode;
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

export const Layout = ({ children, activeTab, onTabChange }: LayoutProps) => {
  const { toasts, removeToast, settings } = useUIStore();

  // 테마 및 폰트 클래스
  const themeClass = settings.theme === 'light' ? 'light' : 'dark';
  const fontClass = {
    'Pretendard': '',
    'Noto Sans KR': 'font-noto',
    'IBM Plex Sans KR': 'font-ibm',
    'system': 'font-system',
  }[settings.fontFamily] || '';
  const fontSizeClass = {
    sm: 'font-size-sm',
    md: '',
    lg: 'font-size-lg',
  }[settings.fontSize] || '';

  return (
    <div
      className={cn(
        'h-screen flex flex-col overflow-hidden bg-[#0a0a0a] text-white',
        themeClass,
        fontClass,
        fontSizeClass
      )}
    >
      <Header />
      <TabNav activeTab={activeTab} onTabChange={onTabChange} />
      <main className="flex-1 overflow-auto bg-[#0a0a0a] p-6">
        {children}
      </main>
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
};
