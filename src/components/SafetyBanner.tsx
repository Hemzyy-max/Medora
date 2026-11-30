import { AlertTriangle, X } from 'lucide-react';
import { useState } from 'react';

interface SafetyBannerProps {
  title: string;
  body: string;
}

export function SafetyBanner({ title, body }: SafetyBannerProps) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
      <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-600" />
      <div className="flex-1 text-sm leading-relaxed">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-amber-800/90">{body}</p>
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Dismiss"
        className="shrink-0 rounded-full p-1 text-amber-600 hover:bg-amber-100"
      >
        <X size={18} />
      </button>
    </div>
  );
}
