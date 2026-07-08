const colorMap = {
  primary: { bg: '#dbeafe', color: '#1a56db' },
  success: { bg: '#d1fae5', color: '#0e9f6e' },
  warning: { bg: '#ffedd5', color: '#ff5a1f' },
  danger:  { bg: '#fee2e2', color: '#f05252' },
  purple:  { bg: '#ede9fe', color: '#7e3af2' },
  gray:    { bg: '#f3f4f6', color: '#6b7280' },
}

export default function StatCard({ title, value, subtitle, icon, color = 'primary', trend }) {
  const c = colorMap[color] || colorMap.primary
  return (
    <div className="stat-card">
      <div className="stat-icon" style={{ background: c.bg, color: c.color }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="stat-label">{title}</div>
        <div className="stat-value" style={{ color: c.color }}>{value}</div>
        {subtitle && <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: '0.125rem' }}>{subtitle}</div>}
        {trend && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
            marginTop: '0.375rem', fontSize: '0.8125rem', fontWeight: 500,
            color: trend.isPositive ? '#059669' : '#dc2626'
          }}>
            {trend.isPositive ? '↑' : '↓'} {trend.value}
          </div>
        )}
      </div>
    </div>
  )
}
