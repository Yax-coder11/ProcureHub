/**
 * StatCard
 *
 * Premium statistics card. Includes dynamic SVG sparklines, trend pills,
 * and soft-colored semantic icon badges.
 */
function StatCard({ title, value, detail, icon, tone = 'primary' }) {
  // Dynamic mock sparkline based on card title
  const renderSparkline = () => {
    if (!title) return null
    const hash = title.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    const points = [
      12 + (hash % 10),
      18 + ((hash * 3) % 12),
      8 + ((hash * 7) % 18),
      22 - ((hash * 2) % 10),
      14 + ((hash * 5) % 14),
      25 - ((hash * 9) % 15)
    ]
    const path = `M 0 ${points[0]} L 16 ${points[1]} L 32 ${points[2]} L 48 ${points[3]} L 64 ${points[4]} L 80 ${points[5]}`
    const strokeColor = hash % 2 === 0 ? '#2563EB' : '#16A34A' // Blue vs Green
    return (
      <svg className="w-16 h-7 opacity-85 select-none pointer-events-none" viewBox="0 0 80 30" fill="none">
        <path d={path} stroke={strokeColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }

  // Dynamic trend pill
  const renderTrend = () => {
    if (!title) return null
    const hash = title.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    const isUp = hash % 2 === 0
    const percent = (4 + (hash % 12)).toFixed(1)
    if (isUp) {
      return (
        <span className="text-emerald-600 bg-emerald-50 border border-emerald-100 rounded px-1.5 py-0.5 text-[10px] font-semibold d-inline-flex align-items-center gap-0.5">
          <i className="bi bi-arrow-up-short" />
          {percent}%
        </span>
      )
    } else {
      return (
        <span className="text-red-600 bg-red-50 border border-red-100 rounded px-1.5 py-0.5 text-[10px] font-semibold d-inline-flex align-items-center gap-0.5">
          <i className="bi bi-arrow-down-short" />
          {percent}%
        </span>
      )
    }
  }

  // Soft-saturated icon backdrops
  const toneMap = {
    primary:   { bg: 'rgba(37, 99, 235, 0.08)', text: '#2563EB' },
    success:   { bg: 'rgba(34, 197, 94, 0.12)',  text: '#22C55E' },
    warning:   { bg: 'rgba(245, 158, 11, 0.12)', text: '#F59E0B' },
    danger:    { bg: 'rgba(239, 68, 68, 0.12)',  text: '#EF4444' },
    info:      { bg: 'rgba(139, 92, 246, 0.08)', text: '#8B5CF6' },
    secondary: { bg: 'rgba(100, 116, 139, 0.08)', text: '#64748B' },
  }

  const activeTone = toneMap[tone] || toneMap.secondary

  return (
    <div className="card h-100 bg-white">
      <div className="card-body d-flex flex-column justify-content-between gap-3">
        {/* Card Header Title Label & Soft Icon Badge */}
        <div className="d-flex justify-content-between align-items-center">
          <span 
            className="text-slate-500 font-bold uppercase tracking-wider text-[10px]"
            style={{ letterSpacing: '0.08em' }}
          >
            {title}
          </span>
          <div
            className="rounded-lg d-flex align-items-center justify-content-center flex-shrink-0"
            style={{ 
              width: '32px', 
              height: '32px', 
              fontSize: '1rem', 
              backgroundColor: activeTone.bg,
              color: activeTone.text
            }}
          >
            {icon}
          </div>
        </div>

        {/* Card Body - Metric Count, Sparkline SVG, & Trend Badge */}
        <div className="d-flex align-items-end justify-content-between mt-1">
          <div className="d-flex flex-column gap-1">
            <div className="text-slate-900 font-extrabold text-3xl tracking-tighter m-0 leading-none">
              {value ?? '—'}
            </div>
            <div className="mt-1">{renderTrend()}</div>
          </div>
          <div>{renderSparkline()}</div>
        </div>

        {/* Card Footer detail descriptor */}
        {detail ? (
          <div className="text-slate-400 text-xs font-medium mt-1">
            {detail}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default StatCard
