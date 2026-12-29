import { useState } from 'react'
import { ChevronDown, ChevronUp, Ruler } from 'lucide-react'
import { HOUSE_TYPES, FOUNDATIONS, TIERS, ROOFS, WALL_MATERIALS } from '../../utils/format.js'

const DEFAULTS = {
  house_type: 'nha_pho',
  area_per_floor_m2: 75,
  floors: 2,
  floor_height_m: 3.6,
  foundation_type: 'bang',
  tier: 'standard',
  roof_type: 'betong',
  wall_material: 'gach_dac',
  facade_count: 1,
}

export function DwgGuidedForm({ initialValues, saving, onSubmit, onCancel }) {
  const [form, setForm] = useState({ ...DEFAULTS, ...(initialValues || {}) })
  const [showAdvanced, setShowAdvanced] = useState(false)

  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }))

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      ...form,
      area_per_floor_m2: Number(form.area_per_floor_m2),
      floors: Number(form.floors),
      floor_height_m: Number(form.floor_height_m),
      facade_count: Number(form.facade_count),
    })
  }

  return (
    <div className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 bg-amber-50/60">
          <div className="flex items-center gap-2 text-amber-800 font-semibold text-base">
            <Ruler className="w-4 h-4" />
            <span>Bổ sung nhanh thông tin bản vẽ 2D</span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            File AutoCAD (.dwg) chỉ chứa nét vẽ mặt bằng nên cần thêm vài con số cơ bản để ước tính chi phí, vật liệu và tiến độ chính xác hơn.
          </p>
        </div>

        <div className="p-5 space-y-4 max-h-[68vh] overflow-y-auto thin-scroll text-sm">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Loại nhà</label>
            <div className="grid grid-cols-3 gap-2">
              {HOUSE_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => set('house_type', t.value)}
                  className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                    form.house_type === t.value
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Diện tích 1 tầng (m²)</label>
              <input
                type="number"
                min="10"
                max="5000"
                step="0.5"
                required
                value={form.area_per_floor_m2}
                onChange={(e) => set('area_per_floor_m2', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Số tầng</label>
              <input
                type="number"
                min="1"
                max="10"
                step="1"
                required
                value={form.floors}
                onChange={(e) => set('floors', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Cao mỗi tầng (m)</label>
              <input
                type="number"
                min="2"
                max="8"
                step="0.1"
                required
                value={form.floor_height_m}
                onChange={(e) => set('floor_height_m', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Loại móng</label>
              <select
                value={form.foundation_type}
                onChange={(e) => set('foundation_type', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {FOUNDATIONS.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Gói hoàn thiện</label>
              <select
                value={form.tier}
                onChange={(e) => set('tier', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {TIERS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label} — {t.hint}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>Tuỳ chọn nâng cao (mái, gạch xây, mặt tiền)</span>
            </button>
            {showAdvanced && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Loại mái</label>
                  <select
                    value={form.roof_type}
                    onChange={(e) => set('roof_type', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {ROOFS.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Gạch xây tường</label>
                  <select
                    value={form.wall_material}
                    onChange={(e) => set('wall_material', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {WALL_MATERIALS.map((w) => (
                      <option key={w.value} value={w.value}>{w.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Số mặt tiền</label>
                  <select
                    value={form.facade_count}
                    onChange={(e) => set('facade_count', Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value={1}>1 mặt tiền</option>
                    <option value={2}>2 mặt tiền</option>
                    <option value={3}>3 mặt tiền</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200/70"
            >
              Đóng
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? 'Đang tính…' : 'Lưu & tính toán ngay'}
          </button>
        </div>
      </form>
    </div>
  )
}
