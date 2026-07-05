import { useState, useEffect } from 'react'
import api from '../api/client'
import { History, Award, Download } from 'lucide-react'

export default function SemesterHistory() {
  const [data, setData] = useState(null)

  useEffect(() => {
    api.get('/students/me/dashboard').then(res => setData(res.data)).catch(console.error)
  }, [])

  if (!data) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-3"><History className="w-7 h-7 text-primary-400" /> Complete Semester History</h1>
          <p className="text-gray-400 text-sm mt-1">Semester 1 → Semester {data.profile.semester}</p>
        </div>
        <a href={`/api/students/${data.profile.id}/transcript`} className="btn-primary flex items-center gap-2 text-sm">
          <Download className="w-4 h-4" /> Download Transcript
        </a>
      </div>

      <div className="space-y-4">
        {data.semester_history.map(sem => (
          <div key={sem.semester} className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-semibold">Semester {sem.semester}</h3>
              <div className="flex gap-3">
                <span className="badge bg-primary-500/20 text-primary-400">SGPA: {sem.sgpa}</span>
                <span className="badge bg-accent-500/20 text-accent-400">CGPA: {sem.cgpa}</span>
                <span className="badge bg-emerald-500/20 text-emerald-400">Att: {sem.attendance_percent}%</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-gray-400 uppercase mb-2">Subjects</p>
                <div className="flex flex-wrap gap-1">
                  {(sem.subjects || []).map((s, i) => (
                    <span key={i} className="text-xs px-2 py-1 rounded-lg bg-white/5">{s}</span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase mb-2">Projects</p>
                {(sem.projects || []).map((p, i) => <p key={i} className="text-sm text-gray-300">{p}</p>)}
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase mb-2">Achievements</p>
                {(sem.achievements || []).length > 0 ? sem.achievements.map((a, i) => (
                  <p key={i} className="text-sm text-amber-400 flex items-center gap-1"><Award className="w-3 h-3" />{a}</p>
                )) : <p className="text-sm text-gray-500">None</p>}
              </div>
            </div>

            {sem.faculty_feedback && (
              <div className="mt-4 p-3 rounded-xl bg-white/5 border border-white/10">
                <p className="text-xs text-gray-400 uppercase mb-1">Faculty Feedback</p>
                <p className="text-sm text-gray-300 italic">"{sem.faculty_feedback}"</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
