import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface FadeInProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/** Keep content visible in the initial HTML, including when JavaScript is unavailable. */
export function FadeIn({ children, className, delay = 0 }: FadeInProps) {
  return (
    <div
      style={delay ? ({ '--entry-delay': `${delay}ms` } as CSSProperties) : undefined}
      className={cn('content-entry', className)}
    >
      {children}
    </div>
  );
}
