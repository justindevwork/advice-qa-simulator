import { ShieldAlert } from 'lucide-react';

interface DisclaimerBannerProps {
  text: string;
}

export function DisclaimerBanner({ text }: DisclaimerBannerProps) {
  return (
    <div
      role="note"
      aria-label="Synthetic training disclaimer"
      className="bg-[#00263E] text-white border-b border-[#00263E] px-4 py-1 text-[11px] leading-tight shrink-0"
    >
      <div className="max-w-[1600px] mx-auto flex items-center gap-2">
        <ShieldAlert className="w-3.5 h-3.5 text-[#00FFD5] shrink-0" aria-hidden="true" />
        <p className="text-slate-100 truncate" title={text}>
          {text}
        </p>
      </div>
    </div>
  );
}
