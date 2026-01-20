import { Minus, Square, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';

interface HeaderProps {
  className?: string;
}

export const Header = ({ className }: HeaderProps) => {
  const handleMinimize = () => api.window.minimize();
  const handleMaximize = () => api.window.maximize();
  const handleClose = () => api.window.close();

  return (
    <header
      className={cn(
        'h-12 flex items-center justify-between px-4 border-b border-border bg-background-secondary drag-region',
        className
      )}
    >
      {/* 로고 */}
      <div className="flex items-center gap-2 no-drag">
        <div className="w-6 h-6 rounded bg-foreground flex items-center justify-center">
          <span className="text-background text-xs font-bold">E</span>
        </div>
        <span className="font-semibold text-foreground">Email Autour</span>
      </div>

      {/* 윈도우 컨트롤 (Windows/Linux) */}
      {process.platform !== 'darwin' && (
        <div className="flex items-center no-drag">
          <button
            onClick={handleMinimize}
            className="p-2 hover:bg-background-tertiary rounded transition-colors"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            onClick={handleMaximize}
            className="p-2 hover:bg-background-tertiary rounded transition-colors"
          >
            <Square className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-error hover:text-white rounded transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </header>
  );
};
