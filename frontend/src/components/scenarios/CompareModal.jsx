import { X, Trash2, GitCompareArrows } from 'lucide-react'
import { formatMoneyShort, formatWeeks, formatDeltaMoney, formatDeltaWeeks } from '../../utils/format.js'
import { DeltaChip } from '../common/Badge.jsx'

export function CompareModal({
  scenarios,
  activeEstimate,
  onSelectScenario,
  onDeleteScenario,
  onClose,
}) {
  return (
    <div className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4 no-print">
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <GitCompareArrows className="w-4 h-4 text-blue-600" />
            <span>So sánh các phương án</span>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto thin-scroll space-y-5">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 text-left font-medium">Phương án</th>
                  <th className="py-2 px-3 text-right font-medium">Tổng chi phí</th>
                  <th className="py-2 px-3 text-right font-medium">Chênh lệch</th>
                  <th className="py-2 px-3 text-right font-medium">Thời gian</th>
                  <th className="py-2 pl-3 text-right font-medium">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scenarios.map((sc) => {
                  const isCurrent = sc.id === activeEstimate?.scenario_id
                  return (
                    <tr key={sc.id} className={isCurrent ? 'bg-blue-50/50' : ''}>
                      <td className="py-3 pr-3 font-semibold text-slate-900">
                        {sc.name}
                        {sc.is_baseline && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                            Gốc
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold tabular-nums">
                        {formatMoneyShort(sc.kpis.total_cost)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {sc.is_baseline ? (
                          <span className="text-slate-400">—</span>
                        ) : sc.kpis.total_cost_delta === 0 ? (
                          <span className="text-slate-500">Không đổi</span>
                        ) : (
                          <DeltaChip
                            value={sc.kpis.total_cost_delta}
                            text={formatDeltaMoney(sc.kpis.total_cost_delta)}
                          />
                        )}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        <div>{formatWeeks(sc.kpis.total_weeks)}</div>
                        {sc.kpis.total_weeks_delta !== 0 && (
                          <div className="mt-0.5">
                            <DeltaChip
                              value={sc.kpis.total_weeks_delta}
                              text={formatDeltaWeeks(sc.kpis.total_weeks_delta)}
                            />
                          </div>
                        )}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectScenario(sc.id)
                            onClose()
                          }}
                          className="text-blue-600 hover:underline font-medium mr-2"
                        >
                          {isCurrent ? 'Đang xem' : 'Mở xem'}
                        </button>
                        {!sc.is_baseline && (
                          <button
                            type="button"
                            onClick={() => onDeleteScenario(sc.id)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 align-middle"
                            title="Xoá phương án"
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {!activeEstimate?.is_baseline && activeEstimate?.material_highlights?.length > 0 && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-900 mb-2">
                Vì sao “{activeEstimate.scenario_name}” khác Bản gốc?
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {activeEstimate.material_highlights.map((h) => (
                  <li key={h.key} className="flex items-center justify-between gap-2">
                    <span>• {h.summary}</span>
                    <DeltaChip value={h.cost_delta} text={formatDeltaMoney(h.cost_delta)} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
