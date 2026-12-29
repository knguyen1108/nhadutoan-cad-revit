import { useState } from 'react'
import { Settings2, X } from 'lucide-react'
import { HOUSE_TYPES, TIERS, FOUNDATIONS, ROOFS, WALL_MATERIALS } from '../../utils/format.js'

export function BaselineSpecsModal({ specs, saving, onSave, onClose }) {
  const [form, setForm] = useState({
    house_type: specs?.house_type || 'nha_pho',
    tier: specs?.tier || 'standard',
    foundation_type: specs?.foundation_type || 'bang',
    roof_type: specs?.roof_type || 'betong',
    wall_material: specs?.wall_material || 'gach_dac',
    facade_count: specs?.facade_count || 1,
    area_m2: specs?.area_m2 || 150,
    floors: specs?.floors || 2,
  })

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }))

  return (
    <div className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4 no-print">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSave({
            ...form,
            facade_count: Number(form.facade_count),
            area_m2: Number(form.area_m2),
            floors: Number(form.floors),
          })
        }}
        className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
          <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
            <Settings2 className="w-4 h-4 text-blue-600" />
            <span>Thông số mặc định của bản gốc</span>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Loại nhà</label>
            <select
              value={form.house_type}
              onChange={(e) => set('house_type', e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
            >
              {HOUSE_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Gói hoàn thiện</label>
            <select
              value={form.tier}
              onChange={(e) => set('tier', e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
            >
              {TIERS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Tổng diện tích sàn (m²)</label>
            <input
              type="number"
              min="10"
              step="1"
              value={form.area_m2}
              onChange={(e) => set('area_m2', e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Số tầng</label>
            <input
              type="number"
              min="1"
              max="10"
              value={form.floors}
              onChange={(e) => set('floors', e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Loại móng</label>
            <select
              value={form.foundation_type}
              onChange={(e) => set('foundation_type', e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
            >
              {FOUNDATIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Loại mái</label>
            <select
              value={form.roof_type}
              onChange={(e) => set('roof_type', e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
            >
              {ROOFS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Vật liệu tường</label>
            <select
              value={form.wall_material}
              onChange={(e) => set('wall_material', e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
            >
              {WALL_MATERIALS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Số mặt tiền</label>
            <select
              value={form.facade_count}
              onChange={(e) => set('facade_count', Number(e.target.value))}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
            >
              <option value={1}>1 mặt tiền</option>
              <option value={2}>2 mặt tiền</option>
              <option value={3}>3 mặt tiền</option>
            </select>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200/70">
            Huỷ
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? 'Đang lưu…' : 'Cập nhật mốc gốc'}
          </button>
        </div>
      </form>
    </div>
  )
}
