import { useEffect, useRef, useState } from 'react'
import { Loader2, AlertTriangle } from 'lucide-react'
import { api } from '../../services/api.js'
import { STAGE_META } from '../../utils/format.js'

const APS_CSS = 'https://developer.api.autodesk.com/modelderivative/v2/viewers/7.*/style.min.css'
const APS_JS = 'https://developer.api.autodesk.com/modelderivative/v2/viewers/7.*/viewer3D.min.js'

let sdkPromise = null
function loadApsSdk() {
  if (window.Autodesk?.Viewing) return Promise.resolve(window.Autodesk.Viewing)
  if (sdkPromise) return sdkPromise
  sdkPromise = new Promise((resolve, reject) => {
    if (!document.querySelector(`link[href="${APS_CSS}"]`)) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = APS_CSS
      document.head.appendChild(link)
    }
    const script = document.createElement('script')
    script.src = APS_JS
    script.async = true
    script.onload = () => resolve(window.Autodesk.Viewing)
    script.onerror = () => reject(new Error('Không tải được thư viện Autodesk Viewer từ CDN.'))
    document.head.appendChild(script)
  })
  return sdkPromise
}

/**
 * Hiển thị mô hình 3D (.rvt) hoặc bản vẽ 2D (.dwg) qua Autodesk Platform Services Viewer SDK v7.
 */
export function ApsViewer({
  urn,
  sourceType,
  defaultViewableGuid,
  elements = {},
  selectedStage = 'all',
  comments = [],
  activeCommentId = null,
  focusComment = null,
  resetTick = 0,
  pinMode = false,
  onSelectElement,
  onPlacePin,
  onSelectComment,
}) {
  const hostRef = useRef(null)
  const viewerRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [pinCoords, setPinCoords] = useState([])
  const pinModeRef = useRef(pinMode)
  pinModeRef.current = pinMode
  const elementsRef = useRef(elements)
  elementsRef.current = elements
  const commentsRef = useRef(comments)
  commentsRef.current = comments

  const projectPins = () => {
    const viewer = viewerRef.current
    if (!viewer) return
    const next = commentsRef.current
      .filter((c) => c.anchor?.anchor_type === 'world3d' || c.anchor?.anchor_type === 'sheet2d')
      .map((c, idx) => {
        const p = c.anchor.position
        const THREE = window.THREE
        if (!THREE || p?.x === undefined || p?.y === undefined) return null
        const pt = viewer.worldToClient(new THREE.Vector3(p.x, p.y, p.z ?? 0))
        return { comment: c, idx, x: pt.x, y: pt.y }
      })
      .filter(Boolean)
    setPinCoords(next)
  }

  useEffect(() => {
    let cancelled = false
    let localViewer = null

    async function init() {
      if (!urn || !hostRef.current) return
      setLoading(true)
      setError(null)
      try {
        const Viewing = await loadApsSdk()
        if (cancelled) return

        await new Promise((resolve, reject) => {
          Viewing.Initializer(
            {
              env: 'AutodeskProduction2',
              api: 'streamingV2',
              getAccessToken: async (onSuccess) => {
                try {
                  const data = await api.getApsToken()
                  onSuccess(data.access_token, data.expires_in)
                } catch (e) {
                  reject(e)
                }
              },
            },
            resolve,
          )
        })
        if (cancelled) return

        localViewer = new Viewing.GuiViewer3D(hostRef.current, { extensions: [] })
        localViewer.start()
        viewerRef.current = localViewer

        localViewer.addEventListener(Viewing.CAMERA_CHANGE_EVENT, projectPins)
        localViewer.addEventListener(Viewing.SELECTION_CHANGED_EVENT, (ev) => {
          if (pinModeRef.current) return
          const dbId = ev.dbIdArray?.[0]
          if (dbId && elementsRef.current[String(dbId)]) {
            onSelectElement?.(String(dbId), elementsRef.current[String(dbId)])
          }
        })

        const handleClick = (ev) => {
          if (!pinModeRef.current || !localViewer) return
          const rect = hostRef.current.getBoundingClientRect()
          const x = ev.clientX - rect.left
          const y = ev.clientY - rect.top
          const hit = localViewer.clientToWorld(x, y, true)
          const pos = hit?.point || { x: 0, y: 0, z: 0 }
          const cam = localViewer.getState({ viewport: true })?.viewport
          onPlacePin?.({
            anchor_type: sourceType === 'dwg' ? 'sheet2d' : 'world3d',
            position: { x: Number(pos.x.toFixed(3)), y: Number(pos.y.toFixed(3)), z: Number((pos.z ?? 0).toFixed(3)) },
            db_id: hit?.dbId ?? null,
            viewable_guid: defaultViewableGuid || null,
            camera_state: cam || null,
          })
        }
        hostRef.current.addEventListener('click', handleClick)
        localViewer.__cleanupClick = () => hostRef.current?.removeEventListener('click', handleClick)

        await new Promise((resolve, reject) => {
          Viewing.Document.load(
            `urn:${urn}`,
            (doc) => {
              const root = doc.getRoot()
              let node = defaultViewableGuid ? root.findByGuid(defaultViewableGuid) : null
              if (!node) {
                node =
                  root.getDefaultGeometry() ||
                  root.search({ type: 'geometry', role: sourceType === 'dwg' ? '2d' : '3d' })[0]
              }
              if (!node) {
                reject(new Error('Không tìm thấy góc nhìn hiển thị trong file đã dịch.'))
                return
              }
              localViewer.loadDocumentNode(doc, node).then(() => {
                setLoading(false)
                projectPins()
                resolve()
              }, reject)
            },
            (_code, msg) => reject(new Error(msg || 'Không tải được tài liệu từ Autodesk.')),
          )
        })
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Không khởi tạo được trình xem 3D/2D.')
          setLoading(false)
        }
      }
    }

    init()
    return () => {
      cancelled = true
      if (viewerRef.current) {
        viewerRef.current.__cleanupClick?.()
        viewerRef.current.finish()
        viewerRef.current = null
      }
    }
  }, [urn, defaultViewableGuid, sourceType])

  // Isolate stage elements when stage filter changes
  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || loading) return
    if (selectedStage === 'all') {
      viewer.isolate([])
      viewer.showAll()
      return
    }
    const dbIds = Object.entries(elements)
      .filter(([, meta]) => meta.stage_id === selectedStage)
      .map(([id]) => Number(id))
      .filter((n) => !Number.isNaN(n))
    if (dbIds.length) viewer.isolate(dbIds)
  }, [selectedStage, elements, loading])

  // Re-project pins whenever comments list changes
  useEffect(() => {
    projectPins()
  }, [comments, activeCommentId])

  // Reset camera
  useEffect(() => {
    if (resetTick > 0 && viewerRef.current) {
      viewerRef.current.isolate([])
      viewerRef.current.fitToView()
    }
  }, [resetTick])

  // Focus camera to a selected comment pin
  useEffect(() => {
    const viewer = viewerRef.current
    if (!focusComment || !viewer) return
    if (focusComment.anchor?.camera_state) {
      viewer.restoreState({ viewport: focusComment.anchor.camera_state })
    } else if (focusComment.anchor?.db_id) {
      viewer.fitToView([focusComment.anchor.db_id])
    }
  }, [focusComment])

  return (
    <div
      className={`relative w-full h-full min-h-[380px] sm:min-h-[460px] rounded-xl border border-slate-200 bg-slate-100 overflow-hidden ${
        pinMode ? 'cursor-crosshair ring-2 ring-blue-400/70' : ''
      }`}
    >
      <div ref={hostRef} className="w-full h-full min-h-[380px]" />

      {pinMode && !loading && !error && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-medium shadow-md pointer-events-none">
          Nhấp lên mô hình để gắn ghi chú
        </div>
      )}

      {!loading &&
        !error &&
        pinCoords.map(({ comment, idx, x, y }) => {
          const isActive = comment.id === activeCommentId
          const isResolved = comment.status === 'resolved'
          const bg = isResolved ? '#64748b' : STAGE_META[comment.stage_id]?.color || '#2563eb'
          return (
            <button
              key={comment.id}
              type="button"
              style={{ left: x, top: y, backgroundColor: bg }}
              onClick={() => onSelectComment?.(comment)}
              title={`${comment.author_label}: ${comment.body}`}
              className={`absolute z-20 -translate-x-1/2 -translate-y-full w-7 h-7 rounded-full text-white text-xs font-bold shadow border-2 border-white ${
                isActive ? 'scale-125 ring-2 ring-blue-500' : ''
              }`}
            >
              {idx + 1}
            </button>
          )
        })}

      {loading && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-50/90 text-slate-600 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          <span className="text-sm font-medium">Đang mở mô hình từ Autodesk…</span>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-rose-50/95 p-6 text-center gap-2">
          <AlertTriangle className="w-7 h-7 text-rose-600" />
          <p className="text-sm font-semibold text-rose-800">Không hiển thị được mô hình</p>
          <p className="text-xs text-rose-700 max-w-sm">{error}</p>
        </div>
      )}
    </div>
  )
}
