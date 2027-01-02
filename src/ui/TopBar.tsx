import { ArrowLeft, BookOpen, CheckCircle2, Info, RotateCcw } from 'lucide-react';

interface TopBarProps {
  mode: 'hub' | 'workspace' | 'notice';
  scenarioTitle?: string;
  flaggedCount?: number;
  totalClauses?: number;
  isSubmitted?: boolean;
  lastAttemptPassed?: boolean;
  hideHubNav?: boolean;
  caseBriefOpen?: boolean;
  onToggleCaseBrief?: () => void;
  onNavigateHub: () => void;
  onOpenToolkit: () => void;
  onRequestSubmit?: () => void;
  onRetry?: (preserveFlags?: boolean) => void;
}

export function TopBar({
  mode,
  scenarioTitle,
  flaggedCount = 0,
  totalClauses = 15,
  isSubmitted = false,
  lastAttemptPassed = false,
  hideHubNav = false,
  caseBriefOpen = false,
  onToggleCaseBrief,
  onNavigateHub,
  onOpenToolkit,
  onRequestSubmit,
  onRetry,
}: TopBarProps) {
  const primaryBtnClass =
    'inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white bg-sim-primary hover:bg-sim-accent hover:shadow-[0_4px_12px_var(--sim-shadow-cta)] active:scale-[0.985] rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2';

  const jobAidBtnClass =
    'inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-sim-primary bg-white border border-sim-primary hover:bg-sim-hover-tint hover:border-sim-accent hover:text-sim-accent rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2';

  const primaryActionButton =
    mode === 'workspace' && !isSubmitted && onRequestSubmit ? (
      <button type="button" onClick={onRequestSubmit} className={primaryBtnClass}>
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        Submit Review
      </button>
    ) : mode === 'workspace' && isSubmitted && onRetry ? (
      <button
        type="button"
        onClick={() => onRetry(!lastAttemptPassed)}
        className={primaryBtnClass}
      >
        <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {lastAttemptPassed ? 'Retry Scenario' : 'Revise & Retry'}
      </button>
    ) : null;

  return (
    <header className="bg-white border-b border-sim-border px-3 sm:px-4 lg:px-6 py-2 lg:py-0 lg:h-12 shrink-0">
      <div className="max-w-[1600px] mx-auto lg:h-full flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-3 gap-y-2 lg:gap-4">
        {/* Zone 1: Brand + Clean Truncating Scenario Breadcrumb (never collapses to 0px) */}
        <div className="flex-1 min-w-[120px] flex items-center gap-2.5 overflow-hidden">
          {hideHubNav ? (
            <span
              title="PlanCheck — Australian Paraplanning QA Simulator"
              className="inline-flex items-baseline gap-1.5 text-sm lg:text-base font-semibold tracking-tight text-sim-primary truncate min-w-0"
            >
              <span className="font-bold shrink-0">PlanCheck</span>
              <span
                className={`hidden sm:inline text-xs lg:text-sm font-medium text-sim-muted truncate ${
                  mode === 'workspace' && scenarioTitle ? 'lg:hidden' : ''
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
                  mode === 'workspace' && scenarioTitle ? 'lg:hidden' : ''
                }`}
              >
                Australian Paraplanning QA Simulator
              </span>
            </button>
          )}
          {mode === 'workspace' && scenarioTitle ? (
            <>
              <span className="text-sim-border hidden lg:inline shrink-0" aria-hidden="true">
                /
              </span>
              <h1
                title={scenarioTitle}
                className="sr-only lg:not-sr-only lg:truncate text-xs lg:text-sm font-normal text-sim-muted min-w-0 flex-1"
              >
                {scenarioTitle}
              </h1>
            </>
          ) : null}
        </div>

        {/* Mobile-only Primary CTA pinned on Row 1 right beside Brand so it never clips off-screen */}
        {primaryActionButton ? (
          <div className="flex lg:hidden items-center shrink-0">{primaryActionButton}</div>
        ) : null}

        {/* Zone 2 & 3: Responsive Navigation + Desktop Flagged Badge + Primary Action */}
        <div
          className={`${
            mode === 'hub'
              ? 'w-auto'
              : 'w-full pt-1.5 border-t border-sim-border/70 lg:pt-0 lg:border-t-0'
          } lg:w-auto flex flex-wrap lg:flex-nowrap items-center justify-between lg:justify-end gap-2 xl:gap-3 shrink-0`}
        >
          <div className="flex flex-wrap items-center gap-2 xl:gap-3">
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
          </div>

          {mode === 'workspace' && !isSubmitted ? (
            <span className="hidden lg:inline-flex items-center px-2.5 py-1 text-xs font-semibold text-sim-ink bg-sim-hover-tint border border-sim-accent/25 rounded-md tabular-nums whitespace-nowrap shrink-0">
              Flagged: {flaggedCount} of {totalClauses}
            </span>
          ) : null}

          {primaryActionButton ? (
            <div className="hidden lg:flex items-center shrink-0">{primaryActionButton}</div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
