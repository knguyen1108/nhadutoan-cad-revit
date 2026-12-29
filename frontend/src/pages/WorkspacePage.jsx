import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  FlaskConical,
  GitCompareArrows,
  Download,
  Printer,
  FileSpreadsheet,
  MapPin,
  RotateCcw,
  Settings2,
  Loader2,
  AlertTriangle,
  Pencil,
  Ruler,
} from 'lucide-react'
import { api } from '../services/api.js'
import {
  STAGE_ORDER,
  STAGE_META,
  TIERS,
  labelFor,
  formatMoneyShort,
  formatPerM2,
  formatWeeks,
  formatDeltaMoney,
  formatDeltaWeeks,
  sourceBadgeInfo,
  confidenceInfo,
} from '../utils/format.js'
import { Badge, DeltaChip } from '../components/common/Badge.jsx'
import { SampleHouseSvg } from '../components/viewer/SampleHouseSvg.jsx'
import { ApsViewer } from '../components/viewer/ApsViewer.jsx'
import { CostTab } from '../components/summary/CostTab.jsx'
import { MaterialTab } from '../components/summary/MaterialTab.jsx'
import { TimelineTab } from '../components/summary/TimelineTab.jsx'
import { CommentsTab } from '../components/summary/CommentsTab.jsx'
import { WhatIfDrawer } from '../components/scenarios/WhatIfDrawer.jsx'
import { CompareModal } from '../components/scenarios/CompareModal.jsx'
import { DwgGuidedForm } from '../components/dwg/DwgGuidedForm.jsx'
import { BaselineSpecsModal } from '../components/common/BaselineSpecsModal.jsx'
import { PrintReport } from '../components/common/PrintReport.jsx'

export function WorkspacePage({ projectId, onBack, onToast }) {
  const [project, setProject] = useState(null)
  const [statusInfo, setStatusInfo] = useState(null)
  const [elements, setElements] = useState({})
  const [scenarios, setScenarios] = useState([])
  const [selectedScenarioId, setSelectedScenarioId] = useState('baseline')
  const [estimate, setEstimate] = useState(null)
  const [comments, setComments] = useState([])
  const [commentFilter, setCommentFilter] = useState('all')

  const [selectedStage, setSelectedStage] = useState('all')
  const [selectedElement, setSelectedElement] = useState(null) // { id, label, metric, stage_id }
  const [activeTab, setActiveTab] = useState('cost')
  const [pinMode, setPinMode] = useState(false)
  const [pendingPin, setPendingPin] = useState(null)
  const [activeCommentId, setActiveCommentId] = useState(null)
  const [focusComment, setFocusComment] = useState(null)
  const [resetTick, setResetTick] = useState(0)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showWhatIf, setShowWhatIf] = useState(false)
  const [editingScenario, setEditingScenario] = useState(null)
  const [showCompare, setShowCompare] = useState(false)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const [showDwgForm, setShowDwgForm] = useState(false)
  const [showBaselineModal, setShowBaselineModal] = useState(false)

  const loadReadyData = async (proj, scenId = 'baseline') => {
    const [elRes, scList, est, cmtList] = await Promise.all([
      api.getElements(proj.id),
      api.listScenarios(proj.id),
      api.getEstimate(proj.id, scenId),
      api.listComments(proj.id, commentFilter),
    ])
    setElements(elRes.elements || {})
    setScenarios(scList)
    setEstimate(est)
    setComments(cmtList)
  }

  const loadProject = async (scenId = selectedScenarioId) => {
    try {
      const p = await api.getProject(projectId)
      setProject(p)
      if (p.status === 'ready') {
        await loadReadyData(p, scenId)
      } else if (p.status === 'needs_dwg_inputs') {
        const elRes = await api.getElements(p.id).catch(() => ({ elements: {} }))
        setElements(elRes.elements || {})
        setShowDwgForm(true)
      } else if (p.status === 'uploading' || p.status === 'translating') {
        const st = await api.getStatus(p.id)
        setStatusInfo(st)
      }
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setLoading(true)
    setSelectedScenarioId('baseline')
    setSelectedStage('all')
    setSelectedElement(null)
    loadProject('baseline')
  }, [projectId])

  // Poll translation progress while busy
  useEffect(() => {
    if (!project || (project.status !== 'uploading' && project.status !== 'translating')) return
    const timer = setInterval(async () => {
      try {
        const st = await api.getStatus(projectId)
        setStatusInfo(st)
        if (st.status === 'ready' || st.status === 'needs_dwg_inputs' || st.status === 'error') {
          await loadProject('baseline')
        }
      } catch (err) {
        onToast(err.message, 'error')
      }
    }, 3000)
    return () => clearInterval(timer)
  }, [project?.status, projectId])

  // Refresh comments when filter changes
  useEffect(() => {
    if (!project || project.status !== 'ready') return
    api.listComments(projectId, commentFilter).then(setComments).catch(() => {})
  }, [commentFilter])

  const handleSelectScenario = async (sid) => {
    setSelectedScenarioId(sid)
    try {
      const est = await api.getEstimate(projectId, sid)
      setEstimate(est)
    } catch (err) {
      onToast(err.message, 'error')
    }
  }

  const refreshScenariosAndEstimate = async (sid) => {
    const [scList, est] = await Promise.all([
      api.listScenarios(projectId),
      api.getEstimate(projectId, sid),
    ])
    setScenarios(scList)
    setEstimate(est)
  }

  const handleEditMaterial = async (key, unitPrice, wastagePct, updatedBy) => {
    setSaving(true)
    try {
      if (estimate.is_baseline) {
        await api.saveOverrides(projectId, {
          updated_by_label: updatedBy,
          material_overrides: [{ key, unit_price: unitPrice, wastage_pct: wastagePct }],
        })
      } else {
        const assumptions = {
          ...(estimate.assumptions || {}),
          unit_price_overrides: { ...(estimate.assumptions?.unit_price_overrides || {}), [key]: unitPrice },
          wastage_overrides: { ...(estimate.assumptions?.wastage_overrides || {}), [key]: wastagePct },
        }
        await api.updateScenario(projectId, estimate.scenario_id, { assumptions })
      }
      await refreshScenariosAndEstimate(selectedScenarioId)
      onToast('Đã cập nhật đơn giá & hao hụt.')
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleResetMaterial = async (key) => {
    setSaving(true)
    try {
      if (estimate.is_baseline) {
        await api.saveOverrides(projectId, {
          reset_keys: [`material:${key}`, `material_wastage:${key}`],
        })
      } else {
        const nextPrices = { ...(estimate.assumptions?.unit_price_overrides || {}) }
        const nextWastes = { ...(estimate.assumptions?.wastage_overrides || {}) }
        delete nextPrices[key]
        delete nextWastes[key]
        await api.updateScenario(projectId, estimate.scenario_id, {
          assumptions: {
            ...(estimate.assumptions || {}),
            unit_price_overrides: nextPrices,
            wastage_overrides: nextWastes,
          },
        })
      }
      await refreshScenariosAndEstimate(selectedScenarioId)
      onToast('Đã khôi phục giá mặc định.')
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleEditLabor = async (stageId, laborCost, updatedBy) => {
    setSaving(true)
    try {
      if (estimate.is_baseline) {
        await api.saveOverrides(projectId, {
          updated_by_label: updatedBy,
          stage_overrides: [{ stage_id: stageId, labor_cost: laborCost }],
        })
      } else {
        const rest = (estimate.assumptions?.stage_overrides || []).filter((s) => s.stage_id !== stageId)
        const existing = (estimate.assumptions?.stage_overrides || []).find((s) => s.stage_id === stageId) || { stage_id: stageId }
        await api.updateScenario(projectId, estimate.scenario_id, {
          assumptions: {
            ...(estimate.assumptions || {}),
            stage_overrides: [...rest, { ...existing, labor_cost: laborCost }],
          },
        })
      }
      await refreshScenariosAndEstimate(selectedScenarioId)
      onToast('Đã cập nhật tiền nhân công & máy.')
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleResetLabor = async (stageId) => {
    setSaving(true)
    try {
      if (estimate.is_baseline) {
        await api.saveOverrides(projectId, { reset_keys: [`stage_labor:${stageId}`] })
      } else {
        const list = (estimate.assumptions?.stage_overrides || [])
          .map((s) => (s.stage_id === stageId ? { ...s, labor_cost: null } : s))
          .filter((s) => s.duration_weeks != null || s.workers != null || s.labor_cost != null)
        await api.updateScenario(projectId, estimate.scenario_id, {
          assumptions: { ...(estimate.assumptions || {}), stage_overrides: list },
        })
      }
      await refreshScenariosAndEstimate(selectedScenarioId)
      onToast('Đã khôi phục tiền nhân công mặc định.')
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleEditStageSchedule = async (stageId, durationWeeks, workers) => {
    setSaving(true)
    try {
      if (estimate.is_baseline) {
        await api.saveOverrides(projectId, {
          updated_by_label: 'Nhà thầu',
          stage_overrides: [{ stage_id: stageId, duration_weeks: durationWeeks, workers }],
        })
      } else {
        const rest = (estimate.assumptions?.stage_overrides || []).filter((s) => s.stage_id !== stageId)
        const existing = (estimate.assumptions?.stage_overrides || []).find((s) => s.stage_id === stageId) || { stage_id: stageId }
        await api.updateScenario(projectId, estimate.scenario_id, {
          assumptions: {
            ...(estimate.assumptions || {}),
            stage_overrides: [...rest, { ...existing, duration_weeks: durationWeeks, workers }],
          },
        })
      }
      await refreshScenariosAndEstimate(selectedScenarioId)
      onToast('Đã cập nhật tiến độ (giữ nguyên tiền công khoán).')
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleResetStageSchedule = async (stageId) => {
    setSaving(true)
    try {
      if (estimate.is_baseline) {
        await api.saveOverrides(projectId, {
          reset_keys: [`stage_duration:${stageId}`, `stage_workers:${stageId}`],
        })
      } else {
        const list = (estimate.assumptions?.stage_overrides || [])
          .map((s) => (s.stage_id === stageId ? { ...s, duration_weeks: null, workers: null } : s))
          .filter((s) => s.duration_weeks != null || s.workers != null || s.labor_cost != null)
        await api.updateScenario(projectId, estimate.scenario_id, {
          assumptions: { ...(estimate.assumptions || {}), stage_overrides: list },
        })
      }
      await refreshScenariosAndEstimate(selectedScenarioId)
      onToast('Đã khôi phục tiến độ tự tính.')
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveScenario = async (payload, sid) => {
    setSaving(true)
    try {
      const saved = sid
        ? await api.updateScenario(projectId, sid, payload)
        : await api.createScenario(projectId, payload)
      setShowWhatIf(false)
      setEditingScenario(null)
      setSelectedScenarioId(saved.scenario_id)
      await refreshScenariosAndEstimate(saved.scenario_id)
      onToast(sid ? 'Đã cập nhật phương án What-if.' : `Đã tạo phương án “${saved.scenario_name}”.`)
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteScenario = async (sid) => {
    try {
      await api.deleteScenario(projectId, sid)
      const nextSid = selectedScenarioId === sid ? 'baseline' : selectedScenarioId
      setSelectedScenarioId(nextSid)
      await refreshScenariosAndEstimate(nextSid)
      onToast('Đã xoá phương án.')
    } catch (err) {
      onToast(err.message, 'error')
    }
  }

  const handleSaveDwgInputs = async (inputs) => {
    setSaving(true)
    try {
      const updated = await api.saveDwgInputs(projectId, inputs)
      setProject(updated)
      setShowDwgForm(false)
      await loadReadyData(updated, selectedScenarioId)
      onToast('Đã lưu thông số bản vẽ 2D và tính xong dự toán.')
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveBaselineSpecs = async (specs) => {
    setSaving(true)
    try {
      const updated = await api.saveBaselineSpecs(projectId, specs)
      setProject(updated)
      setShowBaselineModal(false)
      await refreshScenariosAndEstimate(selectedScenarioId)
      onToast('Đã cập nhật thông số mặc định của bản gốc.')
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleRetry = async () => {
    try {
      await api.retryProject(projectId)
      await loadProject('baseline')
      onToast('Đang gửi lại yêu cầu dịch file…', 'info')
    } catch (err) {
      onToast(err.message, 'error')
    }
  }

  const handlePlacePin = (pin) => {
    setPinMode(false)
    setPendingPin(pin)
    setActiveTab('comments')
  }

  const handleCreateComment = async (payload) => {
    setSaving(true)
    try {
      const created = await api.createComment(projectId, payload)
      setPendingPin(null)
      const list = await api.listComments(projectId, commentFilter)
      setComments(list)
      setActiveCommentId(created.id)
      onToast('Đã lưu ghi chú lên mô hình.')
    } catch (err) {
      onToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleCommentStatus = async (comment) => {
    try {
      await api.updateComment(projectId, comment.id, {
        status: comment.status === 'resolved' ? 'open' : 'resolved',
      })
      const list = await api.listComments(projectId, commentFilter)
      setComments(list)
    } catch (err) {
      onToast(err.message, 'error')
    }
  }

  const handleDeleteComment = async (cid) => {
    try {
      await api.deleteComment(projectId, cid)
      setComments((prev) => prev.filter((c) => c.id !== cid))
      if (activeCommentId === cid) setActiveCommentId(null)
      onToast('Đã xoá ghi chú.')
    } catch (err) {
      onToast(err.message, 'error')
    }
  }

  const handleSelectElement = (id, info) => {
    setSelectedElement({ id, ...info })
    if (info.stage_id) {
      setSelectedStage(info.stage_id)
    }
  }

  const handleSelectComment = (c) => {
    setActiveCommentId(c.id)
    setFocusComment({ ...c, _t: Date.now() })
    setActiveTab('comments')
    if (c.stage_id) setSelectedStage(c.stage_id)
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-2 text-slate-600">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        <span className="text-sm font-medium">Đang mở dự án…</span>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3 p-6 text-center">
        <AlertTriangle className="w-8 h-8 text-rose-500" />
        <p className="font-semibold text-slate-800">Không tìm thấy dự án này.</p>
        <button onClick={onBack} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">
          Quay lại Trang chủ
        </button>
      </div>
    )
  }

  const srcBadge = sourceBadgeInfo(project.source_type)
  const activeStageObj =
    selectedStage !== 'all' && estimate ? estimate.stages.find((s) => s.id === selectedStage) : null
  const currentScenarioSummary = scenarios.find((s) => s.id === selectedScenarioId)

  return (
    <>
      <div className="min-h-screen bg-slate-50 flex flex-col no-print">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
          <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onBack}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 shrink-0"
                title="Về trang chủ"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-bold text-sm sm:text-base text-slate-900 truncate max-w-[240px] sm:max-w-[360px]">
                    {project.name}
                  </h1>
                  <Badge className={srcBadge.cls}>{srcBadge.label}</Badge>
                </div>
                {estimate && (
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                    <span>{estimate.area_m2} m² sàn</span>
                    <span>·</span>
                    <span>Gói {labelFor(TIERS, estimate.tier)}</span>
                    <button
                      type="button"
                      onClick={() =>
                        project.source_type === 'dwg' ? setShowDwgForm(true) : setShowBaselineModal(true)
                      }
                      className="text-blue-600 hover:underline inline-flex items-center gap-0.5 ml-1"
                    >
                      {project.source_type === 'dwg' ? <Ruler className="w-3 h-3" /> : <Settings2 className="w-3 h-3" />}
                      Sửa thông số gốc
                    </button>
                  </div>
                )}
              </div>
            </div>

            {project.status === 'ready' && estimate && (
              <div className="flex flex-wrap items-center gap-2">
                {/* Scenario dropdown */}
                <div className="flex items-center gap-1">
                  <select
                    value={selectedScenarioId}
                    onChange={(e) => handleSelectScenario(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 max-w-[180px]"
                  >
                    {scenarios.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.name}{sc.is_baseline ? ' (Gốc)' : ''}
                      </option>
                    ))}
                  </select>
                  {!estimate.is_baseline && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingScenario(currentScenarioSummary || { id: estimate.scenario_id, name: estimate.scenario_name, assumptions: estimate.assumptions })
                        setShowWhatIf(true)
                      }}
                      className="p-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-600"
                      title="Sửa phương án What-if đang xem"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingScenario(null)
                    setShowWhatIf(true)
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 text-xs font-semibold hover:bg-violet-100"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  Thử thay đổi
                </button>

                {scenarios.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowCompare(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50"
                  >
                    <GitCompareArrows className="w-3.5 h-3.5" />
                    So sánh
                  </button>
                )}

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowExportMenu((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Xuất báo giá
                  </button>
                  {showExportMenu && (
                    <div
                      onMouseLeave={() => setShowExportMenu(false)}
                      className="absolute right-0 mt-1.5 w-44 rounded-xl bg-white border border-slate-200 shadow-lg py-1 z-40 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setShowExportMenu(false)
                          window.print()
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-50 text-slate-700"
                      >
                        <Printer className="w-3.5 h-3.5 text-slate-500" />
                        In / Lưu PDF
                      </button>
                      <a
                        href={api.exportCsvUrl(projectId, selectedScenarioId)}
                        onClick={() => setShowExportMenu(false)}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-50 text-slate-700"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                        Tải bảng CSV (Excel)
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Translating / Error States */}
        {(project.status === 'uploading' || project.status === 'translating') && (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-sm p-8 text-center space-y-4">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {statusInfo?.step_label || 'Đang xử lý file trên Autodesk…'}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  File Revit lớn có thể mất 1–3 phút để dựng mô hình 3D lần đầu. Những lần mở sau sẽ vào ngay!
                </p>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(8, statusInfo?.progress_pct || 10)}%` }}
                />
              </div>
              <div className="text-xs font-medium text-slate-600 tabular-nums">
                {statusInfo?.progress_pct ?? 10}%
              </div>
            </div>
          </div>
        )}

        {project.status === 'error' && (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="w-full max-w-md rounded-2xl bg-white border border-rose-200 shadow-sm p-8 text-center space-y-4">
              <AlertTriangle className="w-9 h-9 text-rose-500 mx-auto" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Chưa xử lý xong file này</h2>
                <p className="text-xs text-rose-700 mt-1.5">
                  {project.error_message || 'Có lỗi khi dịch file trên Autodesk.'}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Thử lại
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Về trang chủ
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MAIN WORKSPACE: Layout A (2 columns side-by-side) */}
        {(project.status === 'ready' || project.status === 'needs_dwg_inputs') && (
          <main className="flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-5 py-4 grid gap-4 lg:grid-cols-12 items-start">
            {/* LEFT COLUMN: Viewer (~58% desktop) */}
            <section className="lg:col-span-7 flex flex-col gap-3 min-w-0 lg:sticky lg:top-[76px]">
              {/* Viewer Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStage('all')
                      setSelectedElement(null)
                    }}
                    className={`px-2.5 py-1 rounded-full border font-medium transition-colors ${
                      selectedStage === 'all'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Toàn bộ
                  </button>
                  {STAGE_ORDER.map((sid) => {
                    const m = STAGE_META[sid]
                    const active = selectedStage === sid
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => {
                          setSelectedStage(active ? 'all' : sid)
                          setSelectedElement(null)
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-medium transition-colors ${
                          active
                            ? `${m.bgSoft} ${m.text} ${m.border} ring-1 ${m.ring}`
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${m.dot}`} />
                        {m.short}
                      </button>
                    )
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPinMode((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                      pinMode
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    {pinMode ? 'Đang ghim…' : 'Ghim ghi chú'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStage('all')
                      setSelectedElement(null)
                      setPinMode(false)
                      setResetTick((t) => t + 1)
                    }}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                    title="Khôi phục góc nhìn"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Viewer Surface */}
              <div className="relative h-[420px] lg:h-[calc(100vh-200px)] min-h-[380px]">
                {project.source_type === 'sample' ? (
                  <SampleHouseSvg
                    elements={elements}
                    roofType={estimate?.assumptions?.roof_type || project.baseline_specs?.roof_type || 'betong'}
                    selectedStage={selectedStage}
                    selectedElementId={selectedElement?.id}
                    comments={comments}
                    activeCommentId={activeCommentId}
                    pinMode={pinMode}
                    onSelectElement={handleSelectElement}
                    onPlacePin={handlePlacePin}
                    onSelectComment={handleSelectComment}
                  />
                ) : (
                  <ApsViewer
                    urn={project.urn}
                    sourceType={project.source_type}
                    defaultViewableGuid={project.default_viewable_guid}
                    elements={elements}
                    selectedStage={selectedStage}
                    comments={comments}
                    activeCommentId={activeCommentId}
                    focusComment={focusComment}
                    resetTick={resetTick}
                    pinMode={pinMode}
                    onSelectElement={handleSelectElement}
                    onPlacePin={handlePlacePin}
                    onSelectComment={handleSelectComment}
                  />
                )}
              </div>

              {/* Bottom status strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-600">
                <div>
                  {selectedElement ? (
                    <span>
                      Đang chọn: <strong className="text-slate-900">{selectedElement.label}</strong>
                      {selectedElement.metric ? ` · ${selectedElement.metric}` : ''} · Thuộc{' '}
                      <strong className={STAGE_META[selectedElement.stage_id]?.text}>
                        {STAGE_META[selectedElement.stage_id]?.label}
                      </strong>
                    </span>
                  ) : selectedStage !== 'all' ? (
                    <span>
                      Đang lọc: <strong className={STAGE_META[selectedStage]?.text}>{STAGE_META[selectedStage]?.label}</strong>
                    </span>
                  ) : (
                    <span>Đang xem toàn bộ ngôi nhà · Bấm từng phần để đối chiếu chi phí &amp; vật liệu</span>
                  )}
                </div>
                {estimate?.confidence && (
                  <Badge className={confidenceInfo(estimate.confidence).cls}>
                    {confidenceInfo(estimate.confidence).label}
                  </Badge>
                )}
              </div>
            </section>

            {/* RIGHT COLUMN: Summary KPIs + 4 Tabs (~42% desktop) */}
            <section className="lg:col-span-5 flex flex-col gap-3 min-w-0">
              {project.status === 'needs_dwg_inputs' || !estimate ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
                  <Ruler className="w-7 h-7 text-amber-600 mx-auto" />
                  <h2 className="font-bold text-slate-900">Cần bổ sung vài thông số bản vẽ 2D</h2>
                  <p className="text-xs text-slate-600">
                    Bản vẽ .dwg đã hiển thị xong bên trái. Hãy nhập nhanh số tầng, diện tích và loại móng để xem dự toán.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowDwgForm(true)}
                    className="px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
                  >
                    Mở bảng thông số
                  </button>
                </div>
              ) : (
                <>
                  {/* KPI Cards */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                      <div className="text-xs font-medium text-slate-500">
                        {activeStageObj ? activeStageObj.name : 'Tổng dự toán'}
                      </div>
                      <div className="flex items-baseline flex-wrap gap-1.5 mt-1">
                        <span className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
                          {formatMoneyShort(
                            activeStageObj ? activeStageObj.effective_cost : estimate.kpis.total_cost,
                          )}
                        </span>
                        {!activeStageObj && estimate.kpis.total_cost_delta !== 0 && (
                          <DeltaChip
                            value={estimate.kpis.total_cost_delta}
                            text={formatDeltaMoney(estimate.kpis.total_cost_delta)}
                          />
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                        {activeStageObj
                          ? `${activeStageObj.cost_pct}% tổng chi phí ngôi nhà`
                          : `≈ ${formatPerM2(estimate.kpis.cost_per_m2)} · ${estimate.scenario_name}`}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                      <div className="text-xs font-medium text-slate-500">Thời gian thi công</div>
                      <div className="flex items-baseline flex-wrap gap-1.5 mt-1">
                        <span className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
                          {formatWeeks(
                            activeStageObj
                              ? activeStageObj.effective_duration_weeks
                              : estimate.kpis.total_weeks,
                          )}
                        </span>
                        {!activeStageObj && estimate.kpis.total_weeks_delta !== 0 && (
                          <DeltaChip
                            value={estimate.kpis.total_weeks_delta}
                            text={formatDeltaWeeks(estimate.kpis.total_weeks_delta)}
                          />
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        {activeStageObj
                          ? `Bắt đầu tuần ${activeStageObj.start_week} · ${activeStageObj.effective_workers} thợ`
                          : `Trung bình ${estimate.kpis.avg_workers} thợ/ngày`}
                      </div>
                    </div>
                  </div>

                  {/* What-if highlights banner when viewing a scenario */}
                  {!estimate.is_baseline && estimate.material_highlights?.length > 0 && (
                    <div className="rounded-xl bg-violet-50 border border-violet-200 px-3.5 py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2 font-semibold text-violet-900 mb-1">
                        <span>Đang xem phương án: {estimate.scenario_name}</span>
                        <button
                          type="button"
                          onClick={() => handleSelectScenario('baseline')}
                          className="text-[11px] font-medium text-violet-700 hover:underline"
                        >
                          Về bản gốc
                        </button>
                      </div>
                      <div className="text-violet-800 space-y-0.5">
                        {estimate.material_highlights.slice(0, 2).map((h) => (
                          <div key={h.key}>• {h.summary}</div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tabs */}
                  <div className="flex border-b border-slate-200 bg-white rounded-t-xl px-2 pt-1 overflow-x-auto whitespace-nowrap">
                    {[
                      { id: 'cost', label: 'Chi phí' },
                      { id: 'material', label: 'Vật liệu' },
                      { id: 'timeline', label: 'Tiến độ' },
                      { id: 'comments', label: `Ghi chú (${comments.length})` },
                    ].map((tab) => {
                      const active = activeTab === tab.id
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                            active
                              ? 'border-blue-600 text-blue-700'
                              : 'border-transparent text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {tab.label}
                        </button>
                      )
                    })}
                  </div>

                  {/* Tab content */}
                  <div className="pb-6">
                    {activeTab === 'cost' && (
                      <CostTab
                        estimate={estimate}
                        selectedStage={selectedStage}
                        onSelectStage={(sid) => {
                          setSelectedStage(sid)
                          setSelectedElement(null)
                        }}
                        onEditLabor={handleEditLabor}
                        onResetLabor={handleResetLabor}
                        saving={saving}
                      />
                    )}
                    {activeTab === 'material' && (
                      <MaterialTab
                        estimate={estimate}
                        selectedStage={selectedStage}
                        onEditMaterial={handleEditMaterial}
                        onResetMaterial={handleResetMaterial}
                        saving={saving}
                      />
                    )}
                    {activeTab === 'timeline' && (
                      <TimelineTab
                        estimate={estimate}
                        selectedStage={selectedStage}
                        onSelectStage={(sid) => {
                          setSelectedStage(sid)
                          setSelectedElement(null)
                        }}
                        onEditStageSchedule={handleEditStageSchedule}
                        onResetStageSchedule={handleResetStageSchedule}
                        saving={saving}
                      />
                    )}
                    {activeTab === 'comments' && (
                      <CommentsTab
                        comments={comments}
                        filterStatus={commentFilter}
                        onFilterStatus={setCommentFilter}
                        activeCommentId={activeCommentId}
                        onSelectComment={handleSelectComment}
                        pendingPin={pendingPin}
                        onCancelPendingPin={() => setPendingPin(null)}
                        onCreateComment={handleCreateComment}
                        onToggleStatus={handleToggleCommentStatus}
                        onDeleteComment={handleDeleteComment}
                        onStartPinMode={() => setPinMode(true)}
                        saving={saving}
                      />
                    )}
                  </div>
                </>
              )}
            </section>
          </main>
        )}
      </div>

      {/* Modals & Drawers */}
      {showWhatIf && estimate && (
        <WhatIfDrawer
          baselineSpecs={project.baseline_specs}
          editingScenario={editingScenario}
          saving={saving}
          onSave={handleSaveScenario}
          onClose={() => {
            setShowWhatIf(false)
            setEditingScenario(null)
          }}
        />
      )}

      {showCompare && (
        <CompareModal
          scenarios={scenarios}
          activeEstimate={estimate}
          onSelectScenario={handleSelectScenario}
          onDeleteScenario={handleDeleteScenario}
          onClose={() => setShowCompare(false)}
        />
      )}

      {showDwgForm && (
        <DwgGuidedForm
          initialValues={project.dwg_inputs}
          saving={saving}
          onSubmit={handleSaveDwgInputs}
          onCancel={project.status === 'ready' ? () => setShowDwgForm(false) : null}
        />
      )}

      {showBaselineModal && (
        <BaselineSpecsModal
          specs={project.baseline_specs}
          saving={saving}
          onSave={handleSaveBaselineSpecs}
          onClose={() => setShowBaselineModal(false)}
        />
      )}

      {/* Printable PDF Report */}
      <PrintReport project={project} estimate={estimate} />
    </>
  )
}
