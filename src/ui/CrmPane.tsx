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
  const hasCentrelinkColumn = factFind.balanceSheet.assets.some(
    (asset) => typeof asset.centrelinkAssessable === 'number'
  );

  return (
    <section
      aria-label="Client CRM Verification File"
      className="flex flex-col h-full bg-[#F7F9FC] border-r border-[#E2E8F0] min-h-0"
    >
      {/* CRM Pane Header + Strong 3-Tab Switcher */}
      <div className="bg-white border-b border-[#E2E8F0] shrink-0">
        <div className="px-4 pt-3 pb-2 flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#0020A5]">Client File (CRM)</h2>
          <span className="text-xs text-[#5C5959] tabular-nums whitespace-nowrap">
            Advice Date: {factFind.adviceDate}
          </span>
        </div>

        <div
          role="tablist"
          aria-label="CRM sections"
          className="px-3 pt-1 bg-[#F7F9FC] border-t border-[#E2E8F0] flex items-end gap-1 overflow-x-auto"
        >
          {CRM_TABS.map((tab) => {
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
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onSelectTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-t-md border-b-2 transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#157AC0] focus-visible:outline-offset-[-2px] ${
                  selected
                    ? 'bg-white border-[#0020A5] text-[#00263E] font-semibold'
                    : 'bg-transparent border-transparent text-[#5C5959] font-medium hover:bg-[#EEF5FB] hover:text-[#157AC0]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    selected ? 'text-[#0020A5]' : 'text-current'
                  }`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {noteCount ? (
                  <span className="text-[11px] text-[#5C5959] tabular-nums">({noteCount})</span>
                ) : null}
                {unvisited ? (
                  <span
                    title="Not yet viewed"
                    aria-label="Not yet viewed"
                    className="w-1.5 h-1.5 rounded-full bg-[#157AC0] shrink-0"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable CRM Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 min-h-0">
        {activeTab === 'factFind' ? (
          <>
            {/* Practice & Household Summary */}
            <div className="bg-white border border-[#E2E8F0] rounded-md p-4 space-y-3">
              <h3 className="text-xs font-semibold text-[#0020A5] pb-2 border-b border-[#E2E8F0]">
                Practice &amp; Household Profile
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div>
                  <dt className="text-[#5C5959]">Practice</dt>
                  <dd className="text-[#00263E] font-semibold">{factFind.practiceName}</dd>
                </div>
                <div>
                  <dt className="text-[#5C5959]">Adviser</dt>
                  <dd className="text-[#00263E] font-semibold">{factFind.adviserName}</dd>
                </div>
                <div>
                  <dt className="text-[#5C5959]">Relationship &amp; Location</dt>
                  <dd className="text-[#00263E]">
                    {factFind.householdProfile.relationshipStatus} ·{' '}
                    {factFind.householdProfile.location}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5C5959]">Residency</dt>
                  <dd className="text-[#00263E]">{factFind.householdProfile.residencyStatus}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[#5C5959]">Dependants</dt>
                  <dd className="text-[#00263E]">{factFind.householdProfile.dependants}</dd>
                </div>
              </dl>
            </div>

            {/* Clients */}
            <div className="bg-white border border-[#E2E8F0] rounded-md divide-y divide-[#E2E8F0]">
              <div className="px-4 py-2.5 bg-[#F7F9FC] border-b border-[#E2E8F0]">
                <h3 className="text-xs font-semibold text-[#0020A5]">
                  Client Profiles &amp; Risk Assessment
                </h3>
              </div>
              {factFind.clients.map((client) => (
                <div key={client.name} className="p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-sm font-semibold text-[#00263E]">{client.name}</h4>
                    <span className="text-[#5C5959] tabular-nums">
                      DOB: {client.dob} · Age {client.age}
                    </span>
                  </div>
                  <p className="text-[#00263E]">{client.employmentStatus}</p>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 pt-1">
                    <div>
                      <dt className="text-[#5C5959]">Gross Annual Income</dt>
                      <dd className="text-[#00263E] tabular-nums font-semibold">
                        {formatAudCurrency(client.grossAnnualIncome)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#5C5959]">Employer SG</dt>
                      <dd className="text-[#00263E] tabular-nums font-semibold">
                        {formatAudCurrency(client.employerSG)}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#5C5959]">Assessed Risk Profile</dt>
                      <dd className="text-[#00263E] font-semibold">{client.riskProfile}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#5C5959]">Health &amp; Underwriting Notes</dt>
                      <dd className="text-[#00263E]">{client.healthNotes}</dd>
                    </div>
                    {client.additionalDetails?.map((item) => (
                      <div key={item.label}>
                        <dt className="text-[#5C5959]">{item.label}</dt>
                        <dd className="text-[#00263E] tabular-nums font-medium">{item.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>

            {/* Goals */}
            <div className="bg-white border border-[#E2E8F0] rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-[#F7F9FC] border-b border-[#E2E8F0]">
                <h3 className="text-xs font-semibold text-[#0020A5]">Confirmed Client Goals</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[#5C5959]">
                      <th className="py-2 px-3 font-semibold">Goal</th>
                      <th className="py-2 px-3 font-semibold">Target</th>
                      <th className="py-2 px-3 font-semibold whitespace-nowrap">Timeframe</th>
                      <th className="py-2 px-3 font-semibold">Priority</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {factFind.goals.map((g) => (
                      <tr key={g.goal} className="align-top">
                        <td className="py-2.5 px-3 text-[#00263E] font-medium">{g.goal}</td>
                        <td className="py-2.5 px-3 text-[#00263E] tabular-nums">{g.target}</td>
                        <td className="py-2.5 px-3 text-[#5C5959] whitespace-nowrap">
                          {g.timeframe}
                        </td>
                        <td className="py-2.5 px-3 text-[#00263E] font-semibold">{g.priority}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Scope of Advice */}
            <div className="bg-white border border-[#E2E8F0] rounded-md p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <h3 className="font-semibold text-[#0020A5] pb-1.5 border-b border-[#E2E8F0]">
                  In Scope
                </h3>
                <ul className="mt-2 space-y-1.5 text-[#00263E] list-disc pl-4">
                  {factFind.scopeOfAdvice.inScope.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-[#0020A5] pb-1.5 border-b border-[#E2E8F0]">
                  Explicitly Out of Scope
                </h3>
                <ul className="mt-2 space-y-1.5 text-[#5C5959] list-disc pl-4">
                  {factFind.scopeOfAdvice.outOfScope.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Balance Sheet */}
            <div className="bg-white border border-[#E2E8F0] rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-[#F7F9FC] border-b border-[#E2E8F0]">
                <h3 className="text-xs font-semibold text-[#0020A5]">
                  Balance Sheet (Assets &amp; Liabilities)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[#5C5959]">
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
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {factFind.balanceSheet.assets.map((asset) => (
                      <tr key={`${asset.name}-${asset.owner}`} className="align-top">
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-[#00263E]">{asset.name}</div>
                          <div className="text-[#5C5959] mt-0.5">
                            {asset.category}
                            {asset.notes ? ` · ${asset.notes}` : ''}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-[#00263E] whitespace-nowrap">
                          {asset.owner}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-[#00263E] font-semibold whitespace-nowrap">
                          {formatAudCurrency(asset.value)}
                        </td>
                        {hasCentrelinkColumn ? (
                          <td className="py-2.5 px-3 text-right tabular-nums text-[#5C5959] whitespace-nowrap">
                            {typeof asset.centrelinkAssessable === 'number'
                              ? formatAudCurrency(asset.centrelinkAssessable)
                              : '—'}
                          </td>
                        ) : null}
                      </tr>
                    ))}

                    {factFind.balanceSheet.liabilities.length > 0 ? (
                      factFind.balanceSheet.liabilities.map((liab) => (
                        <tr key={liab.name} className="align-top bg-[#F7F9FC]/60">
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-[#B91C1C]">{liab.name}</div>
                            <div className="text-[#5C5959] mt-0.5">
                              {liab.category}
                              {liab.notes ? ` · ${liab.notes}` : ''}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-[#00263E] whitespace-nowrap">
                            {liab.owner}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums text-[#B91C1C] font-semibold whitespace-nowrap">
                            -{formatAudCurrency(liab.value)}
                          </td>
                          {hasCentrelinkColumn ? (
                            <td className="py-2.5 px-3 text-right tabular-nums text-[#5C5959]">
                              —
                            </td>
                          ) : null}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={hasCentrelinkColumn ? 4 : 3}
                          className="py-2 px-3 text-[#5C5959] italic"
                        >
                          Liabilities: Nil ($0)
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="bg-[#F7F9FC] border-t border-[#E2E8F0] px-4 py-3 grid grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-[#5C5959] block">Total Assets</span>
                  <span className="tabular-nums font-semibold text-[#00263E]">
                    {formatAudCurrency(factFind.balanceSheet.totals.totalAssets)}
                  </span>
                </div>
                <div>
                  <span className="text-[#5C5959] block">Total Liabilities</span>
                  <span className="tabular-nums font-semibold text-[#00263E]">
                    {formatAudCurrency(factFind.balanceSheet.totals.totalLiabilities)}
                  </span>
                </div>
                <div>
                  <span className="text-[#5C5959] block">Net Worth</span>
                  <span className="tabular-nums font-semibold text-[#0020A5]">
                    {formatAudCurrency(factFind.balanceSheet.totals.netWorth)}
                  </span>
                </div>
                {factFind.balanceSheet.totals.additionalTotals.map((extra) => (
                  <div
                    key={extra.label}
                    className="col-span-3 flex justify-between pt-1.5 border-t border-[#E2E8F0]"
                  >
                    <span className="text-[#5C5959]">{extra.label}</span>
                    <span className="tabular-nums font-semibold text-[#00263E]">
                      {extra.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Cashflow Summary */}
            <div className="bg-white border border-[#E2E8F0] rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-[#F7F9FC] border-b border-[#E2E8F0]">
                <h3 className="text-xs font-semibold text-[#0020A5]">Cashflow Summary</h3>
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <tbody className="divide-y divide-[#E2E8F0]">
                  {factFind.cashflowSummary.map((item) => (
                    <tr key={item.label} className="align-top">
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-[#00263E]">{item.label}</div>
                        {item.notes ? (
                          <div className="text-[#5C5959] mt-0.5">{item.notes}</div>
                        ) : null}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-[#00263E] whitespace-nowrap">
                        {item.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Existing Insurance */}
            <div className="bg-white border border-[#E2E8F0] rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-[#F7F9FC] border-b border-[#E2E8F0]">
                <h3 className="text-xs font-semibold text-[#0020A5]">
                  Existing Personal Insurance
                </h3>
              </div>
              <div className="divide-y divide-[#E2E8F0] text-xs">
                {factFind.existingInsurance.map((pol) => (
                  <div key={`${pol.owner}-${pol.policy}`} className="p-3.5 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-[#00263E]">
                        {pol.owner} — {pol.policy}
                      </span>
                      <span className="tabular-nums text-[#00263E] font-medium">
                        Premium: {formatAudCurrency(pol.annualPremium)} p.a.
                      </span>
                    </div>
                    <div className="tabular-nums text-[#00263E]">
                      Life: {formatAudCurrency(pol.lifeCover)} · TPD:{' '}
                      {formatAudCurrency(pol.tpdCover)}
                    </div>
                    {pol.notes ? (
                      <p className="text-[#5C5959] leading-relaxed">{pol.notes}</p>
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
            <div className="bg-white border border-[#E2E8F0] rounded-md p-4 space-y-3 text-xs">
              <div>
                <h3 className="font-semibold text-[#0020A5]">Valuation Basis</h3>
                <p className="text-[#00263E] mt-1 leading-relaxed">
                  {modellingFigures.valuationBasis}
                </p>
              </div>
              <div className="pt-2 border-t border-[#E2E8F0]">
                <h3 className="font-semibold text-[#0020A5] mb-2">Regulatory Parameters</h3>
                <dl className="divide-y divide-[#E2E8F0]/70">
                  {modellingFigures.regulatoryParameters.map((param) => (
                    <div
                      key={param.parameter}
                      className="py-1.5 flex flex-col sm:flex-row sm:justify-between gap-1"
                    >
                      <dt className="text-[#5C5959]">{param.parameter}</dt>
                      <dd className="tabular-nums text-[#00263E] font-semibold sm:text-right">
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
                className="bg-white border border-[#E2E8F0] rounded-md overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-[#F7F9FC] border-b border-[#E2E8F0]">
                  <h3 className="text-xs font-semibold text-[#0020A5]">{section.title}</h3>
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
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {section.rows.map((row) => (
                      <tr key={row.metric} className="align-top">
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-[#00263E]">{row.metric}</div>
                          {row.notes ? (
                            <div className="text-[#5C5959] mt-0.5 leading-relaxed">{row.notes}</div>
                          ) : null}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-[#00263E] whitespace-nowrap">
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}

            {/* Reconciled Fee Schedule */}
            <div className="bg-white border border-[#E2E8F0] rounded-md p-4 space-y-2.5 text-xs">
              <h3 className="font-semibold text-[#0020A5] pb-1.5 border-b border-[#E2E8F0]">
                Reconciled Advice Fee Schedule
              </h3>
              <dl className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-[#5C5959]">Initial Fee (incl. GST)</dt>
                  <dd className="tabular-nums font-semibold text-[#00263E] text-sm mt-0.5">
                    {formatAudCurrency(modellingFigures.feeScheduleReconciled.initialFeeInclGST)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5C5959]">Ongoing Annual Fee (incl. GST)</dt>
                  <dd className="tabular-nums font-semibold text-[#00263E] text-sm mt-0.5">
                    {formatAudCurrency(
                      modellingFigures.feeScheduleReconciled.ongoingAnnualFeeInclGST
                    )}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#5C5959]">Funding Source</dt>
                  <dd className="text-[#00263E] mt-0.5">
                    {modellingFigures.feeScheduleReconciled.fundingSource}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#5C5959]">Breakdown &amp; Consent Notes</dt>
                  <dd className="text-[#5C5959] mt-0.5 leading-relaxed">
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
            <div className="bg-white border border-[#E2E8F0] rounded-md p-4 space-y-2 text-xs">
              <h3 className="font-semibold text-[#0020A5] pb-1.5 border-b border-[#E2E8F0]">
                Adviser Brief Summary
              </h3>
              <p className="text-[#00263E] leading-relaxed">
                {adviserBriefAndFileNotes.adviserBriefSummary}
              </p>
            </div>

            {/* ATO Contribution History */}
            <div className="bg-white border border-[#E2E8F0] rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-[#F7F9FC] border-b border-[#E2E8F0]">
                <h3 className="text-xs font-semibold text-[#0020A5]">
                  ATO Contribution &amp; TSB History
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[#5C5959]">
                      <th className="py-2 px-3 font-semibold">Client / FY</th>
                      <th className="py-2 px-3 font-semibold text-right">Concessional</th>
                      <th className="py-2 px-3 font-semibold text-right">Non-Concessional</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {adviserBriefAndFileNotes.atoContributionHistory.map((row) => (
                      <tr key={`${row.client}-${row.financialYear}`} className="align-top">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-[#00263E]">{row.client}</div>
                          <div className="text-[#5C5959] tabular-nums">{row.financialYear}</div>
                          <p className="text-[#5C5959] mt-1 leading-relaxed">{row.note}</p>
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-medium text-[#00263E] whitespace-nowrap">
                          {typeof row.concessional === 'number'
                            ? formatAudCurrency(row.concessional)
                            : row.concessional}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-medium text-[#00263E] whitespace-nowrap">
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
            <div className="bg-white border border-[#E2E8F0] rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-[#F7F9FC] border-b border-[#E2E8F0]">
                <h3 className="text-xs font-semibold text-[#0020A5]">Verification File Notes</h3>
              </div>
              <div className="divide-y divide-[#E2E8F0] text-xs">
                {adviserBriefAndFileNotes.verificationFileNotes.map((note) => (
                  <article key={`${note.date}-${note.source}`} className="p-4 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="font-semibold text-[#00263E]">{note.source}</h4>
                      <span className="tabular-nums text-[#5C5959] font-medium">{note.date}</span>
                    </div>
                    <p className="text-[#00263E] leading-relaxed">{note.detail}</p>
                  </article>
                ))}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
