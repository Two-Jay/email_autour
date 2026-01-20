import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface TableProps {
  children: ReactNode;
  className?: string;
}

export const Table = ({ children, className }: TableProps) => (
  <div className={cn('w-full overflow-auto', className)}>
    <table className="w-full border-collapse">{children}</table>
  </div>
);

interface TableHeaderProps {
  children: ReactNode;
  className?: string;
}

Table.Header = ({ children, className }: TableHeaderProps) => (
  <thead className={cn('bg-background-tertiary', className)}>{children}</thead>
);

interface TableBodyProps {
  children: ReactNode;
  className?: string;
}

Table.Body = ({ children, className }: TableBodyProps) => (
  <tbody className={className}>{children}</tbody>
);

interface TableRowProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  selected?: boolean;
}

Table.Row = ({ children, className, onClick, selected }: TableRowProps) => (
  <tr
    className={cn(
      'border-b border-border transition-colors',
      onClick && 'cursor-pointer hover:bg-background-secondary',
      selected && 'bg-background-secondary',
      className
    )}
    onClick={onClick}
  >
    {children}
  </tr>
);

interface TableHeadProps {
  children: ReactNode;
  className?: string;
  align?: 'left' | 'center' | 'right';
}

Table.Head = ({ children, className, align = 'left' }: TableHeadProps) => (
  <th
    className={cn(
      'px-4 py-3 text-sm font-medium text-foreground-muted',
      align === 'center' && 'text-center',
      align === 'right' && 'text-right',
      className
    )}
  >
    {children}
  </th>
);

interface TableCellProps {
  children: ReactNode;
  className?: string;
  align?: 'left' | 'center' | 'right';
}

Table.Cell = ({ children, className, align = 'left' }: TableCellProps) => (
  <td
    className={cn(
      'px-4 py-3 text-sm',
      align === 'center' && 'text-center',
      align === 'right' && 'text-right',
      className
    )}
  >
    {children}
  </td>
);

// 빈 상태 표시
interface TableEmptyProps {
  message?: string;
  colSpan: number;
}

Table.Empty = ({ message = '데이터가 없습니다.', colSpan }: TableEmptyProps) => (
  <tr>
    <td colSpan={colSpan} className="py-12 text-center text-foreground-muted">
      {message}
    </td>
  </tr>
);
