import { Component, useEffect, useRef, useState } from 'react'
import { Loader2, AlertTriangle } from 'lucide-react'
import { api } from '../../services/api.js'
import { STAGE_META } from '../../utils/format.js'

const APS_CSS = 'https://developer.api.autodesk.com/modelderivative/v2/viewers/7.*/style.min.css'
const APS_JS = 'https://developer.api.autodesk.com/modelderivative/v2/viewers/7.*/viewer3D.min.js'

let sdkPromise = null
let initPromise = null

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
    script.onerror = () => {
      sdkPromise = null
      reject(new Error('Không tải được thư viện Autodesk Viewer từ CDN.'))
    }
    document.head.appendChild(script)
  })
  return sdkPromise
}

function initApsViewer(Viewing) {
  if (initPromise) return initPromise
  initPromise = new Promise((resolve, reject) => {
    Viewing.Initializer(
      {
        env: 'AutodeskProduction2',
        api: 'streamingV2',
        getAccessToken: async (onSuccess) => {
          try {
            const data = await api.getApsToken()
            onSuccess(data.access_token, data.expires_in)
          } catch (e) {
            initPromise = null
            reject(e)
          }
        },
      },
      () => resolve(Viewing),
    )
  })
  return initPromise
}

function resolveGeometryNode(root, defaultViewableGuid, sourceType) {
  let node = defaultViewableGuid ? root.findByGuid(defaultViewableGuid) : null
  // Model Derivative /metadata trả về guid của node con (type: "resource", vd primaryGraphics.f2d).
  // Autodesk Viewer loadDocumentNode() bắt buộc phải nhận node cha có type === "geometry".
  if (node && node.data?.type !== 'geometry') {
    let cur = node.parent
    while (cur && cur.data?.type !== 'geometry') cur = cur.parent
    node = cur || null
  }
  if (!node) {
    const wantRole = sourceType === 'dwg' ? '2d' : '3d'
    node =
      root.search({ type: 'geometry', role: wantRole })[0] ||
      root.getDefaultGeometry() ||
      root.search({ type: 'geometry' })[0]
  }
  return node
}

class ViewerErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null })
    }
  }
  render() {
    if (this.state.error) {
      return (
        <div className="w-full h-full min-h-[380px] rounded-xl border border-rose-200 bg-rose-50 flex flex-col items-center justify-center p-6 text-center gap-2">
          <AlertTriangle className="w-7 h-7 text-rose-600" />
          <p className="text-sm font-semibold text-rose-800">Không hiển thị được mô hình</p>
          <p className="text-xs text-rose-700 max-w-sm">
            {this.state.error?.message || 'Trình xem Autodesk gặp sự cố khi mở bản vẽ.'}
          </p>
        </div>
      )
    }
    return this.props.children
  }
}

/**
 * Hiển thị mô hình 3D (.rvt) hoặc bản vẽ 2D (.dwg) qua Autodesk Platform Services Viewer SDK v7.
 */
function ApsViewerInner({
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
    if (!viewer || !viewer.model) return
    const THREE = window.THREE
    if (!THREE) return
    try {
      const next = commentsRef.current
        .filter((c) => c.anchor?.anchor_type === 'world3d' || c.anchor?.anchor_type === 'sheet2d')
        .map((c, idx) => {
          const p = c.anchor.position
          if (p?.x === undefined || p?.y === undefined) return null
          const pt = viewer.worldToClient(new THREE.Vector3(p.x, p.y, p.z ?? 0))
          return { comment: c, idx, x: pt.x, y: pt.y }
        })
        .filter(Boolean)
      setPinCoords(next)
    } catch {
      // Viewer may still be tearing down
    }
  }

  useEffect(() => {
    let cancelled = false
    let localViewer = null

    async function init() {
      if (!urn || !hostRef.current) return
      setLoading(true)
      setError(null)
      setPinCoords([])
      try {
        const Viewing = await loadApsSdk()
        if (cancelled) return

        await initApsViewer(Viewing)
        if (cancelled || !hostRef.current) return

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
          if (!pinModeRef.current || !localViewer || !localViewer.model || !hostRef.current) return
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
        const hostEl = hostRef.current
        hostEl.addEventListener('click', handleClick)
        localViewer.__cleanupClick = () => hostEl.removeEventListener('click', handleClick)

        await new Promise((resolve, reject) => {
          Viewing.Document.load(
            `urn:${urn}`,
            (doc) => {
              if (cancelled || !viewerRef.current) {
                resolve()
                return
              }
              const root = doc.getRoot()
              const node = resolveGeometryNode(root, defaultViewableGuid, sourceType)
              if (!node) {
                reject(new Error('Không tìm thấy góc nhìn hiển thị trong file đã dịch.'))
                return
              }
              localViewer.loadDocumentNode(doc, node).then(
                () => {
                  if (!cancelled) {
                    setLoading(false)
                    projectPins()
                  }
                  resolve()
                },
                (err) => reject(new Error(err?.message || 'Autodesk không mở được bản vẽ này.')),
              )
            },
            (_code, msg) => reject(new Error(msg || 'Không tải được tài liệu từ Autodesk.')),
          )
        })
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Không khởi tạo được trình xem 3D/2D.')
          setLoading(false)
        }
      }
    }

    init()
    return () => {
      cancelled = true
      if (localViewer) {
        try {
          localViewer.__cleanupClick?.()
          localViewer.finish()
        } catch {
          // Safe teardown if Autodesk Viewer failed mid-init
        }
      }
      if (viewerRef.current === localViewer) {
        viewerRef.current = null
      }
    }
  }, [urn, defaultViewableGuid, sourceType])

  // Isolate stage elements when stage filter changes
  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || !viewer.model || loading) return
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
    if (resetTick > 0 && viewerRef.current?.model) {
      viewerRef.current.isolate([])
      viewerRef.current.fitToView()
    }
  }, [resetTick])

  // Focus camera to a selected comment pin
  useEffect(() => {
    const viewer = viewerRef.current
    if (!focusComment || !viewer?.model) return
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

export function ApsViewer(props) {
  return (
    <ViewerErrorBoundary resetKey={`${props.urn}-${props.defaultViewableGuid}`}>
      <ApsViewerInner {...props} />
    </ViewerErrorBoundary>
  )
}
