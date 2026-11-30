import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`bg-white rounded-3xl border border-slate-100 shadow-sm shadow-slate-200/50 ${className}`}
    >
      {children}
    </div>
  );
}
