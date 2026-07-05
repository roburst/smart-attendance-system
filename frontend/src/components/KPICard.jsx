export default function KPICard({ title, value, subtitle, icon: Icon, trend, color = 'primary' }) {
  const colors = {
    primary: 'from-primary-500/20 to-primary-600/5 border-primary-500/20',
    accent: 'from-accent-500/20 to-accent-600/5 border-accent-500/20',
    success: 'from-emerald-500/20 to-emerald-600/5 border-emerald-500/20',
    warning: 'from-amber-500/20 to-amber-600/5 border-amber-500/20',
    danger: 'from-red-500/20 to-red-600/5 border-red-500/20',
  }

  return (
    <div className={`kpi-card bg-gradient-to-br ${colors[color]}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">{title}</p>
          <p className="text-2xl font-display font-bold">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
          {trend && (
            <p className={`text-xs mt-2 ${trend > 0 ? 'text-success' : 'text-danger'}`}>
              {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% vs last month
            </p>
          )}
        </div>
        {Icon && (
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
            <Icon className="w-5 h-5 text-gray-300" />
          </div>
        )}
      </div>
    </div>
  )
}
