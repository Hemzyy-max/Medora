import type { ReactNode } from 'react';

interface TopBarProps {
  left?: ReactNode;
  title?: string;
  right?: ReactNode;
}

export function TopBar({ left, title, right }: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-3">
          {left}
          {title && (
            <h1 className="truncate text-lg font-semibold text-slate-900">{title}</h1>
          )}
        </div>
        {right && <div className="flex items-center gap-2">{right}</div>}
      </div>
    </header>
  );
}
