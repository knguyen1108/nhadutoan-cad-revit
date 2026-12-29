import { useState } from 'react'
import { ChevronDown, ChevronRight, RotateCcw, Pencil, Check, X } from 'lucide-react'
import { STAGE_META, formatMoneyShort, formatMoneyFull, formatDeltaMoney, formatWeeks } from '../../utils/format.js'
import { DeltaChip, SourceOriginBadge } from '../common/Badge.jsx'

export function CostTab({
  estimate,
  selectedStage,
  onSelectStage,
  onEditLabor,
  onResetLabor,
  saving,
}) {
  const [expanded, setExpanded] = useState({})
  const [editingStage, setEditingStage] = useState(null)
  const [draftLabor, setDraftLabor] = useState('')
  const [authorLabel, setAuthorLabel] = useState('Nhà thầu')

  const toggleExpand = (sid) => {
    setExpanded((prev) => ({ ...prev, [sid]: !prev[sid] }))
  }

  const startEdit = (stage) => {
    setEditingStage(stage.id)
    setDraftLabor(String(stage.effective_labor_cost))
  }

  const submitEdit = async (stageId) => {
    const val = Number(draftLabor)
    if (Number.isNaN(val) || val < 0) return
    await onEditLabor(stageId, Math.round(val), authorLabel.trim() || 'Nhà thầu')
    setEditingStage(null)
  }

  return (
    <div className="space-y-2.5">
      {estimate.stages.map((stage) => {
        const meta = STAGE_META[stage.id] || STAGE_META.tho
        const isSelected = selectedStage === stage.id
        const isOpen = !!expanded[stage.id] || isSelected
        const isLaborOverridden = stage.effective_labor_cost !== stage.auto_labor_cost

        return (
          <div
            key={stage.id}
            className={`rounded-xl border transition-all bg-white overflow-hidden ${
              isSelected ? `${meta.border} ring-1 ${meta.ring} shadow-sm` : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                onSelectStage(isSelected ? 'all' : stage.id)
                if (!isSelected) setExpanded((p) => ({ ...p, [stage.id]: true }))
              }}
              className="w-full text-left p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dot}`} />
                  <span className="font-semibold text-sm text-slate-900 truncate">{stage.name}</span>
                  {stage.cost_delta !== 0 && (
                    <DeltaChip value={stage.cost_delta} text={formatDeltaMoney(stage.cost_delta)} />
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-bold text-sm text-slate-900 tabular-nums">
                    {formatMoneyShort(stage.effective_cost)}
                  </span>
                  <span
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleExpand(stage.id)
                    }}
                    className="p-0.5 rounded hover:bg-slate-100 text-slate-400"
                  >
                    {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </span>
                </div>
              </div>

              <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(3, stage.cost_pct))}%`, backgroundColor: meta.color }}
                />
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="truncate">{stage.description}</span>
                <span className="shrink-0 tabular-nums font-medium">
                  {stage.cost_pct}% · {formatWeeks(stage.effective_duration_weeks)}
                </span>
              </div>
            </button>

            {isOpen && (
              <div className="px-3 pb-3 pt-2 border-t border-slate-100 bg-slate-50/70 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Vật liệu ({stage.items.length} loại)</span>
                  <span className="font-medium text-slate-900 tabular-nums">
                    {formatMoneyFull(stage.materials_cost)}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-slate-600">Nhân công &amp; máy</span>
                      <SourceOriginBadge
                        isOverridden={isLaborOverridden}
                        estimationSource={estimate.estimation_source}
                      />
                    </div>
                    {editingStage !== stage.id && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-medium text-slate-900 tabular-nums">
                          {formatMoneyFull(stage.effective_labor_cost)}
                        </span>
                        <button
                          type="button"
                          title="Chỉnh tay tiền nhân công & máy"
                          onClick={() => startEdit(stage)}
                          className="p-1 rounded hover:bg-slate-200 text-slate-500 hover:text-slate-800"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        {isLaborOverridden && (
                          <button
                            type="button"
                            title="Khôi phục mức tự tính"
                            disabled={saving}
                            onClick={() => onResetLabor(stage.id)}
                            className="p-1 rounded hover:bg-amber-100 text-amber-700"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {editingStage === stage.id && (
                    <div className="flex flex-wrap items-center gap-2 p-2 rounded-lg bg-white border border-slate-200">
                      <input
                        type="number"
                        min="0"
                        step="1000000"
                        value={draftLabor}
                        onChange={(e) => setDraftLabor(e.target.value)}
                        className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded border border-slate-300 text-xs tabular-nums"
                        placeholder="VNĐ"
                      />
                      {estimate.is_baseline && (
                        <input
                          type="text"
                          value={authorLabel}
                          onChange={(e) => setAuthorLabel(e.target.value)}
                          className="w-24 px-2 py-1.5 rounded border border-slate-300 text-xs"
                          placeholder="Người sửa"
                        />
                      )}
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
                        onClick={() => setEditingStage(null)}
                        className="p-1.5 rounded bg-slate-100 text-slate-600 hover:bg-slate-200"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <div className="w-full text-[11px] text-slate-500">
                        Mức tự tính ban đầu: {formatMoneyFull(stage.auto_labor_cost)}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )
      })}

      {/* Quick notes */}
      {(estimate.notes || []).length > 0 && (
        <div className="rounded-xl bg-slate-100/80 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
          {estimate.notes.map((note, idx) => (
            <p key={idx}>• {note}</p>
          ))}
        </div>
      )}
    </div>
  )
}
