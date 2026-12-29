export function Badge({ children, className = '', title }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  )
}

export function SourceOriginBadge({ isOverridden, updatedBy, estimationSource }) {
  if (isOverridden) {
    return (
      <Badge
        className="bg-amber-50 text-amber-800 border-amber-200"
        title={updatedBy ? `Đã chỉnh tay bởi ${updatedBy}` : 'Số liệu đã chỉnh tay'}
      >
        Đã chỉnh tay{updatedBy ? ` · ${updatedBy}` : ''}
      </Badge>
    )
  }
  const label = estimationSource === 'dwg_inputs' ? 'Ước tính từ thông số' : 'Tự tính'
  return <Badge className="bg-slate-100 text-slate-600 border-slate-200">{label}</Badge>
}

export function DeltaChip({ value, text }) {
  if (!value || !text) return null
  const cls =
    value > 0
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
  return <Badge className={cls}>{text}</Badge>
}

export function Toast({ toast, onClose }) {
  if (!toast) return null
  const cls =
    toast.type === 'error'
      ? 'bg-rose-600 text-white'
      : toast.type === 'info'
        ? 'bg-slate-800 text-white'
        : 'bg-emerald-600 text-white'
  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm no-print">
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-sm font-medium ${cls}`}>
        <span>{toast.message}</span>
        <button onClick={onClose} className="opacity-80 hover:opacity-100 text-xs underline shrink-0">
          Đóng
        </button>
      </div>
    </div>
  )
}
