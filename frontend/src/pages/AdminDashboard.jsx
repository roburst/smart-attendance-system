import { useState, useEffect } from 'react'
import api from '../api/client'
import KPICard from '../components/KPICard'
import { Users, GraduationCap, BookOpen, Camera, Database, Download, Shield, Activity } from 'lucide-react'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [students, setStudents] = useState([])

  useEffect(() => {
    api.get('/admin/stats').then(res => setStats(res.data)).catch(console.error)
    api.get('/students/').then(res => setStudents(res.data)).catch(console.error)
  }, [])

  if (!stats) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" /></div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-3"><Shield className="w-7 h-7 text-primary-400" /> Admin Control Panel</h1>
        <p className="text-gray-400 text-sm mt-1">Manage students, faculty, datasets, and system analytics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Students" value={stats.total_students} icon={Users} color="primary" />
        <KPICard title="Faculty" value={stats.total_faculty} icon={GraduationCap} color="accent" />
        <KPICard title="Subjects" value={stats.total_subjects} icon={BookOpen} color="success" />
        <KPICard title="Today's Attendance" value={stats.total_attendance_today} icon={Camera} color="warning" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KPICard title="Active Sessions" value={stats.active_sessions} icon={Activity} color="primary" />
        <KPICard title="Face Datasets" value={stats.face_datasets_count} icon={Database} color="accent" />
        <a href="/api/admin/export/attendance" className="kpi-card bg-gradient-to-br from-emerald-500/20 to-emerald-600/5 border-emerald-500/20 flex items-center justify-center gap-2 hover:bg-emerald-500/10 transition-colors cursor-pointer">
          <Download className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-medium text-emerald-400">Export Attendance CSV</span>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h3 className="font-display font-semibold mb-4">Student Management</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {students.map(s => (
              <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
                <img src={s.photo_url} alt="" className="w-10 h-10 rounded-lg" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{s.name}</p>
                  <p className="text-xs text-gray-500">{s.roll_number} · CGPA: {s.cgpa}</p>
                </div>
                <a href={`/student/${s.id}`} className="text-xs text-primary-400 hover:text-primary-300">View →</a>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="glass-card p-6">
            <h3 className="font-display font-semibold mb-4">Audit Logs</h3>
            <div className="space-y-2">
              {stats.audit_logs.map((log, i) => (
                <div key={i} className="flex justify-between text-sm p-2 rounded-lg bg-white/5">
                  <span>{log.action}</span>
                  <span className="text-gray-500 text-xs">{log.date?.substring(0, 10)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-6">
            <h3 className="font-display font-semibold mb-4">Recent Notifications</h3>
            <div className="space-y-2">
              {stats.recent_notifications.map((n, i) => (
                <div key={i} className="text-sm p-2 rounded-lg bg-white/5">
                  <p className="font-medium">{n.title}</p>
                  <p className="text-xs text-gray-500">{n.channel} · {n.type}</p>
                </div>
              ))}
              {stats.recent_notifications.length === 0 && <p className="text-gray-500 text-sm">No notifications yet</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card p-6">
        <h3 className="font-display font-semibold mb-4">RBAC & System Features</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          {['Role-Based Access', 'Audit Logging', 'Data Export', 'Face Dataset Mgmt',
            'AI Model Training', 'Report Generation', 'Parent Notifications', 'Session Management'].map(f => (
            <div key={f} className="p-3 rounded-xl bg-white/5 text-center text-gray-300">{f}</div>
          ))}
        </div>
      </div>
    </div>
  )
}
