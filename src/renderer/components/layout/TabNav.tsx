import {
  LayoutDashboard,
  Mail,
  FileText,
  Users,
  History,
  Inbox,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { TABS, type TabId } from '@/lib/constants';

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  Mail,
  FileText,
  Users,
  History,
  Inbox,
  Settings,
};

interface TabNavProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  className?: string;
}

export const TabNav = ({ activeTab, onTabChange, className }: TabNavProps) => {
  return (
    <nav
      className={cn(
        'flex items-center gap-1 px-4 py-2 bg-background border-b border-border overflow-x-auto',
        className
      )}
    >
      {TABS.map((tab) => {
        const Icon = iconMap[tab.icon];
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              isActive
                ? 'bg-foreground text-background'
                : 'text-foreground-muted hover:text-foreground hover:bg-background-secondary'
            )}
          >
            {Icon && <Icon className="h-4 w-4" />}
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
};
