import { useState } from 'react'
import { Pencil, RotateCcw, Check, X } from 'lucide-react'
import { STAGE_META, formatMoneyFull, formatMoneyShort, formatNumber } from '../../utils/format.js'
import { SourceOriginBadge } from '../common/Badge.jsx'

export function MaterialTab({
  estimate,
  selectedStage,
  onEditMaterial,
  onResetMaterial,
  saving,
}) {
  const [editingKey, setEditingKey] = useState(null) // `${stageId}:${item.key}`
  const [draftPrice, setDraftPrice] = useState('')
  const [draftWaste, setDraftWaste] = useState('')
  const [authorLabel, setAuthorLabel] = useState('Nhà thầu')

  const visibleStages =
    selectedStage === 'all' ? estimate.stages : estimate.stages.filter((s) => s.id === selectedStage)

  const startEdit = (stageId, item) => {
    setEditingKey(`${stageId}:${item.key}`)
    setDraftPrice(String(item.effective_unit_price))
    setDraftWaste(String(item.wastage_pct))
  }

  const submitEdit = async (item) => {
    const price = Number(draftPrice)
    const waste = Number(draftWaste)
    if (Number.isNaN(price) || price < 0 || Number.isNaN(waste) || waste < 0 || waste > 100) return
    await onEditMaterial(
      item.key,
      Math.round(price),
      waste,
      authorLabel.trim() || 'Nhà thầu',
    )
    setEditingKey(null)
  }

  return (
    <div className="space-y-3">
      {!estimate.is_baseline && (
        <div className="px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-800">
          Đang chỉnh riêng cho phương án <strong>{estimate.scenario_name}</strong> — không làm thay đổi bản gốc.
        </div>
      )}

      {visibleStages.map((stage) => {
        const meta = STAGE_META[stage.id] || STAGE_META.tho
        return (
          <div key={stage.id} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-semibold text-slate-800">
                <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                {stage.name}
              </span>
              <span className="font-semibold text-slate-700 tabular-nums">
                {formatMoneyShort(stage.materials_cost)}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {stage.items.map((item) => {
                const id = `${stage.id}:${item.key}`
                const isEditing = editingKey === id
                return (
                  <div key={id} className="p-3 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-slate-900">{item.name}</span>
                          <SourceOriginBadge
                            isOverridden={item.is_overridden}
                            updatedBy={item.updated_by_label}
                            estimationSource={estimate.estimation_source}
                          />
                        </div>
                        <div className="text-slate-500 mt-1 tabular-nums">
                          Cần mua: <strong className="text-slate-800">{formatNumber(item.effective_qty)} {item.unit}</strong>
                          <span className="ml-1.5">(hao hụt {item.wastage_pct}%)</span>
                        </div>
                        <div className="text-slate-500 mt-0.5 tabular-nums">
                          Đơn giá: {formatMoneyFull(item.effective_unit_price)}/{item.unit}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="font-bold text-slate-900 tabular-nums">
                          {formatMoneyShort(item.effective_total)}
                        </span>
                        {!isEditing && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(stage.id, item)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                            >
                              <Pencil className="w-2.5 h-2.5" />
                              Sửa
                            </button>
                            {item.is_overridden && (
                              <button
                                type="button"
                                title="Khôi phục giá & hao hụt mặc định"
                                disabled={saving}
                                onClick={() => onResetMaterial(item.key)}
                                className="p-1 rounded border border-amber-200 text-amber-700 hover:bg-amber-50"
                              >
                                <RotateCcw className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {isEditing && (
                      <div className="mt-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] text-slate-600 mb-0.5">Đơn giá (VNĐ)</label>
                            <input
                              type="number"
                              min="0"
                              value={draftPrice}
                              onChange={(e) => setDraftPrice(e.target.value)}
                              className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-600 mb-0.5">Hao hụt (%)</label>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.5"
                              value={draftWaste}
                              onChange={(e) => setDraftWaste(e.target.value)}
                              className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-xs tabular-nums"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-500">
                            Tự tính: {formatMoneyFull(item.auto_unit_price)} · {item.auto_wastage_pct ?? item.wastage_pct}%
                          </span>
                          <div className="flex items-center gap-1.5">
                            {estimate.is_baseline && (
                              <input
                                type="text"
                                value={authorLabel}
                                onChange={(e) => setAuthorLabel(e.target.value)}
                                className="w-20 px-2 py-1 rounded border border-slate-300 bg-white text-[11px]"
                                placeholder="Tên"
                              />
                            )}
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => submitEdit(item)}
                              className="p-1.5 rounded bg-blue-600 text-white hover:bg-blue-700"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingKey(null)}
                              className="p-1.5 rounded bg-slate-200 text-slate-700 hover:bg-slate-300"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
