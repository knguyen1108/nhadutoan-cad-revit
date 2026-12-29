import { useRef } from 'react'
import { MapPin } from 'lucide-react'
import { STAGE_META } from '../../utils/format.js'

/**
 * Sơ đồ mặt cắt tương tác cho nhà mẫu (Nhà phố 2 tầng 5×15m).
 * Dùng đúng ID phần tử "1".."11" từ backend/app/sample.py để đồng bộ 2 chiều với bảng dự toán.
 */
export function SampleHouseSvg({
  elements = {},
  roofType = 'betong',
  selectedStage = 'all',
  selectedElementId = null,
  comments = [],
  activeCommentId = null,
  pinMode = false,
  onSelectElement,
  onPlacePin,
  onSelectComment,
}) {
  const containerRef = useRef(null)

  const opacityFor = (stageId, elementId) => {
    if (selectedElementId && String(selectedElementId) === String(elementId)) return 1
    if (selectedStage === 'all') return 1
    return selectedStage === stageId ? 1 : 0.18
  }

  const strokeWidthFor = (elementId, base = 1.6) =>
    String(selectedElementId) === String(elementId) ? base + 1.5 : base

  const handleElementClick = (id, event) => {
    if (pinMode) return // để container bắt toạ độ đặt ghim
    event.stopPropagation()
    const info = elements[String(id)]
    if (info && onSelectElement) {
      onSelectElement(String(id), info)
    }
  }

  const handleSurfaceClick = (event) => {
    if (!pinMode || !containerRef.current || !onPlacePin) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = Math.max(2, Math.min(98, ((event.clientX - rect.left) / rect.width) * 100))
    const y = Math.max(2, Math.min(98, ((event.clientY - rect.top) / rect.height) * 100))
    onPlacePin({
      anchor_type: 'svg_pct',
      position: { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) },
      stage_id: selectedStage !== 'all' ? selectedStage : null,
    })
  }

  const svgPins = comments.filter((c) => c.anchor?.anchor_type === 'svg_pct')

  return (
    <div
      ref={containerRef}
      onClick={handleSurfaceClick}
      className={`relative w-full h-full min-h-[340px] sm:min-h-[430px] rounded-xl bg-gradient-to-b from-sky-50/60 via-white to-slate-50 border border-slate-200 flex items-center justify-center p-4 sm:p-6 overflow-hidden select-none ${
        pinMode ? 'cursor-crosshair ring-2 ring-blue-400/70' : ''
      }`}
    >
      {/* Subtle architectural blueprint grid */}
      <div
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, #e2e8f0 1px, transparent 1px), linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {pinMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-medium shadow-md pointer-events-none">
          Nhấp vào vị trí bất kỳ trên ngôi nhà để đặt ghi chú
        </div>
      )}

      <svg
        viewBox="0 0 540 340"
        className="relative z-10 w-full max-w-[580px] h-auto"
        role="img"
        aria-label="Sơ đồ mặt cắt nhà phố 2 tầng 5x15m"
      >
        {/* Sky / ground reference labels */}
        <line x1="16" y1="264" x2="524" y2="264" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 5" />
        <text x="96" y="256" textAnchor="end" fontSize="10.5" fill="#64748b" fontWeight="500">
          Cốt sân (±0.00m)
        </text>
        <text x="458" y="164" fontSize="10" fill="#94a3b8">+3.6m</text>
        <text x="458" y="76" fontSize="10" fill="#94a3b8">+7.2m</text>
        <line x1="448" y1="168" x2="454" y2="168" stroke="#cbd5e1" strokeWidth="1.5" />
        <line x1="448" y1="80" x2="454" y2="80" stroke="#cbd5e1" strokeWidth="1.5" />

        {/* 1. Móng băng */}
        <g
          className="cursor-pointer transition-opacity duration-200"
          style={{ opacity: opacityFor('mong', 1) }}
          onClick={(e) => handleElementClick(1, e)}
        >
          <rect x="92" y="280" width="356" height="18" rx="3" fill="#d97706" fillOpacity="0.28" stroke="#d97706" strokeWidth={strokeWidthFor(1)} />
          <rect x="114" y="298" width="52" height="22" rx="3" fill="#d97706" fillOpacity="0.48" stroke="#d97706" strokeWidth={strokeWidthFor(1)} />
          <rect x="244" y="298" width="52" height="22" rx="3" fill="#d97706" fillOpacity="0.48" stroke="#d97706" strokeWidth={strokeWidthFor(1)} />
          <rect x="374" y="298" width="52" height="22" rx="3" fill="#d97706" fillOpacity="0.48" stroke="#d97706" strokeWidth={strokeWidthFor(1)} />
          <text x="270" y="293" textAnchor="middle" fontSize="11" fontWeight="600" fill="#92400e">
            Móng băng (75 m²)
          </text>
        </g>

        {/* 2. Nền tầng trệt */}
        <g
          className="cursor-pointer transition-opacity duration-200"
          style={{ opacity: opacityFor('mong', 2) }}
          onClick={(e) => handleElementClick(2, e)}
        >
          <rect x="102" y="264" width="336" height="14" rx="2" fill="#f59e0b" fillOpacity="0.32" stroke="#d97706" strokeWidth={strokeWidthFor(2)} />
          <text x="270" y="275" textAnchor="middle" fontSize="10" fontWeight="600" fill="#78350f">
            Nền tầng trệt
          </text>
        </g>

        {/* 4. Tường gạch tầng 1 */}
        <g
          className="cursor-pointer transition-opacity duration-200"
          style={{ opacity: opacityFor('tho', 4) }}
          onClick={(e) => handleElementClick(4, e)}
        >
          <rect x="118" y="176" width="146" height="82" fill="#dbeafe" fillOpacity="0.45" stroke="#2563eb" strokeWidth={strokeWidthFor(4, 1.2)} />
          <rect x="276" y="176" width="146" height="82" fill="#dbeafe" fillOpacity="0.45" stroke="#2563eb" strokeWidth={strokeWidthFor(4, 1.2)} />
          <text x="191" y="200" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1e3a8a">Phòng khách</text>
          <text x="349" y="200" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1e3a8a">Bếp &amp; ăn</text>
        </g>

        {/* 5. Tường gạch tầng 2 */}
        <g
          className="cursor-pointer transition-opacity duration-200"
          style={{ opacity: opacityFor('tho', 5) }}
          onClick={(e) => handleElementClick(5, e)}
        >
          <rect x="118" y="80" width="146" height="84" fill="#dbeafe" fillOpacity="0.45" stroke="#2563eb" strokeWidth={strokeWidthFor(5, 1.2)} />
          <rect x="276" y="80" width="146" height="84" fill="#dbeafe" fillOpacity="0.45" stroke="#2563eb" strokeWidth={strokeWidthFor(5, 1.2)} />
          <text x="191" y="102" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1e3a8a">Phòng ngủ 1</text>
          <text x="349" y="102" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1e3a8a">Phòng ngủ 2</text>
        </g>

        {/* 6. Sàn tầng 2 */}
        <g
          className="cursor-pointer transition-opacity duration-200"
          style={{ opacity: opacityFor('tho', 6) }}
          onClick={(e) => handleElementClick(6, e)}
        >
          <rect x="102" y="164" width="336" height="12" rx="2" fill="#2563eb" fillOpacity="0.42" stroke="#1d4ed8" strokeWidth={strokeWidthFor(6)} />
        </g>

        {/* 7. Mái (thay đổi động theo betong / ton / ngoi) */}
        <g
          className="cursor-pointer transition-opacity duration-200"
          style={{ opacity: opacityFor('tho', 7) }}
          onClick={(e) => handleElementClick(7, e)}
        >
          {roofType === 'ngoi' ? (
            <>
              <polygon
                points="82,78 270,26 458,78"
                fill="#ea580c"
                fillOpacity="0.28"
                stroke="#c2410c"
                strokeWidth={strokeWidthFor(7, 2)}
                strokeLinejoin="round"
              />
              <line x1="145" y1="60" x2="395" y2="60" stroke="#c2410c" strokeWidth="1" strokeDasharray="6 4" opacity="0.55" />
              <line x1="205" y1="44" x2="335" y2="44" stroke="#c2410c" strokeWidth="1" strokeDasharray="6 4" opacity="0.55" />
              <text x="270" y="18" textAnchor="middle" fontSize="11" fontWeight="600" fill="#9a3412">
                Mái ngói (≈ 104 m²)
              </text>
            </>
          ) : roofType === 'ton' ? (
            <>
              <polygon
                points="86,78 270,42 454,78"
                fill="#0284c7"
                fillOpacity="0.25"
                stroke="#0369a1"
                strokeWidth={strokeWidthFor(7, 2)}
                strokeLinejoin="round"
              />
              <text x="270" y="34" textAnchor="middle" fontSize="11" fontWeight="600" fill="#075985">
                Mái tôn (≈ 95 m²)
              </text>
            </>
          ) : (
            <>
              <rect x="92" y="64" width="356" height="14" rx="2" fill="#2563eb" fillOpacity="0.52" stroke="#1d4ed8" strokeWidth={strokeWidthFor(7)} />
              <rect x="96" y="48" width="10" height="16" fill="#2563eb" fillOpacity="0.35" stroke="#1d4ed8" strokeWidth="1" />
              <rect x="434" y="48" width="10" height="16" fill="#2563eb" fillOpacity="0.35" stroke="#1d4ed8" strokeWidth="1" />
              <text x="270" y="54" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1e40af">
                Mái bê tông chống thấm (83 m²)
              </text>
            </>
          )}
        </g>

        {/* 3. Cột & dầm bê tông */}
        <g
          className="cursor-pointer transition-opacity duration-200"
          style={{ opacity: opacityFor('tho', 3) }}
          onClick={(e) => handleElementClick(3, e)}
        >
          <rect x="104" y="78" width="14" height="186" fill="#2563eb" fillOpacity="0.35" stroke="#1d4ed8" strokeWidth={strokeWidthFor(3)} />
          <rect x="263" y="78" width="14" height="186" fill="#2563eb" fillOpacity="0.35" stroke="#1d4ed8" strokeWidth={strokeWidthFor(3)} />
          <rect x="422" y="78" width="14" height="186" fill="#2563eb" fillOpacity="0.35" stroke="#1d4ed8" strokeWidth={strokeWidthFor(3)} />
        </g>

        {/* 9. Gạch lát sàn */}
        <g
          className="cursor-pointer transition-opacity duration-200"
          style={{ opacity: opacityFor('hoanthien', 9) }}
          onClick={(e) => handleElementClick(9, e)}
        >
          <rect x="118" y="254" width="304" height="10" rx="1" fill="#059669" fillOpacity="0.5" stroke="#047857" strokeWidth={strokeWidthFor(9, 1.2)} />
          <rect x="118" y="156" width="304" height="8" rx="1" fill="#059669" fillOpacity="0.5" stroke="#047857" strokeWidth={strokeWidthFor(9, 1.2)} />
        </g>

        {/* 8. Cửa đi & cửa sổ */}
        <g
          className="cursor-pointer transition-opacity duration-200"
          style={{ opacity: opacityFor('hoanthien', 8) }}
          onClick={(e) => handleElementClick(8, e)}
        >
          {/* Windows Floor 2 */}
          <rect x="155" y="110" width="72" height="36" rx="3" fill="#ecfdf5" stroke="#059669" strokeWidth={strokeWidthFor(8, 2)} />
          <line x1="191" y1="110" x2="191" y2="146" stroke="#059669" strokeWidth="1.5" />
          <rect x="313" y="110" width="72" height="36" rx="3" fill="#ecfdf5" stroke="#059669" strokeWidth={strokeWidthFor(8, 2)} />
          <line x1="349" y1="110" x2="349" y2="146" stroke="#059669" strokeWidth="1.5" />
          {/* Door Floor 1 */}
          <rect x="168" y="206" width="46" height="58" rx="3" fill="#ecfdf5" stroke="#059669" strokeWidth={strokeWidthFor(8, 2)} />
          <circle cx="206" cy="237" r="2.6" fill="#047857" />
          {/* Kitchen window */}
          <rect x="320" y="210" width="58" height="30" rx="3" fill="#ecfdf5" stroke="#059669" strokeWidth={strokeWidthFor(8, 2)} />
        </g>

        {/* 10. Điện */}
        <g
          className="cursor-pointer transition-opacity duration-200"
          style={{ opacity: opacityFor('mep', 10) }}
          onClick={(e) => handleElementClick(10, e)}
        >
          <path
            d="M132 250 L132 184 L398 184 L398 92 L132 92 L132 162"
            fill="none"
            stroke="#7c3aed"
            strokeWidth={strokeWidthFor(10, 2.5)}
            strokeDasharray="6 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="132" cy="92" r="5" fill="#7c3aed" />
          <circle cx="242" cy="92" r="4" fill="#7c3aed" />
          <circle cx="398" cy="92" r="5" fill="#7c3aed" />
          <circle cx="242" cy="184" r="4" fill="#7c3aed" />
          <text x="242" y="87" textAnchor="middle" fontSize="9.5" fill="#6d28d9" fontWeight="600">Điện</text>
        </g>

        {/* 11. Cấp thoát nước */}
        <g
          className="cursor-pointer transition-opacity duration-200"
          style={{ opacity: opacityFor('mep', 11) }}
          onClick={(e) => handleElementClick(11, e)}
        >
          <path
            d="M408 262 L408 140 L372 140"
            fill="none"
            stroke="#8b5cf6"
            strokeWidth={strokeWidthFor(11, 3.5)}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="408" cy="242" r="5.5" fill="#8b5cf6" stroke="#ffffff" strokeWidth="1.5" />
          <circle cx="408" cy="140" r="5.5" fill="#8b5cf6" stroke="#ffffff" strokeWidth="1.5" />
          <text x="394" y="253" textAnchor="end" fontSize="9.5" fill="#6d28d9" fontWeight="600">Nước</text>
        </g>
      </svg>

      {/* Comment pins overlay */}
      {svgPins.map((c, idx) => {
        const isActive = c.id === activeCommentId
        const isResolved = c.status === 'resolved'
        const stageColor = STAGE_META[c.stage_id]?.color
        return (
          <button
            key={c.id}
            type="button"
            title={`${c.author_label}: ${c.body}`}
            onClick={(e) => {
              e.stopPropagation()
              onSelectComment?.(c)
            }}
            style={{
              left: `${c.anchor.position.x}%`,
              top: `${c.anchor.position.y}%`,
              backgroundColor: isResolved ? '#64748b' : stageColor || '#2563eb',
            }}
            className={`absolute z-20 -translate-x-1/2 -translate-y-full flex items-center justify-center w-7 h-7 rounded-full text-white text-xs font-bold shadow-md border-2 border-white transition-transform hover:scale-110 ${
              isActive ? 'scale-125 ring-2 ring-offset-1 ring-blue-500' : ''
            }`}
          >
            {idx + 1}
          </button>
        )
      })}

      {/* Small legend pill bottom-left */}
      <div className="absolute bottom-2.5 left-3 z-10 flex items-center gap-1.5 text-xs text-slate-500 bg-white/90 backdrop-blur px-2.5 py-1 rounded-full border border-slate-200 pointer-events-none">
        <MapPin className="w-3 h-3 text-blue-600" />
        <span>Chạm từng cấu kiện để lọc dự toán</span>
      </div>
    </div>
  )
}
