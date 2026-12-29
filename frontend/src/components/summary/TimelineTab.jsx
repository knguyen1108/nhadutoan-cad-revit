import { useState } from 'react'
import { Pencil, RotateCcw, Check, X, Users } from 'lucide-react'
import { STAGE_META, formatWeeks, formatDeltaWeeks } from '../../utils/format.js'
import { DeltaChip } from '../common/Badge.jsx'

export function TimelineTab({
  estimate,
  selectedStage,
  onSelectStage,
  onEditStageSchedule,
  onResetStageSchedule,
  saving,
}) {
  const [editingId, setEditingId] = useState(null)
  const [draftWeeks, setDraftWeeks] = useState('')
  const [draftWorkers, setDraftWorkers] = useState('')

  const totalWeeks = Math.max(
    estimate.kpis.total_weeks || 1,
    ...estimate.stages.map((s) => s.start_week + s.effective_duration_weeks - 1),
  )

  const startEdit = (stage) => {
    setEditingId(stage.id)
    setDraftWeeks(String(stage.effective_duration_weeks))
    setDraftWorkers(String(stage.effective_workers))
  }

  const submitEdit = async (stageId) => {
    const w = Number(draftWeeks)
    const n = Number(draftWorkers)
    if (Number.isNaN(w) || w <= 0 || Number.isNaN(n) || n < 1) return
    await onEditStageSchedule(stageId, w, Math.round(n))
    setEditingId(null)
  }

  return (
    <div className="space-y-3">
      <div className="px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-600">
        Điều chỉnh số tuần hoặc số thợ chỉ thay đổi tốc độ thi công — <strong>tổng tiền nhân công khoán giữ nguyên</strong>.
      </div>

      {/* Axis header */}
      <div className="flex justify-between text-[11px] font-medium text-slate-500 px-1 border-b border-slate-200 pb-1.5">
        <span>Tuần 1</span>
        <span>Tuần {Math.round(totalWeeks / 2)}</span>
        <span>Tuần {totalWeeks}</span>
      </div>

      <div className="space-y-2.5">
        {estimate.stages.map((stage) => {
          const meta = STAGE_META[stage.id] || STAGE_META.tho
          const isSelected = selectedStage === stage.id
          const leftPct = ((stage.start_week - 1) / totalWeeks) * 100
          const widthPct = (stage.effective_duration_weeks / totalWeeks) * 100
          const endWeek = stage.start_week + stage.effective_duration_weeks - 1
          const isScheduleOverridden =
            stage.effective_duration_weeks !== stage.auto_duration_weeks ||
            stage.effective_workers !== stage.auto_workers

          return (
            <div
              key={stage.id}
              className={`rounded-xl border p-3 bg-white transition-all ${
                isSelected ? `${meta.border} ring-1 ${meta.ring}` : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onSelectStage(isSelected ? 'all' : stage.id)}
                  className="flex items-center gap-2 font-semibold text-slate-900 hover:underline"
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                  {stage.name}
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <DeltaChip value={stage.weeks_delta} text={formatDeltaWeeks(stage.weeks_delta)} />
                  <span className="text-slate-600 tabular-nums font-medium">
                    {formatWeeks(stage.effective_duration_weeks)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(stage)}
                    className="p-1 rounded hover:bg-slate-100 text-slate-500"
                    title="Chỉnh số tuần & số thợ"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  {isScheduleOverridden && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => onResetStageSchedule(stage.id)}
                      className="p-1 rounded hover:bg-amber-50 text-amber-700"
                      title="Khôi phục tiến độ tự tính"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Gantt bar */}
              <div className="relative h-6 mt-2 rounded-md bg-slate-100 overflow-hidden">
                <div
                  style={{ left: `${leftPct}%`, width: `${Math.max(4, widthPct)}%`, backgroundColor: meta.color }}
                  className="absolute top-1 bottom-1 rounded text-[10px] font-semibold text-white flex items-center justify-center px-1.5 truncate"
                >
                  T{Number.isInteger(stage.start_week) ? stage.start_week : stage.start_week.toFixed(1)}–T
                  {Number.isInteger(endWeek) ? endWeek : endWeek.toFixed(1)}
                </div>
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  {stage.effective_workers} thợ/ngày
                </span>
                {isScheduleOverridden && (
                  <span className="text-amber-700">
                    Mặc định: {formatWeeks(stage.auto_duration_weeks)} · {stage.auto_workers} thợ
                  </span>
                )}
              </div>

              {editingId === stage.id && (
                <div className="mt-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-2 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-0.5">Số tuần</label>
                    <input
                      type="number"
                      min="0.5"
                      max="104"
                      step="0.5"
                      value={draftWeeks}
                      onChange={(e) => setDraftWeeks(e.target.value)}
                      className="w-20 px-2 py-1 rounded border border-slate-300 bg-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-0.5">Số thợ</label>
                    <input
                      type="number"
                      min="1"
                      max="200"
                      step="1"
                      value={draftWorkers}
                      onChange={(e) => setDraftWorkers(e.target.value)}
                      className="w-20 px-2 py-1 rounded border border-slate-300 bg-white tabular-nums"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => submitEdit(stage.id)}
                      className="p-1.5 rounded bg-blue-600 text-white hover:bg-blue-700"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="p-1.5 rounded bg-slate-200 text-slate-700 hover:bg-slate-300"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
