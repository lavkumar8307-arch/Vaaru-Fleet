import { BarChart3, CheckCircle2, ShieldAlert, X, Zap } from 'lucide-react';
import type { ComparisonReport } from '../../engine/ratedRangePlanner';

interface ComparisonModalProps {
  report: ComparisonReport;
  onClose: () => void;
}

export function ComparisonModal({ report, onClose }: ComparisonModalProps) {
  const { vaaru, ratedRange, rows } = report;

  return (
    <div className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[88vh] rounded-xl border border-slate-800 bg-slate-900 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Battery-Aware vs Rated-Range Planner
              </h2>
              <p className="text-xs text-slate-400">
                6-job Hyderabad benchmark under cold & loaded conditions (Synthetic data)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Side-by-side KPI cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-emerald-400 flex items-center gap-1.5">
                  <Zap className="h-4 w-4" /> {vaaru.plannerName}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                  15% Reserve + Pod Routing
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded bg-slate-950/60 p-2">
                  <div className="text-lg font-bold text-emerald-400">
                    {vaaru.jobsCompleted}/{vaaru.totalJobs}
                  </div>
                  <div className="text-[11px] text-slate-400">Jobs Completed</div>
                </div>
                <div className="rounded bg-slate-950/60 p-2">
                  <div className="text-lg font-bold text-emerald-400">
                    {vaaru.strandedVehicles}
                  </div>
                  <div className="text-[11px] text-slate-400">Stranded EVs</div>
                </div>
                <div className="rounded bg-slate-950/60 p-2">
                  <div className="text-lg font-bold text-slate-100">
                    {vaaru.avgWaitingTimeMin}m
                  </div>
                  <div className="text-[11px] text-slate-400">Avg Wait Time</div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-red-400 flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4" /> {ratedRange.plannerName}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-red-500/15 text-red-300">
                  Ignores Temp / Load / SoH
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded bg-slate-950/60 p-2">
                  <div className="text-lg font-bold text-slate-200">
                    {ratedRange.jobsCompleted}/{ratedRange.totalJobs}
                  </div>
                  <div className="text-[11px] text-slate-400">Jobs Completed</div>
                </div>
                <div className="rounded bg-slate-950/60 p-2">
                  <div className="text-lg font-bold text-red-400">
                    {ratedRange.strandedVehicles}
                  </div>
                  <div className="text-[11px] text-slate-400">Stranded EVs</div>
                </div>
                <div className="rounded bg-slate-950/60 p-2">
                  <div className="text-lg font-bold text-amber-300">
                    {ratedRange.avgWaitingTimeMin}m
                  </div>
                  <div className="text-[11px] text-slate-400">Avg Wait Time</div>
                </div>
              </div>
            </div>
          </div>

          {/* Per-job breakdown */}
          <div className="rounded-lg border border-slate-800 overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3 font-medium">Job</th>
                  <th className="py-2.5 px-3 font-medium">Vaaru Battery-Aware</th>
                  <th className="py-2.5 px-3 font-medium">Rated-Range Baseline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {rows.map((row) => (
                  <tr key={row.jobId} className="bg-slate-900/50">
                    <td className="py-2.5 px-3 font-medium text-slate-200">{row.title}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          row.vaaruOutcome === 'rejected' ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        {row.vaaruDetail}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          row.ratedOutcome === 'stranded'
                            ? 'text-red-400'
                            : row.ratedOutcome === 'rejected'
                              ? 'text-slate-400'
                              : 'text-slate-300'
                        }`}
                      >
                        {row.ratedDetail}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
