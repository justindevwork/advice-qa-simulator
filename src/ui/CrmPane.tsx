import { useRef, type KeyboardEvent } from 'react';
import { AlertTriangle, FileSpreadsheet, FileText, Users } from 'lucide-react';
import type { ScenarioCartridge } from '../core/types.ts';
import { formatAudCurrency } from '../core/validation.ts';

export type CrmTabId = 'factFind' | 'modellingFigures' | 'adviserBriefAndFileNotes';

interface CrmPaneProps {
  cartridge: ScenarioCartridge;
  activeTab: CrmTabId;
  visitedTabs: Set<CrmTabId>;
  onSelectTab: (tab: CrmTabId) => void;
  revealAuditFlags: boolean;
}

const CRM_TABS: Array<{ id: CrmTabId; label: string; icon: typeof Users }> = [
  { id: 'factFind', label: 'Fact Find', icon: Users },
  { id: 'modellingFigures', label: 'Modelling Figures', icon: FileSpreadsheet },
  { id: 'adviserBriefAndFileNotes', label: 'Adviser Brief & File Notes', icon: FileText },
];

export function CrmPane({
  cartridge,
  activeTab,
  visitedTabs,
  onSelectTab,
  revealAuditFlags,
}: CrmPaneProps) {
  const { factFind, modellingFigures, adviserBriefAndFileNotes } = cartridge.crmTabs;
  const tabRefs = useRef<Partial<Record<CrmTabId, HTMLButtonElement | null>>>({});
  const hasCentrelinkColumn = factFind.balanceSheet.assets.some(
    (asset) => typeof asset.centrelinkAssessable === 'number'
  );

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % CRM_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + CRM_TABS.length) % CRM_TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = CRM_TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = CRM_TABS[nextIndex];
      onSelectTab(targetTab.id);
      tabRefs.current[targetTab.id]?.focus();
    }
  };

  return (
    <section
      aria-label="Client CRM Verification File"
      className="flex flex-col h-full bg-sim-canvas border-r border-sim-border min-h-0"
    >
      {/* CRM Pane Header + Strong 3-Tab Switcher */}
      <div className="bg-white border-b border-sim-border shrink-0">
        <div className="px-4 pt-3 pb-2 flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-sim-primary">Client File (CRM)</h2>
          <span className="text-xs text-sim-muted tabular-nums whitespace-nowrap">
            Advice Date: {factFind.adviceDate}
          </span>
        </div>

        <div
          role="tablist"
          aria-label="CRM sections"
          className="px-3 pt-1 bg-sim-canvas border-t border-sim-border flex items-end gap-1 overflow-x-auto"
        >
          {CRM_TABS.map((tab, index) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            const unvisited = !visitedTabs.has(tab.id);
            const noteCount =
              tab.id === 'adviserBriefAndFileNotes'
                ? adviserBriefAndFileNotes.verificationFileNotes.length
                : null;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                id={`crm-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`crm-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => onSelectTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-t-md border-b-2 transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-[-2px] ${
                  selected
                    ? 'bg-white border-sim-primary text-sim-ink font-semibold'
                    : 'bg-transparent border-transparent text-sim-muted font-medium hover:bg-sim-hover-tint hover:text-sim-accent'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    selected ? 'text-sim-primary' : 'text-current'
                  }`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {noteCount ? (
                  <span className="text-[11px] text-sim-muted tabular-nums">({noteCount})</span>
                ) : null}
                {unvisited ? (
                  <>
                    <span
                      title="Not yet viewed"
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-sim-accent shrink-0"
                    />
                    <span className="sr-only"> (not yet viewed)</span>
                  </>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable CRM Tab Content */}
      <div
        role="tabpanel"
        id={`crm-panel-${activeTab}`}
        aria-labelledby={`crm-tab-${activeTab}`}
        tabIndex={0}
        className="flex-1 overflow-y-auto p-4 min-h-0 focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-[-2px]"
      >
        <div key={activeTab} className="space-y-5 sim-panel-enter">
        {activeTab === 'factFind' ? (
          <>
            {/* Practice & Household Summary */}
            <div className="bg-white border border-sim-border rounded-md p-4 space-y-3">
              <h3 className="text-xs font-semibold text-sim-primary pb-2 border-b border-sim-border">
                Practice &amp; Household Profile
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div>
                  <dt className="text-sim-muted">Practice</dt>
                  <dd className="text-sim-ink font-semibold">{factFind.practiceName}</dd>
                </div>
                <div>
                  <dt className="text-sim-muted">Adviser</dt>
                  <dd className="text-sim-ink font-semibold">{factFind.adviserName}</dd>
                </div>
                <div>
                  <dt className="text-sim-muted">Relationship &amp; Location</dt>
                  <dd className="text-sim-ink">
                    {factFind.householdProfile.relationshipStatus} ·{' '}
                    {factFind.householdProfile.location}
                  </dd>
                </div>
                <div>
                  <dt className="text-sim-muted">Residency</dt>
                  <dd className="text-sim-ink">{factFind.householdProfile.residencyStatus}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-sim-muted">Dependants</dt>
                  <dd className="text-sim-ink">{factFind.householdProfile.dependants}</dd>
                </div>
              </dl>
            </div>

            {/* Clients */}
            <div className="bg-white border border-sim-border rounded-md divide-y divide-sim-border">
              <div className="px-4 py-2.5 bg-sim-canvas border-b border-sim-border">
                <h3 className="text-xs font-semibold text-sim-primary">
                  Client Profiles &amp; Risk Assessment
                </h3>
              </div>
              {factFind.clients.map((client) => (
                <div key={client.name} className="p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-sm font-semibold text-sim-ink">{client.name}</h4>
                    <span className="text-sim-muted tabular-nums">
                      DOB: {client.dob} · Age {client.age}
                    </span>
                  </div>
                  <p className="text-sim-ink">{client.employmentStatus}</p>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 pt-1">
                    <div>
                      <dt className="text-sim-muted">Gross Annual Income</dt>
                      <dd className="text-sim-ink tabular-nums font-semibold">
                        {formatAudCurrency(client.grossAnnualIncome)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sim-muted">Employer SG</dt>
                      <dd className="text-sim-ink tabular-nums font-semibold">
                        {formatAudCurrency(client.employerSG)}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-sim-muted">Assessed Risk Profile</dt>
                      <dd className="text-sim-ink font-semibold">{client.riskProfile}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-sim-muted">Health &amp; Underwriting Notes</dt>
                      <dd className="text-sim-ink">{client.healthNotes}</dd>
                    </div>
                    {client.additionalDetails?.map((item) => (
                      <div key={item.label}>
                        <dt className="text-sim-muted">{item.label}</dt>
                        <dd className="text-sim-ink tabular-nums font-medium">{item.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>

            {/* Goals */}
            <div className="bg-white border border-sim-border rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-sim-canvas border-b border-sim-border">
                <h3 className="text-xs font-semibold text-sim-primary">Confirmed Client Goals</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-sim-border text-sim-muted">
                      <th className="py-2 px-3 font-semibold">Goal</th>
                      <th className="py-2 px-3 font-semibold">Target</th>
                      <th className="py-2 px-3 font-semibold whitespace-nowrap">Timeframe</th>
                      <th className="py-2 px-3 font-semibold">Priority</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sim-border">
                    {factFind.goals.map((g) => (
                      <tr key={g.goal} className="align-top">
                        <td className="py-2.5 px-3 text-sim-ink font-medium">{g.goal}</td>
                        <td className="py-2.5 px-3 text-sim-ink tabular-nums">{g.target}</td>
                        <td className="py-2.5 px-3 text-sim-muted whitespace-nowrap">
                          {g.timeframe}
                        </td>
                        <td className="py-2.5 px-3 text-sim-ink font-semibold">{g.priority}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Scope of Advice */}
            <div className="bg-white border border-sim-border rounded-md p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <h3 className="font-semibold text-sim-primary pb-1.5 border-b border-sim-border">
                  In Scope
                </h3>
                <ul className="mt-2 space-y-1.5 text-sim-ink list-disc pl-4">
                  {factFind.scopeOfAdvice.inScope.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-sim-primary pb-1.5 border-b border-sim-border">
                  Explicitly Out of Scope
                </h3>
                <ul className="mt-2 space-y-1.5 text-sim-muted list-disc pl-4">
                  {factFind.scopeOfAdvice.outOfScope.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Balance Sheet */}
            <div className="bg-white border border-sim-border rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-sim-canvas border-b border-sim-border">
                <h3 className="text-xs font-semibold text-sim-primary">
                  Balance Sheet (Assets &amp; Liabilities)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-sim-border text-sim-muted">
                      <th className="py-2 px-3 font-semibold">Asset / Liability</th>
                      <th className="py-2 px-3 font-semibold">Owner</th>
                      <th className="py-2 px-3 font-semibold text-right">Value</th>
                      {hasCentrelinkColumn ? (
                        <th className="py-2 px-3 font-semibold text-right whitespace-nowrap">
                          Assessable
                        </th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sim-border">
                    {factFind.balanceSheet.assets.map((asset) => (
                      <tr key={`${asset.name}-${asset.owner}`} className="align-top">
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-sim-ink">{asset.name}</div>
                          <div className="text-sim-muted mt-0.5">
                            {asset.category}
                            {asset.notes ? ` · ${asset.notes}` : ''}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-sim-ink whitespace-nowrap">
                          {asset.owner}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-sim-ink font-semibold whitespace-nowrap">
                          {formatAudCurrency(asset.value)}
                        </td>
                        {hasCentrelinkColumn ? (
                          <td className="py-2.5 px-3 text-right tabular-nums text-sim-muted whitespace-nowrap">
                            {typeof asset.centrelinkAssessable === 'number'
                              ? formatAudCurrency(asset.centrelinkAssessable)
                              : '—'}
                          </td>
                        ) : null}
                      </tr>
                    ))}

                    {factFind.balanceSheet.liabilities.length > 0 ? (
                      factFind.balanceSheet.liabilities.map((liab) => (
                        <tr key={liab.name} className="align-top bg-sim-canvas/60">
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-[#B91C1C]">{liab.name}</div>
                            <div className="text-sim-muted mt-0.5">
                              {liab.category}
                              {liab.notes ? ` · ${liab.notes}` : ''}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-sim-ink whitespace-nowrap">
                            {liab.owner}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums text-[#B91C1C] font-semibold whitespace-nowrap">
                            -{formatAudCurrency(liab.value)}
                          </td>
                          {hasCentrelinkColumn ? (
                            <td className="py-2.5 px-3 text-right tabular-nums text-sim-muted">
                              —
                            </td>
                          ) : null}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={hasCentrelinkColumn ? 4 : 3}
                          className="py-2 px-3 text-sim-muted italic"
                        >
                          Liabilities: Nil ($0)
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="bg-sim-canvas border-t border-sim-border px-4 py-3 grid grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-sim-muted block">Total Assets</span>
                  <span className="tabular-nums font-semibold text-sim-ink">
                    {formatAudCurrency(factFind.balanceSheet.totals.totalAssets)}
                  </span>
                </div>
                <div>
                  <span className="text-sim-muted block">Total Liabilities</span>
                  <span className="tabular-nums font-semibold text-sim-ink">
                    {formatAudCurrency(factFind.balanceSheet.totals.totalLiabilities)}
                  </span>
                </div>
                <div>
                  <span className="text-sim-muted block">Net Worth</span>
                  <span className="tabular-nums font-semibold text-sim-primary">
                    {formatAudCurrency(factFind.balanceSheet.totals.netWorth)}
                  </span>
                </div>
                {factFind.balanceSheet.totals.additionalTotals.map((extra) => (
                  <div
                    key={extra.label}
                    className="col-span-3 flex justify-between pt-1.5 border-t border-sim-border"
                  >
                    <span className="text-sim-muted">{extra.label}</span>
                    <span className="tabular-nums font-semibold text-sim-ink">
                      {extra.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Cashflow Summary */}
            <div className="bg-white border border-sim-border rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-sim-canvas border-b border-sim-border">
                <h3 className="text-xs font-semibold text-sim-primary">Cashflow Summary</h3>
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <tbody className="divide-y divide-sim-border">
                  {factFind.cashflowSummary.map((item) => (
                    <tr key={item.label} className="align-top">
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-sim-ink">{item.label}</div>
                        {item.notes ? (
                          <div className="text-sim-muted mt-0.5">{item.notes}</div>
                        ) : null}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-sim-ink whitespace-nowrap">
                        {item.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Existing Insurance */}
            <div className="bg-white border border-sim-border rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-sim-canvas border-b border-sim-border">
                <h3 className="text-xs font-semibold text-sim-primary">
                  Existing Personal Insurance
                </h3>
              </div>
              <div className="divide-y divide-sim-border text-xs">
                {factFind.existingInsurance.map((pol) => (
                  <div key={`${pol.owner}-${pol.policy}`} className="p-3.5 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-sim-ink">
                        {pol.owner} — {pol.policy}
                      </span>
                      <span className="tabular-nums text-sim-ink font-medium">
                        Premium: {formatAudCurrency(pol.annualPremium)} p.a.
                      </span>
                    </div>
                    <div className="tabular-nums text-sim-ink">
                      Life: {formatAudCurrency(pol.lifeCover)} · TPD:{' '}
                      {formatAudCurrency(pol.tpdCover)}
                    </div>
                    {pol.notes ? (
                      <p className="text-sim-muted leading-relaxed">{pol.notes}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : null}

        {activeTab === 'modellingFigures' ? (
          <>
            {/* Valuation Basis & Regulatory Parameters */}
            <div className="bg-white border border-sim-border rounded-md p-4 space-y-3 text-xs">
              <div>
                <h3 className="font-semibold text-sim-primary">Valuation Basis</h3>
                <p className="text-sim-ink mt-1 leading-relaxed">
                  {modellingFigures.valuationBasis}
                </p>
              </div>
              <div className="pt-2 border-t border-sim-border">
                <h3 className="font-semibold text-sim-primary mb-2">Regulatory Parameters</h3>
                <dl className="divide-y divide-sim-border/70">
                  {modellingFigures.regulatoryParameters.map((param) => (
                    <div
                      key={param.parameter}
                      className="py-1.5 flex flex-col sm:flex-row sm:justify-between gap-1"
                    >
                      <dt className="text-sim-muted">{param.parameter}</dt>
                      <dd className="tabular-nums text-sim-ink font-semibold sm:text-right">
                        {param.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            {/* Modelling Data Sections — CRITICAL: highlightFlag strictly hidden pre-submission */}
            {modellingFigures.sections.map((section) => (
              <div
                key={section.id}
                className="bg-white border border-sim-border rounded-md overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-sim-canvas border-b border-sim-border">
                  <h3 className="text-xs font-semibold text-sim-primary">{section.title}</h3>
                </div>

                {/* Anti-Spoiler Guard: ONLY render highlightFlag after full review is unlocked */}
                {revealAuditFlags && section.highlightFlag ? (
                  <div
                    role="note"
                    data-testid={`highlight-flag-${section.id}`}
                    className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 flex items-start gap-2 text-xs text-amber-900"
                  >
                    <AlertTriangle
                      className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-semibold">Post-Review Audit Flag: </span>
                      <span>{section.highlightFlag}</span>
                    </div>
                  </div>
                ) : null}

                <table className="w-full text-left border-collapse text-xs">
                  <tbody className="divide-y divide-sim-border">
                    {section.rows.map((row) => (
                      <tr key={row.metric} className="align-top">
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-sim-ink">{row.metric}</div>
                          {row.notes ? (
                            <div className="text-sim-muted mt-0.5 leading-relaxed">{row.notes}</div>
                          ) : null}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-sim-ink whitespace-nowrap">
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}

            {/* Reconciled Fee Schedule */}
            <div className="bg-white border border-sim-border rounded-md p-4 space-y-2.5 text-xs">
              <h3 className="font-semibold text-sim-primary pb-1.5 border-b border-sim-border">
                Reconciled Advice Fee Schedule
              </h3>
              <dl className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-sim-muted">Initial Fee (incl. GST)</dt>
                  <dd className="tabular-nums font-semibold text-sim-ink text-sm mt-0.5">
                    {formatAudCurrency(modellingFigures.feeScheduleReconciled.initialFeeInclGST)}
                  </dd>
                </div>
                <div>
                  <dt className="text-sim-muted">Ongoing Annual Fee (incl. GST)</dt>
                  <dd className="tabular-nums font-semibold text-sim-ink text-sm mt-0.5">
                    {formatAudCurrency(
                      modellingFigures.feeScheduleReconciled.ongoingAnnualFeeInclGST
                    )}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-sim-muted">Funding Source</dt>
                  <dd className="text-sim-ink mt-0.5">
                    {modellingFigures.feeScheduleReconciled.fundingSource}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-sim-muted">Breakdown &amp; Consent Notes</dt>
                  <dd className="text-sim-muted mt-0.5 leading-relaxed">
                    {modellingFigures.feeScheduleReconciled.breakdownNotes}
                  </dd>
                </div>
              </dl>
            </div>
          </>
        ) : null}

        {activeTab === 'adviserBriefAndFileNotes' ? (
          <>
            {/* Adviser Brief */}
            <div className="bg-white border border-sim-border rounded-md p-4 space-y-2 text-xs">
              <h3 className="font-semibold text-sim-primary pb-1.5 border-b border-sim-border">
                Adviser Brief Summary
              </h3>
              <p className="text-sim-ink leading-relaxed">
                {adviserBriefAndFileNotes.adviserBriefSummary}
              </p>
            </div>

            {/* ATO Contribution History */}
            <div className="bg-white border border-sim-border rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-sim-canvas border-b border-sim-border">
                <h3 className="text-xs font-semibold text-sim-primary">
                  ATO Contribution &amp; TSB History
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-sim-border text-sim-muted">
                      <th className="py-2 px-3 font-semibold">Client / FY</th>
                      <th className="py-2 px-3 font-semibold text-right">Concessional</th>
                      <th className="py-2 px-3 font-semibold text-right">Non-Concessional</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sim-border">
                    {adviserBriefAndFileNotes.atoContributionHistory.map((row) => (
                      <tr key={`${row.client}-${row.financialYear}`} className="align-top">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-sim-ink">{row.client}</div>
                          <div className="text-sim-muted tabular-nums">{row.financialYear}</div>
                          <p className="text-sim-muted mt-1 leading-relaxed">{row.note}</p>
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-medium text-sim-ink whitespace-nowrap">
                          {typeof row.concessional === 'number'
                            ? formatAudCurrency(row.concessional)
                            : row.concessional}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-medium text-sim-ink whitespace-nowrap">
                          {typeof row.nonConcessional === 'number'
                            ? formatAudCurrency(row.nonConcessional)
                            : row.nonConcessional}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Verification File Notes Timeline */}
            <div className="bg-white border border-sim-border rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-sim-canvas border-b border-sim-border">
                <h3 className="text-xs font-semibold text-sim-primary">Verification File Notes</h3>
              </div>
              <div className="divide-y divide-sim-border text-xs">
                {adviserBriefAndFileNotes.verificationFileNotes.map((note) => (
                  <article key={`${note.date}-${note.source}`} className="p-4 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="font-semibold text-sim-ink">{note.source}</h4>
                      <span className="tabular-nums text-sim-muted font-medium">{note.date}</span>
                    </div>
                    <p className="text-sim-ink leading-relaxed">{note.detail}</p>
                  </article>
                ))}
              </div>
            </div>
          </>
        ) : null}
        </div>
      </div>
    </section>
  );
}
