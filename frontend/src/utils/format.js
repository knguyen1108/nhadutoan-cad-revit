export const STAGE_META = {
  mong: {
    id: 'mong',
    label: 'Móng & nền',
    short: 'Móng',
    color: '#d97706',
    bgSoft: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    ring: 'ring-amber-400',
    dot: 'bg-amber-500',
  },
  tho: {
    id: 'tho',
    label: 'Phần thô',
    short: 'Phần thô',
    color: '#2563eb',
    bgSoft: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    ring: 'ring-blue-400',
    dot: 'bg-blue-600',
  },
  hoanthien: {
    id: 'hoanthien',
    label: 'Hoàn thiện',
    short: 'Hoàn thiện',
    color: '#059669',
    bgSoft: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    ring: 'ring-emerald-400',
    dot: 'bg-emerald-600',
  },
  mep: {
    id: 'mep',
    label: 'Điện nước',
    short: 'Điện nước',
    color: '#7c3aed',
    bgSoft: 'bg-violet-50',
    text: 'text-violet-700',
    border: 'border-violet-200',
    ring: 'ring-violet-400',
    dot: 'bg-violet-600',
  },
}

export const STAGE_ORDER = ['mong', 'tho', 'hoanthien', 'mep']

export const HOUSE_TYPES = [
  { value: 'cap4', label: 'Nhà cấp 4' },
  { value: 'nha_pho', label: 'Nhà phố' },
  { value: 'biet_thu', label: 'Biệt thự' },
]

export const TIERS = [
  { value: 'basic', label: 'Cơ bản', hint: 'Vật tư phổ thông, tiết kiệm' },
  { value: 'standard', label: 'Tiêu chuẩn', hint: 'Cân bằng bền đẹp & chi phí' },
  { value: 'premium', label: 'Khá', hint: 'Vật tư tốt, thẩm mỹ cao hơn' },
]

export const FOUNDATIONS = [
  { value: 'don', label: 'Móng đơn' },
  { value: 'bang', label: 'Móng băng' },
  { value: 'coc', label: 'Móng cọc' },
]

export const ROOFS = [
  { value: 'betong', label: 'Mái bê tông' },
  { value: 'ton', label: 'Mái tôn' },
  { value: 'ngoi', label: 'Mái ngói' },
]

export const WALL_MATERIALS = [
  { value: 'gach_dac', label: 'Gạch đặc truyền thống' },
  { value: 'gach_nhe', label: 'Gạch nhẹ cách nhiệt' },
]

export const AUTHOR_ROLES = ['Chủ nhà', 'KTS', 'Nhà thầu']

export function labelFor(list, value) {
  return list.find((item) => item.value === value)?.label || value || '—'
}

export function formatMoneyShort(vnd) {
  if (vnd === null || vnd === undefined || Number.isNaN(vnd)) return '—'
  const sign = vnd < 0 ? '-' : ''
  const abs = Math.abs(vnd)
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} tỷ`
  }
  if (abs >= 1_000_000) {
    const m = abs / 1_000_000
    return `${sign}${m >= 100 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, '').replace('.', ',')} triệu`
  }
  return `${sign}${Math.round(abs).toLocaleString('vi-VN')} đ`
}

export function formatMoneyFull(vnd) {
  if (vnd === null || vnd === undefined || Number.isNaN(vnd)) return '—'
  return `${Math.round(vnd).toLocaleString('vi-VN')} đ`
}

export function formatPerM2(vnd) {
  if (!vnd) return '—'
  return `${(vnd / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')} triệu/m²`
}

export function formatDeltaMoney(delta) {
  if (!delta) return null
  const prefix = delta > 0 ? '+' : ''
  return `${prefix}${formatMoneyShort(delta)}`
}

export function formatWeeks(weeks) {
  if (weeks === null || weeks === undefined) return '—'
  const w = Number.isInteger(weeks) ? weeks : weeks.toFixed(1).replace('.', ',')
  return `${w} tuần`
}

export function formatDeltaWeeks(delta) {
  if (!delta) return null
  const prefix = delta > 0 ? '+' : ''
  const w = Number.isInteger(delta) ? delta : delta.toFixed(1).replace('.', ',')
  return `${prefix}${w} tuần`
}

export function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 2 })
}

export function formatDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

export function sourceBadgeInfo(sourceType) {
  if (sourceType === 'rvt') return { label: 'RVT 3D', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
  if (sourceType === 'dwg') return { label: 'DWG 2D', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
  return { label: 'NHÀ MẪU', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
}

export function statusBadgeInfo(status) {
  switch (status) {
    case 'ready':
      return { label: 'Sẵn sàng', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    case 'needs_dwg_inputs':
      return { label: 'Cần nhập thông số', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
    case 'uploading':
      return { label: 'Đang tải lên…', cls: 'bg-sky-50 text-sky-700 border-sky-200' }
    case 'translating':
      return { label: 'Đang dựng mô hình…', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
    case 'error':
      return { label: 'Lỗi xử lý', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
    default:
      return { label: status, cls: 'bg-slate-100 text-slate-600 border-slate-200' }
  }
}

export function confidenceInfo(confidence) {
  if (confidence === 'high') return { label: 'Độ tin cậy cao', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' }
  if (confidence === 'medium') return { label: 'Ước tính trung bình', cls: 'text-amber-700 bg-amber-50 border-amber-200' }
  return { label: 'Ước tính sơ bộ', cls: 'text-slate-600 bg-slate-100 border-slate-200' }
}
