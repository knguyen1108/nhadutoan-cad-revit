import { useState } from 'react'
import { MapPin, CheckCircle2, Circle, Trash2, Plus } from 'lucide-react'
import { AUTHOR_ROLES, STAGE_META, formatDate } from '../../utils/format.js'

export function CommentsTab({
  comments,
  filterStatus,
  onFilterStatus,
  activeCommentId,
  onSelectComment,
  pendingPin,
  onCancelPendingPin,
  onCreateComment,
  onToggleStatus,
  onDeleteComment,
  onStartPinMode,
  saving,
}) {
  const [author, setAuthor] = useState('Chủ nhà')
  const [body, setBody] = useState('')
  const [stageId, setStageId] = useState(pendingPin?.stage_id || 'hoanthien')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!body.trim() || !pendingPin) return
    await onCreateComment({
      author_label: author.trim() || 'Chủ nhà',
      body: body.trim(),
      stage_id: stageId || null,
      anchor: {
        anchor_type: pendingPin.anchor_type,
        position: pendingPin.position,
        db_id: pendingPin.db_id ?? null,
        viewable_guid: pendingPin.viewable_guid ?? null,
        camera_state: pendingPin.camera_state ?? null,
      },
    })
    setBody('')
  }

  return (
    <div className="space-y-3">
      {/* Pending new pin form */}
      {pendingPin && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border-2 border-blue-300 bg-blue-50/70 p-3 space-y-2.5 text-xs"
        >
          <div className="flex items-center justify-between font-semibold text-blue-900">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              Ghi chú mới tại vị trí đã ghim
            </span>
            <button
              type="button"
              onClick={onCancelPendingPin}
              className="text-blue-700 hover:underline font-medium"
            >
              Huỷ
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {AUTHOR_ROLES.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setAuthor(role)}
                className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${
                  author === role
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {role}
              </button>
            ))}
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Tên khác"
              className="px-2 py-0.5 rounded-full border border-slate-300 bg-white text-[11px] w-24"
            />
          </div>

          <textarea
            rows={2}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Ví dụ: Đổi cửa sổ này rộng thêm 30cm cho thoáng hơn..."
            className="w-full px-2.5 py-2 rounded-lg border border-blue-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <div className="flex items-center justify-between gap-2">
            <select
              value={stageId}
              onChange={(e) => setStageId(e.target.value)}
              className="px-2 py-1 rounded border border-slate-300 bg-white text-[11px]"
            >
              {Object.values(STAGE_META).map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
            <button
              type="submit"
              disabled={saving || !body.trim()}
              className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Đang lưu…' : 'Lưu ghi chú'}
            </button>
          </div>
        </form>
      )}

      {/* Filter bar + add CTA */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
          {[
            { v: 'all', l: 'Tất cả' },
            { v: 'open', l: 'Đang bàn' },
            { v: 'resolved', l: 'Đã chốt' },
          ].map((f) => (
            <button
              key={f.v}
              type="button"
              onClick={() => onFilterStatus(f.v)}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                filterStatus === f.v ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.l}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onStartPinMode}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-medium hover:bg-blue-100"
        >
          <Plus className="w-3.5 h-3.5" />
          Ghim mới
        </button>
      </div>

      {/* Comments list */}
      {comments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
          <MapPin className="w-5 h-5 mx-auto mb-1.5 text-slate-400" />
          <p className="font-medium text-slate-700">Chưa có ghi chú nào</p>
          <p className="mt-1">Bấm <strong>Ghim mới</strong> rồi chạm trực tiếp lên mô hình để gắn ghi chú.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {comments.map((c, idx) => {
            const isActive = c.id === activeCommentId
            const isResolved = c.status === 'resolved'
            const meta = STAGE_META[c.stage_id]
            return (
              <div
                key={c.id}
                onClick={() => onSelectComment(c)}
                className={`cursor-pointer rounded-xl border p-3 bg-white transition-all text-xs ${
                  isActive ? 'border-blue-400 ring-1 ring-blue-300 shadow-sm' : 'border-slate-200 hover:border-slate-300'
                } ${isResolved ? 'opacity-75' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-5 h-5 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: isResolved ? '#64748b' : meta?.color || '#2563eb' }}
                    >
                      {idx + 1}
                    </span>
                    <span className="font-semibold text-slate-900 truncate">{c.author_label}</span>
                    {meta && (
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${meta.bgSoft} ${meta.text}`}>
                        {meta.short}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">{formatDate(c.created_at)}</span>
                </div>

                <p className="mt-1.5 text-slate-700 leading-relaxed whitespace-pre-wrap">{c.body}</p>

                <div className="mt-2 flex items-center justify-between pt-1.5 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleStatus(c)
                    }}
                    className={`inline-flex items-center gap-1 font-medium ${
                      isResolved ? 'text-slate-600 hover:text-slate-900' : 'text-emerald-700 hover:text-emerald-800'
                    }`}
                  >
                    {isResolved ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Đã chốt
                      </>
                    ) : (
                      <>
                        <Circle className="w-3.5 h-3.5 text-slate-400" />
                        Đánh dấu đã chốt
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteComment(c.id)
                    }}
                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Xoá ghi chú"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
