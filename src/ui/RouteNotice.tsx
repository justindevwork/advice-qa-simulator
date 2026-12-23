import { AlertTriangle, Archive, ArrowLeft, Clock } from 'lucide-react';
import type { ManifestScenarioEntry } from '../core/types.ts';

interface RouteNoticeProps {
  kind: 'archived' | 'coming_soon' | 'invalid' | 'error';
  entry?: ManifestScenarioEntry;
  requestedId?: string;
  errorMessage?: string;
  hideReturnHub?: boolean;
  onReturnHub: () => void;
  onRetryLoad?: () => void;
}

export function RouteNotice({
  kind,
  entry,
  requestedId,
  errorMessage,
  hideReturnHub = false,
  onReturnHub,
  onRetryLoad,
}: RouteNoticeProps) {
  return (
    <main className="flex-1 flex items-center justify-center px-6 py-12 bg-[#F9F8FC]">
      <div className="bg-white border border-[#E4E2EC] rounded-lg max-w-xl w-full p-8">
        <div className="flex items-start gap-3">
          {kind === 'archived' ? (
            <Archive className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
          ) : kind === 'coming_soon' ? (
            <Clock className="w-5 h-5 text-[#5B586E] shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" aria-hidden="true" />
          )}

          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold text-[#43307A]">
              {kind === 'archived'
                ? 'Scenario Retired (Superseded Regulatory Baseline)'
                : kind === 'coming_soon'
                  ? 'Scenario Scheduled for Upcoming Release'
                  : kind === 'invalid'
                    ? 'Scenario Not Found'
                    : 'Unable to Load Scenario Cartridge'}
            </h1>

            {kind === 'archived' && entry ? (
              <div className="mt-3 space-y-2 text-sm text-[#1E1B2E] leading-relaxed">
                <p className="font-semibold text-[#1E1B2E]">{entry.title}</p>
                <p>
                  This training cartridge (
                  <span className="font-semibold tabular-nums">{entry.id}</span>) has been retired
                  because its legislative parameters have been superseded.
                </p>
                <p className="text-xs text-[#5B586E] tabular-nums">
                  Baseline: {entry.regulatoryBaseline} · Review Date: {entry.reviewDueDate}
                </p>
              </div>
            ) : null}

            {kind === 'coming_soon' && entry ? (
              <div className="mt-3 space-y-2 text-sm text-[#1E1B2E] leading-relaxed">
                <p className="font-semibold text-[#1E1B2E]">{entry.title}</p>
                <p>
                  This advanced scenario (
                  <span className="font-semibold tabular-nums">{entry.id}</span>) is planned for a
                  future release and is not yet available for pre-vet grading.
                </p>
                <p className="text-xs text-[#5B586E]">
                  Planned Baseline: {entry.regulatoryBaseline}
                </p>
              </div>
            ) : null}

            {kind === 'invalid' ? (
              <p className="mt-3 text-sm text-[#1E1B2E] leading-relaxed">
                The requested scenario identifier{' '}
                <span className="text-[#43307A] font-semibold tabular-nums">
                  {requestedId ?? '(empty)'}
                </span>{' '}
                does not match any scenario in the manifest. Verify the link parameters or choose an
                active scenario from the Hub.
              </p>
            ) : null}

            {kind === 'error' ? (
              <p className="mt-3 text-sm text-[#1E1B2E] leading-relaxed">
                {errorMessage || 'An unexpected error occurred while loading the scenario data.'}
              </p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {!hideReturnHub ? (
                <button
                  type="button"
                  onClick={onReturnHub}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#43307A] hover:bg-[#6D4CC2] hover:-translate-y-px hover:shadow-[0_4px_12px_rgba(67,48,122,0.22)] active:translate-y-0 rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  Return to Scenario Hub
                </button>
              ) : null}
              {kind === 'error' && onRetryLoad ? (
                <button
                  type="button"
                  onClick={onRetryLoad}
                  className="px-4 py-2 text-sm font-medium text-[#43307A] bg-white border border-[#43307A] hover:bg-[#F5F3FF] hover:border-[#6D4CC2] rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2"
                >
                  Retry Load
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
