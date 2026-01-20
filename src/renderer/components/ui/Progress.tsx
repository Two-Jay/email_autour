import { cn } from '@/lib/utils';

interface ProgressProps {
  value: number; // 0-100
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'success' | 'error';
  className?: string;
}

const sizes = {
  sm: 'h-1',
  md: 'h-2',
  lg: 'h-3',
};

const variants = {
  default: 'bg-blue-500',
  success: 'bg-green-500',
  error: 'bg-red-500',
};

export const Progress = ({
  value,
  showLabel = false,
  size = 'md',
  variant = 'default',
  className,
}: ProgressProps) => {
  const clampedValue = Math.min(100, Math.max(0, value));

  return (
    <div className={cn('w-full', className)}>
      {showLabel && (
        <div className="flex justify-between items-center mb-1">
          <span className="text-sm text-[#888]">진행률</span>
          <span className="text-sm font-medium text-white">
            {Math.round(clampedValue)}%
          </span>
        </div>
      )}
      <div className={cn('w-full bg-[#333] rounded-full overflow-hidden', sizes[size])}>
        <div
          className={cn(
            'h-full rounded-full transition-all duration-300 ease-out',
            variants[variant]
          )}
          style={{ width: `${clampedValue}%` }}
        />
      </div>
    </div>
  );
};
