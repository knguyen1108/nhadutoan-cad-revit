import { useEffect, useRef, useState } from 'react'
import {
  UploadCloud,
  Sparkles,
  Trash2,
  FolderOpen,
  RotateCcw,
  Loader2,
  Info,
  Building2,
} from 'lucide-react'
import { api } from '../services/api.js'
import {
  formatMoneyShort,
  formatWeeks,
  formatDate,
  sourceBadgeInfo,
  statusBadgeInfo,
} from '../utils/format.js'
import { Badge } from '../components/common/Badge.jsx'

export function HomePage({ onOpenProject, onToast }) {
  const [projects, setProjects] = useState([])
  const [health, setHealth] = useState({ aps_configured: false })
  const [quota, setQuota] = useState(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [creatingSample, setCreatingSample] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef(null)

  const refresh = async () => {
    try {
      const [h, q, list] = await Promise.all([
        api.health(),
        api.getQuota(),
        api.listProjects(),
      ])
      setHealth(h)
      setQuota(q)
      setProjects(list)
    } catch (err) {
      onToast(err.message || 'Không kết nối được backend.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  // Auto-poll if any project is uploading/translating
  useEffect(() => {
    const hasBusy = projects.some((p) => p.status === 'uploading' || p.status === 'translating')
    if (!hasBusy) return
    const timer = setInterval(refresh, 4000)
    return () => clearInterval(timer)
  }, [projects])

  const handleUpload = async (file) => {
    if (!file) return
    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext !== 'rvt' && ext !== 'dwg') {
      onToast('Chỉ hỗ trợ file .rvt (Revit) hoặc .dwg (AutoCAD).', 'error')
      return
    }
    setUploading(true)
    try {
      const created = await api.uploadProject(file)
      onToast(`Đã tải lên “${created.name}”.`)
      onOpenProject(created.id)
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleSample = async () => {
    setCreatingSample(true)
    try {
      const created = await api.createSample()
      onOpenProject(created.id)
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setCreatingSample(false)
    }
  }

  const handleDelete = async (e, project) => {
    e.stopPropagation()
    if (!window.confirm(`Xoá dự án “${project.name}”? (File dịch cache vẫn được giữ để không mất lượt Free.)`)) {
      return
    }
    try {
      await api.deleteProject(project.id)
      setProjects((prev) => prev.filter((p) => p.id !== project.id))
      onToast('Đã xoá dự án.')
    } catch (err) {
      onToast(err.message, 'error')
    }
  }

  const handleRetry = async (e, project) => {
    e.stopPropagation()
    try {
      await api.retryProject(project.id)
      onToast('Đang gửi lại yêu cầu dịch file…', 'info')
      refresh()
    } catch (err) {
      onToast(err.message, 'error')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900 leading-tight">NhaDuToan</div>
              <div className="text-[11px] text-slate-500">Xem CAD/Revit &amp; dự toán nhà ở ai cũng hiểu</div>
            </div>
          </div>

          {quota && (
            <div className="hidden sm:flex items-center gap-2 text-xs">
              <Badge className="bg-slate-100 text-slate-700 border-slate-200">
                RVT Free: {quota.complex_used}/{quota.complex_limit}
              </Badge>
              <Badge className="bg-slate-100 text-slate-700 border-slate-200">
                DWG Free: {quota.simple_used}/{quota.simple_limit}
              </Badge>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* APS Setup hint if not configured */}
        {!loading && !health.aps_configured && (
          <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900">
            <Info className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
            <div>
              <strong>Chưa điền key Autodesk (APS):</strong> bạn vẫn bấm{' '}
              <strong>Dùng thử nhà mẫu</strong> để trải nghiệm đầy đủ tính năng ngay. Khi muốn tải file{' '}
              <code className="px-1 py-0.5 rounded bg-amber-100 text-xs">.rvt</code> /{' '}
              <code className="px-1 py-0.5 rounded bg-amber-100 text-xs">.dwg</code> thật, chỉ cần điền{' '}
              <code className="px-1 py-0.5 rounded bg-amber-100 text-xs">APS_CLIENT_ID</code> và{' '}
              <code className="px-1 py-0.5 rounded bg-amber-100 text-xs">APS_CLIENT_SECRET</code> vào{' '}
              <code className="px-1 py-0.5 rounded bg-amber-100 text-xs">backend/.env</code>.
            </div>
          </div>
        )}

        {/* Hero / Upload + Sample */}
        <section className="grid gap-4 md:grid-cols-12">
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              handleUpload(e.dataTransfer.files?.[0])
            }}
            className={`md:col-span-8 rounded-2xl border-2 border-dashed p-8 text-center transition-all bg-white flex flex-col items-center justify-center ${
              dragging ? 'border-blue-500 bg-blue-50/40' : 'border-slate-300 hover:border-blue-400'
            }`}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".rvt,.dwg"
              className="hidden"
              onChange={(e) => handleUpload(e.target.files?.[0])}
            />
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
              {uploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <UploadCloud className="w-6 h-6" />}
            </div>
            <h1 className="text-lg font-semibold text-slate-900">
              Kéo thả file thiết kế .rvt hoặc .dwg vào đây
            </h1>
            <p className="text-sm text-slate-500 mt-1 max-w-md">
              Mỗi file chỉ dịch <strong>1 lần duy nhất</strong> trên Autodesk — mở lại xem hoàn toàn miễn phí.
            </p>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="mt-4 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 shadow-sm"
            >
              {uploading ? 'Đang tải file lên…' : 'Chọn file từ máy tính'}
            </button>
          </div>

          <div className="md:col-span-4 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-6 flex flex-col justify-between">
            <div>
              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">
                <Sparkles className="w-3 h-3" />
                Không tốn lượt APS
              </Badge>
              <h2 className="text-base font-bold text-slate-900 mt-3">
                Dùng thử nhà mẫu
              </h2>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Mở sẵn căn <strong>Nhà phố 2 tầng 5×15m</strong> để xem trực quan dự toán, vật liệu, tiến độ, thử What-if và ghim ghi chú ngay.
              </p>
            </div>
            <button
              type="button"
              disabled={creatingSample}
              onClick={handleSample}
              className="mt-5 w-full px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 shadow-sm"
            >
              {creatingSample ? 'Đang mở nhà mẫu…' : 'Mở nhà mẫu ngay'}
            </button>
          </div>
        </section>

        {/* Project list */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Dự án gần đây ({projects.length})
            </h2>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
              Đang tải danh sách dự án…
            </div>
          ) : projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              <FolderOpen className="w-7 h-7 mx-auto mb-2 text-slate-400" />
              <p className="font-medium text-slate-700">Chưa có dự án nào</p>
              <p className="text-xs mt-1">Tải lên file .rvt / .dwg hoặc bấm <strong>Mở nhà mẫu ngay</strong> ở trên.</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => {
                const src = sourceBadgeInfo(p.source_type)
                const st = statusBadgeInfo(p.status)
                return (
                  <div
                    key={p.id}
                    onClick={() => onOpenProject(p.id)}
                    className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge className={src.cls}>{src.label}</Badge>
                        <Badge className={st.cls}>{st.label}</Badge>
                      </div>
                      <h3 className="font-semibold text-slate-900 mt-2.5 line-clamp-2 group-hover:text-blue-700">
                        {p.name}
                      </h3>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-end justify-between gap-2">
                      <div>
                        {p.total_cost ? (
                          <>
                            <div className="text-base font-bold text-slate-900 tabular-nums">
                              {formatMoneyShort(p.total_cost)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {formatWeeks(p.total_weeks)} · {formatDate(p.created_at)}
                            </div>
                          </>
                        ) : (
                          <div className="text-[11px] text-slate-500">{formatDate(p.created_at)}</div>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {p.status === 'error' && (
                          <button
                            type="button"
                            onClick={(e) => handleRetry(e, p)}
                            className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-50"
                            title="Thử lại"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, p)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Xoá dự án"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
