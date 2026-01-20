import { useEffect } from 'react';
import {
  Mail,
  Send,
  CheckCircle,
  XCircle,
  Clock,
  Users,
  FileText,
  TrendingUp,
} from 'lucide-react';
import { useEmailStore, useSettingsStore } from '@/stores';
import { cn, formatDate } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  description?: string;
  trend?: { value: number; isPositive: boolean };
}

const StatCard = ({ title, value, icon, description, trend }: StatCardProps) => (
  <div className="p-6 rounded-xl border border-border bg-background-secondary">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-foreground-muted">{title}</p>
        <p className="text-3xl font-bold mt-2">{value}</p>
        {description && (
          <p className="text-sm text-foreground-muted mt-1">{description}</p>
        )}
        {trend && (
          <div
            className={cn(
              'flex items-center gap-1 mt-2 text-sm',
              trend.isPositive ? 'text-success' : 'text-error'
            )}
          >
            <TrendingUp className={cn('h-4 w-4', !trend.isPositive && 'rotate-180')} />
            {trend.value}%
          </div>
        )}
      </div>
      <div className="p-3 rounded-lg bg-background-tertiary">{icon}</div>
    </div>
  </div>
);

export const Dashboard = () => {
  const { history, templates, recipients, loadHistory, loadTemplates, loadRecipients, isMonitoring } = useEmailStore();
  const { settings } = useSettingsStore();

  useEffect(() => {
    loadHistory({ limit: 10 });
    loadTemplates();
    loadRecipients();
  }, [loadHistory, loadTemplates, loadRecipients]);

  // 통계 계산
  const totalSent = history.filter((h) => h.status === 'success').length;
  const totalFailed = history.filter((h) => h.status === 'failed').length;
  const recentHistory = history.slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 헤더 */}
      <div>
        <h1 className="text-2xl font-bold">대시보드</h1>
        <p className="text-foreground-muted mt-1">이메일 발송 현황을 한눈에 확인하세요</p>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="총 발송"
          value={totalSent + totalFailed}
          icon={<Send className="h-6 w-6" />}
          description="전체 발송 건수"
        />
        <StatCard
          title="성공"
          value={totalSent}
          icon={<CheckCircle className="h-6 w-6 text-success" />}
          description="발송 성공"
        />
        <StatCard
          title="실패"
          value={totalFailed}
          icon={<XCircle className="h-6 w-6 text-error" />}
          description="발송 실패"
        />
        <StatCard
          title="수신자"
          value={recipients.length}
          icon={<Users className="h-6 w-6" />}
          description="등록된 수신자"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 최근 발송 기록 */}
        <div className="p-6 rounded-xl border border-border bg-background-secondary">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">최근 발송 기록</h2>
            <Clock className="h-5 w-5 text-foreground-muted" />
          </div>
          {recentHistory.length > 0 ? (
            <div className="space-y-3">
              {recentHistory.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-background-tertiary"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'w-2 h-2 rounded-full',
                        item.status === 'success' ? 'bg-success' : 'bg-error'
                      )}
                    />
                    <div>
                      <p className="font-medium truncate max-w-[200px]">{item.subject}</p>
                      <p className="text-sm text-foreground-muted">
                        {item.recipients.length}명에게 발송
                      </p>
                    </div>
                  </div>
                  <span className="text-sm text-foreground-muted">
                    {formatDate(item.sentAt, 'short')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-foreground-muted text-center py-8">
              발송 기록이 없습니다.
            </p>
          )}
        </div>

        {/* 빠른 액세스 */}
        <div className="p-6 rounded-xl border border-border bg-background-secondary">
          <h2 className="text-lg font-semibold mb-4">빠른 액세스</h2>
          <div className="grid grid-cols-2 gap-3">
            <QuickAccessCard
              title="템플릿"
              count={templates.length}
              icon={<FileText className="h-5 w-5" />}
              description="저장된 템플릿"
            />
            <QuickAccessCard
              title="계정"
              count={settings.accounts.length}
              icon={<Mail className="h-5 w-5" />}
              description="등록된 계정"
            />
            <QuickAccessCard
              title="모니터링"
              count={isMonitoring ? '활성' : '비활성'}
              icon={<Mail className="h-5 w-5" />}
              description={isMonitoring ? '모니터링 중' : '모니터링 중지됨'}
              highlight={isMonitoring}
            />
            <QuickAccessCard
              title="발송 성공률"
              count={totalSent + totalFailed > 0 ? `${Math.round((totalSent / (totalSent + totalFailed)) * 100)}%` : '-'}
              icon={<TrendingUp className="h-5 w-5" />}
              description="전체 성공률"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

interface QuickAccessCardProps {
  title: string;
  count: string | number;
  icon: React.ReactNode;
  description: string;
  highlight?: boolean;
}

const QuickAccessCard = ({ title, count, icon, description, highlight }: QuickAccessCardProps) => (
  <div
    className={cn(
      'p-4 rounded-lg border transition-colors',
      highlight
        ? 'border-success bg-success/10'
        : 'border-border bg-background-tertiary hover:bg-background'
    )}
  >
    <div className="flex items-center gap-2 mb-2">
      {icon}
      <span className="text-sm text-foreground-muted">{title}</span>
    </div>
    <p className="text-2xl font-bold">{count}</p>
    <p className="text-xs text-foreground-muted mt-1">{description}</p>
  </div>
);
