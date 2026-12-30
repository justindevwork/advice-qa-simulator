import { ArrowLeft, BookOpen, CheckCircle2, Info } from 'lucide-react';

interface TopBarProps {
  mode: 'hub' | 'workspace' | 'notice';
  scenarioTitle?: string;
  flaggedCount?: number;
  totalClauses?: number;
  isSubmitted?: boolean;
  hideHubNav?: boolean;
  caseBriefOpen?: boolean;
  onToggleCaseBrief?: () => void;
  onNavigateHub: () => void;
  onOpenToolkit: () => void;
  onRequestSubmit?: () => void;
  onRetry?: () => void;
}

export function TopBar({
  mode,
  scenarioTitle,
  flaggedCount = 0,
  totalClauses = 15,
  isSubmitted = false,
  hideHubNav = false,
  caseBriefOpen = false,
  onToggleCaseBrief,
  onNavigateHub,
  onOpenToolkit,
  onRequestSubmit,
  onRetry,
}: TopBarProps) {
  const primaryBtnClass =
    'inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-semibold text-white bg-sim-primary hover:bg-sim-accent hover:-translate-y-px hover:shadow-[0_4px_12px_var(--sim-shadow-cta)] active:translate-y-0 rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2';

  const jobAidBtnClass =
    'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sim-primary bg-white border border-sim-primary hover:bg-sim-hover-tint hover:border-sim-accent hover:text-sim-accent rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2';

  return (
    <header className="bg-white border-b border-sim-border px-4 lg:px-6 h-12 shrink-0">
      <div className="max-w-[1600px] mx-auto h-full flex items-center justify-between gap-4">
        {/* Zone 1: Brand + Clean Truncating Scenario Breadcrumb */}
        <div className="flex-1 min-w-0 flex items-center gap-2.5 overflow-hidden">
          {hideHubNav ? (
            <span
              title="PlanCheck — Australian Paraplanning QA Simulator"
              className="inline-flex items-baseline gap-1.5 text-sm lg:text-base font-semibold tracking-tight text-sim-primary truncate min-w-0"
            >
              <span className="font-bold shrink-0">PlanCheck</span>
              <span
                className={`hidden sm:inline text-xs lg:text-sm font-medium text-sim-muted truncate ${
                  mode === 'workspace' && scenarioTitle ? 'xl:hidden' : ''
                }`}
              >
                Australian Paraplanning QA Simulator
              </span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onNavigateHub}
              title="PlanCheck — Australian Paraplanning QA Simulator"
              className="inline-flex items-baseline gap-1.5 text-sm lg:text-base font-semibold tracking-tight text-sim-primary hover:text-sim-accent transition-colors duration-150 cursor-pointer truncate min-w-0 focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2 rounded"
            >
              <span className="font-bold shrink-0">PlanCheck</span>
              <span
                className={`hidden sm:inline text-xs lg:text-sm font-medium text-sim-muted truncate ${
                  mode === 'workspace' && scenarioTitle ? 'xl:hidden' : ''
                }`}
              >
                Australian Paraplanning QA Simulator
              </span>
            </button>
          )}
          {mode === 'workspace' && scenarioTitle ? (
            <>
              <span className="text-sim-border hidden xl:inline shrink-0" aria-hidden="true">
                /
              </span>
              <span
                title={scenarioTitle}
                className="text-xs lg:text-sm text-sim-muted truncate min-w-0 flex-1 hidden xl:inline"
              >
                {scenarioTitle}
              </span>
            </>
          ) : null}
        </div>

        {/* Zone 2 & 3: Non-Wrapping Contextual Navigation + Single Flagged Badge + Actions */}
        <div className="flex items-center gap-2 xl:gap-3 shrink-0">
          {mode !== 'hub' && !hideHubNav ? (
            <button
              type="button"
              onClick={onNavigateHub}
              className="inline-flex items-center gap-1.5 text-xs lg:text-sm font-medium text-sim-ink hover:text-sim-accent hover:underline underline-offset-4 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2 rounded"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Scenario Hub
            </button>
          ) : null}

          {mode === 'workspace' && onToggleCaseBrief ? (
            <button
              type="button"
              aria-expanded={caseBriefOpen}
              onClick={onToggleCaseBrief}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2 ${
                caseBriefOpen
                  ? 'bg-sim-hover-tint border-sim-accent text-sim-primary'
                  : 'bg-white border-sim-border text-sim-ink hover:bg-sim-hover-tint hover:border-sim-accent hover:text-sim-accent'
              }`}
            >
              <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Case Brief
            </button>
          ) : null}

          <button type="button" onClick={onOpenToolkit} className={jobAidBtnClass}>
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            QA Job Aid
          </button>

          {mode === 'workspace' && !isSubmitted && onRequestSubmit ? (
            <>
              <span className="inline-flex items-center px-2.5 py-1 text-xs font-semibold text-sim-ink bg-sim-hover-tint border border-sim-accent/25 rounded-md tabular-nums whitespace-nowrap shrink-0">
                Flagged: {flaggedCount} of {totalClauses}
              </span>
              <button type="button" onClick={onRequestSubmit} className={primaryBtnClass}>
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                Submit Review
              </button>
            </>
          ) : mode === 'workspace' && isSubmitted && onRetry ? (
            <button type="button" onClick={onRetry} className={primaryBtnClass}>
              Retry Scenario
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
