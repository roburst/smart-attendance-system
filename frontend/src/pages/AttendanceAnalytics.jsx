import { useState, useEffect, useMemo, useCallback } from 'react'
import api from '../api/client'
import { AttendanceBarChart, WeeklyTrendChart, HeatmapGrid } from '../components/Charts'
import KPICard from '../components/KPICard'
import { Calendar, TrendingUp, AlertTriangle, RefreshCw } from 'lucide-react'

const STATUS_STYLES = {
  present: 'bg-emerald-500/30 text-emerald-300',
  absent: 'bg-red-500/20 text-red-400',
}

function DayCell({ day }) {
  const style = STATUS_STYLES[day.status] ?? 'bg-gray-500/20 text-gray-400'
  const dayNumber = day.date?.split('-')[2] ?? '?'
  return (
    <div
      className={`aspect-square rounded-lg flex items-center justify-center text-[10px] ${style}`}
      title={`${day.date ?? 'Unknown date'} - ${day.subject ?? 'Unknown subject'}`}
    >
      {dayNumber}
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
    </div>
  )
}

function ErrorState({ onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 gap-3 text-gray-400">
      <AlertTriangle className="w-8 h-8 text-warning" />
      <p className="text-sm">Couldn't load attendance analytics.</p>
      <button
        onClick={onRetry}
        className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg bg-primary-500/20 text-primary-300 hover:bg-primary-500/30"
      >
        <RefreshCw className="w-4 h-4" /> Retry
      </button>
    </div>
  )
}

export default function AttendanceAnalytics() {
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'

  const fetchData = useCallback((signal) => {
    setStatus('loading')
    api.get('/students/me/dashboard', { signal })
      .then(res => {
        setData(res.data?.attendance_analytics ?? null)
        setStatus('ready')
      })
      .catch(err => {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return
        console.error(err)
        setStatus('error')
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchData(controller.signal)
    return () => controller.abort()
  }, [fetchData])

  const calendarDays = useMemo(
    () => (data?.daily_calendar ?? []).slice(0, 28),
    [data]
  )

  if (status === 'loading') return <LoadingState />
  if (status === 'error') return <ErrorState onRetry={() => fetchData()} />
  if (!data) return <ErrorState onRetry={() => fetchData()} />

  const subjectCount = data.subject_wise?.length ?? 0
  const predictions = data.predictions ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Attendance Analytics</h1>
        <p className="text-gray-400 text-sm mt-1">Monthly reports, trends, and AI predictions</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KPICard title="Monthly Attendance" value={`${data.monthly_percent ?? 0}%`} icon={Calendar} color="primary" />
        <KPICard title="Subjects Tracked" value={subjectCount} icon={TrendingUp} color="accent" />
        <KPICard title="AI Warnings" value={predictions.length} icon={AlertTriangle} color="warning" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h3 className="font-display font-semibold mb-4">Subject-wise Attendance</h3>
          {subjectCount > 0
            ? <AttendanceBarChart data={data.subject_wise} />
            : <p className="text-sm text-gray-400">No subject data yet.</p>}
        </div>
        <div className="glass-card p-6">
          <h3 className="font-display font-semibold mb-4">Weekly Trends</h3>
          {data.weekly_trends?.length > 0
            ? <WeeklyTrendChart data={data.weekly_trends} />
            : <p className="text-sm text-gray-400">No weekly trend data yet.</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h3 className="font-display font-semibold mb-4">Attendance Heatmap</h3>
          {data.heatmap?.length > 0
            ? <HeatmapGrid data={data.heatmap} />
            : <p className="text-sm text-gray-400">No heatmap data yet.</p>}
        </div>
        <div className="glass-card p-6">
          <h3 className="font-display font-semibold mb-4">Daily Calendar</h3>
          {calendarDays.length > 0 ? (
            <>
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((d, i) => (
                  <DayCell key={d.date ?? i} day={d} />
                ))}
              </div>
              <div className="flex gap-4 mt-4 text-xs text-gray-400">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-500/30" /> Present</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-500/20" /> Absent</span>
              </div>
            </>
          ) : (
            <p className="text-sm text-gray-400">No calendar data yet.</p>
          )}
        </div>
      </div>

      {predictions.length > 0 && (
        <div className="glass-card p-6 border-amber-500/20">
          <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-warning" /> AI Predictions
          </h3>
          {predictions.map((p, i) => (
            <p key={i} className="text-sm text-amber-300 mb-2">{p}</p>
          ))}
        </div>
      )}
    </div>
  )
}