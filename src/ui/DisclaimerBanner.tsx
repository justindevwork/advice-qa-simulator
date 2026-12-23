import { ShieldAlert } from 'lucide-react';

interface DisclaimerBannerProps {
  text: string;
}

export function DisclaimerBanner({ text }: DisclaimerBannerProps) {
  return (
    <div
      role="note"
      aria-label="Synthetic training disclaimer"
      className="bg-[#18181B] text-white border-b border-[#18181B] px-4 py-1 text-[11px] leading-tight shrink-0"
    >
      <div className="max-w-[1600px] mx-auto flex items-center gap-2">
        <ShieldAlert className="w-3.5 h-3.5 text-[#D4D4D8] shrink-0" aria-hidden="true" />
        <p className="text-slate-100 truncate" title={text}>
          {text}
        </p>
      </div>
    </div>
  );
}
