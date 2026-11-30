import type { ReactNode } from 'react';

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'lg' | 'sm';
  disabled?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
  ariaLabel?: string;
  className?: string;
}

export function Button({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'md',
  disabled,
  fullWidth,
  icon,
  ariaLabel,
  className = '',
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-2xl transition-all duration-200 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none';
  const sizes = {
    sm: 'px-3 py-2 text-sm',
    md: 'px-5 py-3 text-base',
    lg: 'px-6 py-4 text-lg',
  };
  const variants = {
    primary:
      'bg-gradient-to-br from-teal-600 to-teal-500 text-white shadow-md shadow-teal-500/20 hover:shadow-lg hover:shadow-teal-500/30 hover:from-teal-700 hover:to-teal-600',
    secondary:
      'bg-white text-teal-700 border-2 border-teal-200 hover:border-teal-400 hover:bg-teal-50',
    ghost: 'bg-transparent text-slate-600 hover:bg-slate-100',
    danger:
      'bg-white text-red-600 border-2 border-red-200 hover:bg-red-50 hover:border-red-400',
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`${base} ${sizes[size]} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {icon}
      {children}
    </button>
  );
}
