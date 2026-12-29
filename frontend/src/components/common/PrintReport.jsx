import { formatMoneyFull, formatMoneyShort, formatPerM2, formatWeeks, formatNumber, formatDate, labelFor, TIERS } from '../../utils/format.js'

export function PrintReport({ project, estimate }) {
  if (!project || !estimate) return null

  return (
    <div className="print-only p-8 text-slate-900 bg-white">
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-500">Báo giá dự toán tham khảo · NhaDuToan</div>
          <h1 className="text-2xl font-bold mt-1">{project.name}</h1>
          <div className="text-sm text-slate-600 mt-1">
            Phương án: <strong>{estimate.scenario_name}</strong> · Gói hoàn thiện:{' '}
            <strong>{labelFor(TIERS, estimate.tier)}</strong> · Tổng diện tích sàn:{' '}
            <strong>{formatNumber(estimate.area_m2)} m²</strong>
          </div>
        </div>
        <div className="text-right text-xs text-slate-500">
          Ngày xuất: {formatDate(new Date().toISOString())}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 my-6">
        <div className="p-3 border border-slate-300 rounded">
          <div className="text-xs text-slate-500">Tổng dự toán</div>
          <div className="text-xl font-bold">{formatMoneyShort(estimate.kpis.total_cost)}</div>
          <div className="text-xs text-slate-600">{formatMoneyFull(estimate.kpis.total_cost)}</div>
        </div>
        <div className="p-3 border border-slate-300 rounded">
          <div className="text-xs text-slate-500">Đơn giá trung bình</div>
          <div className="text-xl font-bold">{formatPerM2(estimate.kpis.cost_per_m2)}</div>
        </div>
        <div className="p-3 border border-slate-300 rounded">
          <div className="text-xs text-slate-500">Thời gian thi công</div>
          <div className="text-xl font-bold">{formatWeeks(estimate.kpis.total_weeks)}</div>
          <div className="text-xs text-slate-600">Trung bình {estimate.kpis.avg_workers} thợ/ngày</div>
        </div>
      </div>

      <h2 className="text-base font-bold mb-2">1. Tổng hợp theo giai đoạn</h2>
      <table className="w-full text-xs border-collapse mb-6">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 p-2 text-left">Giai đoạn</th>
            <th className="border border-slate-300 p-2 text-right">Vật liệu</th>
            <th className="border border-slate-300 p-2 text-right">Nhân công &amp; máy</th>
            <th className="border border-slate-300 p-2 text-right">Tổng (VNĐ)</th>
            <th className="border border-slate-300 p-2 text-center">Tỷ trọng</th>
            <th className="border border-slate-300 p-2 text-center">Thời gian</th>
          </tr>
        </thead>
        <tbody>
          {estimate.stages.map((s) => (
            <tr key={s.id}>
              <td className="border border-slate-300 p-2 font-medium">{s.name}</td>
              <td className="border border-slate-300 p-2 text-right tabular-nums">{formatMoneyFull(s.materials_cost)}</td>
              <td className="border border-slate-300 p-2 text-right tabular-nums">{formatMoneyFull(s.effective_labor_cost)}</td>
              <td className="border border-slate-300 p-2 text-right font-semibold tabular-nums">{formatMoneyFull(s.effective_cost)}</td>
              <td className="border border-slate-300 p-2 text-center">{s.cost_pct}%</td>
              <td className="border border-slate-300 p-2 text-center">
                {formatWeeks(s.effective_duration_weeks)} (T{s.start_week})
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="text-base font-bold mb-2">2. Chi tiết vật liệu cần mua (đã tính hao hụt)</h2>
      <table className="w-full text-xs border-collapse mb-6">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 p-2 text-left">Giai đoạn</th>
            <th className="border border-slate-300 p-2 text-left">Vật liệu</th>
            <th className="border border-slate-300 p-2 text-right">Số lượng</th>
            <th className="border border-slate-300 p-2 text-right">Hao hụt</th>
            <th className="border border-slate-300 p-2 text-right">Đơn giá</th>
            <th className="border border-slate-300 p-2 text-right">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          {estimate.stages.flatMap((s) =>
            s.items.map((item) => (
              <tr key={`${s.id}-${item.key}`}>
                <td className="border border-slate-300 p-1.5">{s.name}</td>
                <td className="border border-slate-300 p-1.5">{item.name}</td>
                <td className="border border-slate-300 p-1.5 text-right tabular-nums">
                  {formatNumber(item.effective_qty)} {item.unit}
                </td>
                <td className="border border-slate-300 p-1.5 text-right">{item.wastage_pct}%</td>
                <td className="border border-slate-300 p-1.5 text-right tabular-nums">{formatMoneyFull(item.effective_unit_price)}</td>
                <td className="border border-slate-300 p-1.5 text-right font-medium tabular-nums">{formatMoneyFull(item.effective_total)}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>

      <div className="text-xs text-slate-500 border-t border-slate-200 pt-3 space-y-1">
        {(estimate.notes || []).map((n, i) => (
          <p key={i}>• {n}</p>
        ))}
      </div>
    </div>
  )
}
