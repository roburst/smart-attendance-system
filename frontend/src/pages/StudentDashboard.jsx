import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api/client'
import KPICard from '../components/KPICard'
import { SGPAChart, AttendanceBarChart, RiskDoughnut } from '../components/Charts'
import {
  BookOpen, Calendar, AlertTriangle, TrendingUp, Award,
  Clock, CheckCircle, Brain, Target, Download, RefreshCw
} from 'lucide-react'

const RISK_COLOR = { 'Low Risk': 'success', 'Medium Risk': 'warning', 'High Risk': 'danger' }

function LoadingState() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
    </div>
  )
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 gap-3 text-gray-400">
      <AlertTriangle className="w-8 h-8 text-warning" />
      <p className="text-sm">{message}</p>
      <button
        onClick={onRetry}
        className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg bg-primary-500/20 text-primary-300 hover:bg-primary-500/30"
      >
        <RefreshCw className="w-4 h-4" /> Retry
      </button>
    </div>
  )
}

export default function StudentDashboard() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error' | 'forbidden'

  const loadDashboard = useCallback(() => {
    setStatus('loading')
    const endpoint = id ? `/students/${id}/dashboard` : '/students/me/dashboard'
    api.get(endpoint)
      .then(res => {
        setData(res.data)
        setStatus('ready')
      })
      .catch(err => {
        console.error(err)
        setStatus(err.response?.status === 403 ? 'forbidden' : 'error')
      })
  }, [id])

  useEffect(() => { loadDashboard() }, [loadDashboard])

  if (status === 'loading') return <LoadingState />
  if (status === 'forbidden') {
    return <ErrorState message="You don't have permission to view this student's dashboard." onRetry={loadDashboard} />
  }
  if (status === 'error' || !data) {
    return <ErrorState message="Failed to load dashboard." onRetry={loadDashboard} />
  }

  const profile = data.profile ?? {}
  const sgpaHistory = data.sgpa_history ?? []
  const currentSubjects = data.current_subjects ?? []
  const pendingAssignments = data.pending_assignments ?? []
  const submittedAssignments = data.submitted_assignments ?? []
  const attendanceAnalytics = data.attendance_analytics ?? {}
  const riskPrediction = data.risk_prediction ?? {}
  const aiInsights = data.ai_insights ?? {}
  const insights = aiInsights.insights ?? []
  const predictions = aiInsights.predictions ?? []
  const recommendations = aiInsights.recommendations ?? []

  const profileTags = [
    profile.branch,
    profile.semester != null ? `Semester ${profile.semester}` : null,
    profile.section ? `Section ${profile.section}` : null,
    profile.current_year != null ? `Year ${profile.current_year}` : null,
  ].filter(Boolean)

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <div className="glass-card p-6 flex flex-col md:flex-row items-center gap-6">
        <img
          src={profile.photo_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(profile.name || profile.roll_number || 'student')}`}
          alt={profile.name || 'Student'}
          className="w-24 h-24 rounded-2xl border-2 border-primary-500/30 bg-white/5"
        />
        <div className="flex-1 text-center md:text-left">
          <h1 className="font-display text-2xl font-bold">{profile.name || 'Unknown Student'}</h1>
          <p className="text-gray-400 text-sm mt-1">{profile.roll_number} · {profile.registration_number}</p>
          {profileTags.length > 0 && (
            <div className="flex flex-wrap justify-center md:justify-start gap-2 mt-3">
              {profileTags.map(tag => (
                <span key={tag} className="badge bg-primary-500/10 text-primary-400 border border-primary-500/20">{tag}</span>
              ))}
            </div>
          )}
        </div>
        <div className="text-center md:text-right space-y-2">
          {profile.id && (
            <a href={`/api/students/${profile.id}/transcript`} className="btn-secondary text-sm flex items-center gap-2">
              <Download className="w-4 h-4" /> Transcript
            </a>
          )}
          {profile.email && <p className="text-xs text-gray-500">{profile.email}</p>}
          {profile.parent_contact && <p className="text-xs text-gray-500">Parent: {profile.parent_contact}</p>}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="CGPA" value={profile.cgpa ?? '—'} subtitle={`Rank #${profile.academic_rank || 'N/A'}`} icon={Award} color="primary" />
        <KPICard title="Attendance" value={`${attendanceAnalytics.monthly_percent ?? 0}%`} icon={Calendar} color="accent" />
        <KPICard title="Credits" value={profile.credits_completed ?? 0} subtitle={`${profile.backlogs ?? 0} backlog(s)`} icon={BookOpen} color="success" />
        <KPICard
          title="Academic Risk"
          value={riskPrediction.academic_risk ?? 'Unknown'}
          icon={AlertTriangle}
          color={RISK_COLOR[riskPrediction.academic_risk] ?? 'gray'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* SGPA Chart */}
        <div className="lg:col-span-2 glass-card p-6">
          <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary-400" /> Semester Performance
          </h3>
          {sgpaHistory.length > 0
            ? <SGPAChart data={sgpaHistory} />
            : <p className="text-sm text-gray-500">No semester history yet.</p>}
        </div>

        {/* Risk Panel */}
        <div className="glass-card p-6">
          <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
            <Brain className="w-5 h-5 text-accent-400" /> AI Risk Analysis
          </h3>
          <RiskDoughnut risk={riskPrediction.academic_risk} />
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-400">Detention Risk</span><span className="text-danger font-medium">{riskPrediction.detention_probability ?? '—'}%</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Expected SGPA</span><span className="text-success font-medium">{riskPrediction.expected_sgpa ?? '—'}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Placement Ready</span><span className="text-primary-400 font-medium">{riskPrediction.placement_readiness ?? '—'}%</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Scholarship</span><span className={riskPrediction.scholarship_eligible ? 'text-success' : 'text-gray-500'}>{riskPrediction.scholarship_eligible ? 'Eligible' : 'Not Eligible'}</span></div>
          </div>
        </div>
      </div>

      {/* Current Semester Subjects */}
      <div className="glass-card p-6">
        <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-primary-400" /> Semester {profile.semester ?? '—'} Subjects
        </h3>
        {currentSubjects.length === 0 ? (
          <p className="text-sm text-gray-500">No subjects found for this semester.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {currentSubjects.map((sub, i) => (
              <div key={sub.id ?? i} className="glass-card-hover p-4">
                <div className="flex items-start justify-between mb-2">
                  <span className="text-xs text-primary-400 font-mono">{String(i + 1).padStart(2, '0')}</span>
                  <span className={`badge ${sub.attendance_percent >= 75 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                    {sub.attendance_percent ?? 0}%
                  </span>
                </div>
                <h4 className="font-medium text-sm">{sub.name}</h4>
                <p className="text-xs text-gray-500 mt-1">{sub.faculty_name} · {sub.credits} credits</p>
                <div className="flex justify-between mt-3 text-xs">
                  <span className="text-gray-400">Internal: <span className="text-white">{sub.internal_marks ?? '—'}</span></span>
                  <span className="text-gray-400">{sub.assignment_status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Assignments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-warning" /> Pending Assignments
          </h3>
          <div className="space-y-3">
            {pendingAssignments.length === 0 ? (
              <p className="text-gray-500 text-sm">No pending assignments</p>
            ) : (
              pendingAssignments.map((a, i) => (
                <div key={a.id ?? i} className={`p-3 rounded-xl border ${a.is_overdue ? 'bg-red-500/10 border-red-500/20' : 'bg-white/5 border-white/10'}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium">{a.title}</p>
                      <p className="text-xs text-gray-500">{a.subject}</p>
                    </div>
                    <span className={`badge ${a.priority === 'high' ? 'bg-red-500/20 text-red-400' : a.priority === 'medium' ? 'bg-amber-500/20 text-amber-400' : 'bg-gray-500/20 text-gray-400'}`}>
                      {a.is_overdue ? 'OVERDUE' : a.priority}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">Due: {a.due_date}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-success" /> Submitted Assignments
          </h3>
          <div className="space-y-3">
            {submittedAssignments.length === 0 ? (
              <p className="text-gray-500 text-sm">No submitted assignments</p>
            ) : (
              submittedAssignments.map((a, i) => (
                <div key={a.id ?? i} className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="text-xs text-gray-500">{a.subject} · Submitted: {a.submission_date}</p>
                  <div className="flex justify-between mt-2 text-xs">
                    <span className="text-success">Grade: {a.grade ?? 'Pending'}</span>
                    <span className="text-gray-400">{a.faculty_remarks || 'No remarks'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* AI Insights */}
      <div className="glass-card p-6">
        <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
          <Target className="w-5 h-5 text-accent-400" /> AI Insights & Predictions
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-gray-400 uppercase mb-2">Insights</p>
            {insights.length === 0
              ? <p className="text-sm text-gray-500">No insights yet.</p>
              : insights.map((ins, i) => (
                <p key={i} className="text-sm text-gray-300 mb-2 flex items-start gap-2">
                  <span className="text-primary-400 mt-0.5">•</span>{ins}
                </p>
              ))}
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase mb-2">Predictions</p>
            {predictions.length === 0
              ? <p className="text-sm text-gray-500">No predictions yet.</p>
              : predictions.map((p, i) => (
                <p key={i} className="text-sm text-amber-300 mb-2 flex items-start gap-2">
                  <AlertTriangle className="w-3 h-3 mt-1 flex-shrink-0" />{p}
                </p>
              ))}
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase mb-2">Recommendations</p>
            {recommendations.length === 0
              ? <p className="text-sm text-gray-500">No recommendations yet.</p>
              : recommendations.map((r, i) => (
                <p key={i} className="text-sm text-emerald-300 mb-2 flex items-start gap-2">
                  <CheckCircle className="w-3 h-3 mt-1 flex-shrink-0" />{r}
                </p>
              ))}
          </div>
        </div>
      </div>

      {/* Subject Attendance */}
      <div className="glass-card p-6">
        <h3 className="font-display font-semibold mb-4">Subject-wise Attendance</h3>
        {attendanceAnalytics.subject_wise?.length > 0
          ? <AttendanceBarChart data={attendanceAnalytics.subject_wise} />
          : <p className="text-sm text-gray-500">No attendance data yet.</p>}
      </div>
    </div>
  )
}