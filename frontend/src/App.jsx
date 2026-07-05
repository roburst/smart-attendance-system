import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Layout from './components/Layout'
import StudentDashboard from './pages/StudentDashboard'
import AttendanceCamera from './pages/AttendanceCamera'
import FacultyDashboard from './pages/FacultyDashboard'
import AdminDashboard from './pages/AdminDashboard'
import ChatAssistant from './pages/ChatAssistant'
import SemesterHistory from './pages/SemesterHistory'
import AttendanceAnalytics from './pages/AttendanceAnalytics'

function ProtectedRoute({ children, roles }) {
  const { role, loading } = useAuth()
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" /></div>
  if (!role) return <Navigate to="/login" />
  if (roles && !roles.includes(role)) return <Navigate to="/" />
  return children
}

function HomeRedirect() {
  const { role } = useAuth()
  if (role === 'admin') return <Navigate to="/admin" />
  if (role === 'faculty') return <Navigate to="/faculty" />
  return <Navigate to="/dashboard" />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<HomeRedirect />} />
        <Route path="dashboard" element={<ProtectedRoute roles={['student']}><StudentDashboard /></ProtectedRoute>} />
        <Route path="attendance" element={<ProtectedRoute roles={['admin', 'faculty']}><AttendanceCamera /></ProtectedRoute>} />
        <Route path="analytics" element={<ProtectedRoute roles={['student']}><AttendanceAnalytics /></ProtectedRoute>} />
        <Route path="semester-history" element={<ProtectedRoute roles={['student']}><SemesterHistory /></ProtectedRoute>} />
        <Route path="chat" element={<ProtectedRoute roles={['student']}><ChatAssistant /></ProtectedRoute>} />
        <Route path="faculty" element={<ProtectedRoute roles={['faculty']}><FacultyDashboard /></ProtectedRoute>} />
        <Route path="admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="student/:id" element={<StudentDashboard />} />
      </Route>
    </Routes>
  )
}
