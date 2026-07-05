import { useState, useEffect, useCallback } from 'react'
import api from '../api/client'
import KPICard from '../components/KPICard'
import { Users, BookOpen, AlertTriangle, ClipboardList, Plus, X, RefreshCw, Calendar } from 'lucide-react'

const EMPTY_FORM = { subject_id: '', title: '', due_date: '', priority: 'medium', description: '' }
const todayISO = () => new Date().toISOString().split('T')[0]

const PRIORITY_STYLES = {
  low: 'bg-white/10 text-gray-300',
  medium: 'bg-amber-500/20 text-amber-400',
  high: 'bg-red-500/20 text-red-400',
}

function StatusBadge({ status }) {
  const isPresent = status === 'present'
  return (
    <span className={`badge ${isPresent ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
      {status}
    </span>
  )
}

function EmptyRow({ colSpan, message }) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-6 px-4 text-center text-gray-500 text-sm">{message}</td>
    </tr>
  )
}

// Generic modal shell used for all three KPI detail views
function DetailModal({ title, icon: Icon, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <div className="relative glass-card w-full max-w-2xl max-h-[80vh] flex flex-col p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold flex items-center gap-2">
            <Icon className="w-5 h-5 text-primary-400" /> {title}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto space-y-3 pr-1">
          {children}
        </div>
      </div>
    </div>
  )
}

// Clickable wrapper around KPICard - doesn't assume KPICard forwards onClick itself
function ClickableKPICard({ onClick, ...kpiProps }) {
  return (
    <button
      onClick={onClick}
      className="text-left w-full rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-500/50 transition-transform hover:scale-[1.02]"
    >
      <KPICard {...kpiProps} />
    </button>
  )
}

export default function FacultyDashboard() {
  const [data, setData] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [activeModal, setActiveModal] = useState(null) // 'subjects' | 'weak_students' | 'assignments' | null

  const loadDashboard = useCallback(() => {
    setLoadError(false)
    api.get('/faculty/dashboard')
      .then(res => setData(res.data))
      .catch(err => {
        console.error(err)
        setLoadError(true)
      })
  }, [])

  useEffect(() => { loadDashboard() }, [loadDashboard])

  useEffect(() => {
    if (data?.subjects?.length && !form.subject_id) {
      setForm(f => ({ ...f, subject_id: data.subjects[0].id }))
    }
  }, [data, form.subject_id])

  // Close modal on Escape
  useEffect(() => {
    if (!activeModal) return
    const onKey = e => { if (e.key === 'Escape') setActiveModal(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeModal])

  const createAssignment = async (e) => {
    e.preventDefault()
    setSubmitError('')
    setSubmitting(true)
    try {
      await api.post('/assignments/', form)
      setShowForm(false)
      setForm({ ...EMPTY_FORM, subject_id: data?.subjects?.[0]?.id ?? '' })
      loadDashboard()
    } catch (err) {
      setSubmitError(err.response?.data?.detail || 'Could not create assignment. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3 text-gray-400">
        <AlertTriangle className="w-8 h-8 text-warning" />
        <p className="text-sm">Couldn't load your dashboard.</p>
        <button
          onClick={loadDashboard}
          className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg bg-primary-500/20 text-primary-300 hover:bg-primary-500/30"
        >
          <RefreshCw className="w-4 h-4" /> Retry
        </button>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  const subjects = data.subjects ?? []
  const weakStudents = data.weak_students ?? []
  const attendanceReports = data.attendance_reports ?? []
  const recentAssignments = data.recent_assignments ?? []
  const classAnalytics = data.class_analytics ?? {}

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Faculty Dashboard</h1>
          <p className="text-gray-400 text-sm">{data.name} · {data.department}</p>
        </div>
        <button
          onClick={() => { setShowForm(v => !v); setSubmitError('') }}
          className="btn-primary flex items-center gap-2"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Cancel' : 'Add Assignment'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={createAssignment} className="glass-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            className="input-field"
            placeholder="Assignment Title"
            value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
            required
          />
          <input
            className="input-field"
            type="date"
            min={todayISO()}
            value={form.due_date}
            onChange={e => setForm({ ...form, due_date: e.target.value })}
            required
          />
          <select
            className="input-field"
            value={form.subject_id}
            onChange={e => setForm({ ...form, subject_id: +e.target.value })}
            disabled={subjects.length === 0}
          >
            {subjects.length === 0
              ? <option value="">No subjects available</option>
              : subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select
            className="input-field"
            value={form.priority}
            onChange={e => setForm({ ...form, priority: e.target.value })}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <textarea
            className="input-field md:col-span-2"
            placeholder="Description"
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            rows={2}
          />
          {submitError && (
            <p className="md:col-span-2 text-sm text-danger">{submitError}</p>
          )}
          <button type="submit" disabled={submitting || subjects.length === 0} className="btn-primary md:col-span-2">
            {submitting ? 'Creating…' : 'Create Assignment'}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ClickableKPICard
          title="Subjects"
          value={classAnalytics.total_subjects ?? subjects.length}
          icon={BookOpen}
          color="primary"
          onClick={() => setActiveModal('subjects')}
        />
        <ClickableKPICard
          title="Weak Students"
          value={classAnalytics.weak_student_count ?? weakStudents.length}
          icon={AlertTriangle}
          color="danger"
          onClick={() => setActiveModal('weak_students')}
        />
        <ClickableKPICard
          title="Assignments"
          value={recentAssignments.length}
          icon={ClipboardList}
          color="accent"
          onClick={() => setActiveModal('assignments')}
        />
      </div>

      {/* Subjects taught - modal */}
      {activeModal === 'subjects' && (
        <DetailModal title="Subjects I Teach" icon={BookOpen} onClose={() => setActiveModal(null)}>
          {subjects.length === 0 ? (
            <p className="text-sm text-gray-500">No subjects assigned yet.</p>
          ) : (
            subjects.map(s => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                <div>
                  <p className="text-sm font-medium">{s.name}</p>
                  <p className="text-xs text-gray-500">{s.students} students</p>
                </div>
                <div className="text-right text-xs">
                  <p className="text-accent-400">Att: {s.avg_attendance}%</p>
                  <p className="text-primary-400">Marks: {s.avg_marks}</p>
                </div>
              </div>
            ))
          )}
        </DetailModal>
      )}

      {/* Weak students - modal */}
      {activeModal === 'weak_students' && (
        <DetailModal title="Weak Students" icon={AlertTriangle} onClose={() => setActiveModal(null)}>
          {weakStudents.length === 0 ? (
            <p className="text-sm text-gray-500">No students currently flagged.</p>
          ) : (
            weakStudents.map((s, i) => (
              <div key={s.roll_number ?? i} className="flex items-center justify-between p-3 rounded-xl bg-red-500/5 border border-red-500/10">
                <div>
                  <p className="text-sm font-medium">{s.name}</p>
                  <p className="text-xs text-gray-500">{s.roll_number} · {s.subject}</p>
                </div>
                <div className="text-right text-xs">
                  <p className="text-danger">Att: {s.attendance}%</p>
                  <p className="text-warning">Marks: {s.marks}</p>
                </div>
              </div>
            ))
          )}
        </DetailModal>
      )}

      {/* Assignments given - modal */}
      {activeModal === 'assignments' && (
        <DetailModal title="Assignments Given" icon={ClipboardList} onClose={() => setActiveModal(null)}>
          {recentAssignments.length === 0 ? (
            <p className="text-sm text-gray-500">No assignments created yet.</p>
          ) : (
            recentAssignments.map((a, i) => (
              <div key={a.id ?? i} className="p-3 rounded-xl bg-white/5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">{a.title}</p>
                  <span className={`badge ${PRIORITY_STYLES[a.priority] ?? PRIORITY_STYLES.medium}`}>
                    {a.priority ?? 'medium'}
                  </span>
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                  {a.subject && <span>{a.subject}</span>}
                  {a.due_date && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Due {a.due_date}
                    </span>
                  )}
                </div>
                {a.description && (
                  <p className="text-xs text-gray-400 mt-2">{a.description}</p>
                )}
              </div>
            ))
          )}
        </DetailModal>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary-400" /> My Subjects
          </h3>
          {subjects.length === 0 ? (
            <p className="text-sm text-gray-500">No subjects assigned yet.</p>
          ) : (
            <div className="space-y-3">
              {subjects.map(s => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                  <div>
                    <p className="text-sm font-medium">{s.name}</p>
                    <p className="text-xs text-gray-500">{s.students} students</p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="text-accent-400">Att: {s.avg_attendance}%</p>
                    <p className="text-primary-400">Marks: {s.avg_marks}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card p-6">
          <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-danger" /> Weak Students
          </h3>
          {weakStudents.length === 0 ? (
            <p className="text-sm text-gray-500">No students currently flagged.</p>
          ) : (
            <div className="space-y-3">
              {weakStudents.map((s, i) => (
                <div key={s.roll_number ?? i} className="flex items-center justify-between p-3 rounded-xl bg-red-500/5 border border-red-500/10">
                  <div>
                    <p className="text-sm font-medium">{s.name}</p>
                    <p className="text-xs text-gray-500">{s.roll_number} · {s.subject}</p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="text-danger">Att: {s.attendance}%</p>
                    <p className="text-warning">Marks: {s.marks}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="glass-card p-6">
        <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-accent-400" /> Recent Attendance
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 text-xs uppercase border-b border-white/10">
                <th className="text-left py-3 px-4">Date</th>
                <th className="text-left py-3 px-4">Student</th>
                <th className="text-left py-3 px-4">Subject</th>
                <th className="text-left py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {attendanceReports.length === 0
                ? <EmptyRow colSpan={4} message="No attendance records yet." />
                : attendanceReports.map((r, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-3 px-4">{r.date}</td>
                    <td className="py-3 px-4">{r.student}</td>
                    <td className="py-3 px-4">{r.subject}</td>
                    <td className="py-3 px-4"><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}