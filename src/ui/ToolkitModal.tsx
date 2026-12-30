import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { PRE_VET_TOOLKIT_DOMAINS, SEVERITY_TRIAGE_MATRIX } from '../core/toolkitData.ts';

interface ToolkitModalProps {
  open: boolean;
  onClose: () => void;
}

export function ToolkitModal({ open, onClose }: ToolkitModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="toolkit-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-sim-ink/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-sim-border border-t-4 border-t-sim-primary rounded-lg max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-sim-ink bg-sim-ink text-white">
          <div>
            <p className="text-xs font-semibold text-sim-highlight tracking-wide">
              FY2026–27 Regulatory Baseline · Pre-Vet Job Aid
            </p>
            <h2 id="toolkit-modal-title" className="text-lg font-semibold text-white mt-0.5">
              Pre-Vet QA Reference Toolkit
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pre-Vet QA Reference Toolkit"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-semibold text-white bg-white/10 border border-white/30 rounded-md hover:bg-sim-accent hover:border-sim-accent transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sim-highlight focus-visible:outline-offset-2"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            Close
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-6">
          <section aria-labelledby="toolkit-checklist-heading">
            <h3
              id="toolkit-checklist-heading"
              className="text-sm font-semibold text-sim-primary pb-2 border-b border-sim-border"
            >
              4-Domain Pre-Vet Red-Flag Checklist
            </h3>
            <div className="divide-y divide-sim-border">
              {PRE_VET_TOOLKIT_DOMAINS.map((item) => (
                <div key={item.domain} className="py-4">
                  <h4 className="text-sm font-semibold text-sim-accent">{item.domain}</h4>
                  <p className="text-xs font-medium text-sim-muted mt-0.5 tabular-nums">
                    {item.baselineNote}
                  </p>
                  <ul className="mt-2.5 space-y-2 text-sm text-sim-ink list-disc pl-5">
                    {item.checks.map((check) => (
                      <li key={check.text} className="leading-relaxed">
                        <span>{check.text}</span>{' '}
                        <span className="inline-block align-baseline text-[11px] font-semibold text-sim-primary bg-sim-hover-tint border border-sim-accent/25 rounded px-1.5 py-0.5 ml-1 whitespace-nowrap">
                          Category: {check.category}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="toolkit-matrix-heading">
            <h3
              id="toolkit-matrix-heading"
              className="text-sm font-semibold text-sim-primary pb-2 border-b border-sim-border"
            >
              Red / Amber / Green Severity Triage Matrix
            </h3>
            <div className="mt-3 overflow-x-auto border border-sim-border rounded-md">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-sim-canvas border-b border-sim-border text-xs font-semibold text-sim-ink">
                    <th className="py-2.5 px-3 w-44">Severity Level</th>
                    <th className="py-2.5 px-3 w-64">Pre-Vet Action</th>
                    <th className="py-2.5 px-3">Typical Triggers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sim-border">
                  {SEVERITY_TRIAGE_MATRIX.map((row) => (
                    <tr key={row.level} className="align-top">
                      <td className="py-3 px-3 font-semibold whitespace-nowrap">
                        {row.tone === 'critical' ? (
                          <span className="inline-flex items-center gap-1.5 text-[#B91C1C]">
                            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                            {row.level}
                          </span>
                        ) : row.tone === 'high' ? (
                          <span className="inline-flex items-center gap-1.5 text-[#B45309]">
                            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                            {row.level}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            {row.level}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-sim-ink">{row.action}</td>
                      <td className="py-3 px-3 text-sim-muted leading-relaxed">{row.examples}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
