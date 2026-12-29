import { useState } from 'react'
import { FlaskConical, X } from 'lucide-react'
import { TIERS, FOUNDATIONS, ROOFS, WALL_MATERIALS } from '../../utils/format.js'

export function WhatIfDrawer({
  baselineSpecs,
  editingScenario,
  saving,
  onSave,
  onClose,
}) {
  const existing = editingScenario?.assumptions || {}
  const [name, setName] = useState(
    editingScenario ? editingScenario.name : 'Phương án thử nghiệm',
  )
  const [tier, setTier] = useState(existing.tier || baselineSpecs?.tier || 'standard')
  const [foundationType, setFoundationType] = useState(
    existing.foundation_type || baselineSpecs?.foundation_type || 'bang',
  )
  const [roofType, setRoofType] = useState(
    existing.roof_type || baselineSpecs?.roof_type || 'betong',
  )
  const [wallMaterial, setWallMaterial] = useState(
    existing.wall_material || baselineSpecs?.wall_material || 'gach_dac',
  )
  const [floorsDelta, setFloorsDelta] = useState(existing.floors_delta ?? 0)
  const [areaPct, setAreaPct] = useState(Math.round((existing.area_multiplier ?? 1) * 100))
  const [crewSize, setCrewSize] = useState(existing.crew_size ? String(existing.crew_size) : '')

  const handleSubmit = (e) => {
    e.preventDefault()
    const assumptions = {
      ...existing,
      tier,
      foundation_type: foundationType,
      roof_type: roofType,
      wall_material: wallMaterial,
      floors_delta: Number(floorsDelta),
      area_multiplier: Number(areaPct) / 100,
      crew_size: crewSize ? Number(crewSize) : null,
    }
    onSave({ name: name.trim() || 'Phương án mới', assumptions }, editingScenario?.id || null)
  }

  return (
    <div className="fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-[1px] flex justify-end no-print">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-violet-50/60">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <FlaskConical className="w-4 h-4 text-violet-600" />
            <span>{editingScenario ? 'Sửa phương án What-if' : 'Giả định thay đổi (What-if)'}</span>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-200/70 text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto thin-scroll p-5 space-y-4 text-xs">
          <p className="text-slate-600 leading-relaxed">
            Thử đổi vật liệu, gói hoàn thiện hoặc quy mô để xem ngay chênh lệch tiền &amp; tiến độ so với <strong>Bản gốc</strong> (bản gốc luôn giữ nguyên).
          </p>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Tên phương án</label>
            <input
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Lên gói Khá + mái ngói"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1.5">Gói hoàn thiện</label>
            <div className="grid grid-cols-3 gap-2">
              {TIERS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTier(t.value)}
                  className={`p-2 rounded-lg border text-center transition-colors ${
                    tier === t.value
                      ? 'bg-violet-600 text-white border-violet-600 font-semibold'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Loại móng</label>
              <select
                value={foundationType}
                onChange={(e) => setFoundationType(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
              >
                {FOUNDATIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Loại mái</label>
              <select
                value={roofType}
                onChange={(e) => setRoofType(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
              >
                {ROOFS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Vật liệu xây tường</label>
            <div className="grid grid-cols-2 gap-2">
              {WALL_MATERIALS.map((w) => (
                <button
                  key={w.value}
                  type="button"
                  onClick={() => setWallMaterial(w.value)}
                  className={`px-3 py-2 rounded-lg border font-medium transition-colors ${
                    wallMaterial === w.value
                      ? 'bg-violet-50 text-violet-800 border-violet-400'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Thêm / bớt tầng</label>
              <select
                value={floorsDelta}
                onChange={(e) => setFloorsDelta(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value={-1}>Giảm 1 tầng</option>
                <option value={0}>Giữ nguyên</option>
                <option value={1}>Thêm 1 tầng</option>
                <option value={2}>Thêm 2 tầng</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Điều chỉnh số thợ</label>
              <input
                type="number"
                min="2"
                max="100"
                value={crewSize}
                onChange={(e) => setCrewSize(e.target.value)}
                placeholder="Mặc định"
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 tabular-nums"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <label className="font-medium text-slate-700">Thay đổi quy mô diện tích</label>
              <span className="font-semibold text-violet-700 tabular-nums">{areaPct}%</span>
            </div>
            <input
              type="range"
              min="70"
              max="150"
              step="5"
              value={areaPct}
              onChange={(e) => setAreaPct(Number(e.target.value))}
              className="w-full accent-violet-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>Nhỏ hơn (-30%)</span>
              <span>Bản gốc (100%)</span>
              <span>Lớn hơn (+50%)</span>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200/70"
          >
            Huỷ
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-60"
          >
            {saving ? 'Đang tính…' : editingScenario ? 'Lưu thay đổi' : 'Tạo & xem chênh lệch'}
          </button>
        </div>
      </form>
    </div>
  )
}
