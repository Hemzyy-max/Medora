import { Stethoscope } from 'lucide-react';

interface LogoProps {
  size?: number;
  showWordmark?: boolean;
}

export function Logo({ size = 40, showWordmark = true }: LogoProps) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="brand-gradient flex items-center justify-center rounded-2xl text-white shadow-md shadow-teal-500/30"
        style={{ width: size, height: size }}
      >
        <Stethoscope size={size * 0.55} />
      </div>
      {showWordmark && (
        <div className="leading-none">
          <p className="text-xl font-bold tracking-tight text-slate-900">MEDORA</p>
          <p className="text-[11px] font-medium tracking-wide text-teal-600 uppercase">
            Voice care assistant
          </p>
        </div>
      )}
    </div>
  );
}
