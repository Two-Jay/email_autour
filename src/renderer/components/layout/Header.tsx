import { cn } from '@/lib/utils';
import { Mail, Send, Loader2 } from 'lucide-react';
import { useEmailStore } from '@/stores';

interface HeaderProps {
  className?: string;
}

export const Header = ({ className }: HeaderProps) => {
  const { isSending, sendingInfo, sendProgress } = useEmailStore();

  return (
    <header
      className={cn(
        'h-14 flex items-center justify-between px-5 border-b border-[#333] bg-[#0f0f0f]',
        className
      )}
    >
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
          <Mail className="h-4 w-4 text-white" />
        </div>
        <div>
          <span className="font-bold text-white text-lg tracking-tight">Email Autour</span>
          <span className="ml-2 text-xs text-[#666] font-medium">대량 이메일 발송 시스템</span>
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        {/* 발송 진행 상태 표시 */}
        {isSending && sendingInfo && (
          <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-blue-500/10 border border-blue-500/30">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 text-blue-400 animate-spin" />
              <Send className="h-4 w-4 text-blue-400" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-blue-300 font-medium">
                {sendingInfo.type === 'bulk' ? '대량 발송 중...' : '발송 중...'}
              </span>
              <span className="text-xs text-blue-400/70 truncate max-w-[150px]">
                {sendingInfo.subject}
              </span>
            </div>
            {sendProgress && sendingInfo.type === 'bulk' && (
              <div className="flex items-center gap-2">
                <div className="w-24 h-2 bg-[#1f1f1f] rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${sendProgress.percentage}%` }}
                  />
                </div>
                <span className="text-xs text-blue-400 font-mono min-w-[60px] text-right">
                  {sendProgress.percentage.toFixed(1)}%
                </span>
                <span className="text-xs text-blue-300 font-mono">
                  {sendProgress.sent + sendProgress.failed}/{sendProgress.total}
                </span>
              </div>
            )}
          </div>
        )}
        
        <span className="px-2.5 py-1 rounded-full bg-[#1f1f1f] text-[#888] text-xs font-medium border border-[#333]">
          v1.0.0
        </span>
      </div>
    </header>
  );
};
