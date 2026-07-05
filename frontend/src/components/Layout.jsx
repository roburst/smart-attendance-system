import { useState } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, Camera, BarChart3, MessageSquare, History,
  Shield, LogOut, GraduationCap, Bell, Menu, X
} from 'lucide-react'

const LINKS_BY_ROLE = {
  student: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/semester-history', icon: History, label: 'Semester History' },
    { to: '/chat', icon: MessageSquare, label: 'AI Assistant' },
  ],
  faculty: [
    { to: '/faculty', icon: LayoutDashboard, label: 'Faculty Dashboard' },
    { to: '/attendance', icon: Camera, label: 'Mark Attendance' },
  ],
  admin: [
    { to: '/admin', icon: Shield, label: 'Admin Panel' },
    { to: '/attendance', icon: Camera, label: 'Attendance' },
  ],
}

const PAGE_META = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Your academic overview' },
  '/analytics': { title: 'Attendance Analytics', subtitle: 'Monthly reports, trends, and AI predictions' },
  '/semester-history': { title: 'Semester History', subtitle: 'Past terms and results' },
  '/chat': { title: 'AI Assistant', subtitle: 'Ask about your academic record' },
  '/faculty': { title: 'Faculty Dashboard', subtitle: 'Class overview and tools' },
  '/attendance': { title: 'Attendance', subtitle: 'Mark and review attendance' },
  '/admin': { title: 'Admin Panel', subtitle: 'System administration' },
}

function SidebarContent({ links, user, role, onNavigate, onLogout }) {
  return (
    <>
      <div className="p-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center animate-glow">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display font-bold text-sm gradient-text">SmartAttend AI</h1>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">Academic Analytics</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1" aria-label="Main navigation">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) => isActive ? 'sidebar-link-active' : 'sidebar-link'}
          >
            <Icon className="w-5 h-5" aria-hidden="true" />
            <span className="text-sm font-medium">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-4 py-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-primary-600/30 flex items-center justify-center text-xs font-bold">
            {user?.username?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.username || 'Unknown user'}</p>
            <p className="text-xs text-gray-500 capitalize">{role}</p>
          </div>
        </div>
        <button onClick={onLogout} className="sidebar-link w-full text-red-400 hover:text-red-300">
          <LogOut className="w-5 h-5" aria-hidden="true" />
          <span className="text-sm">Logout</span>
        </button>
      </div>
    </>
  )
}

export default function Layout() {
  const { role, logout, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const links = LINKS_BY_ROLE[role] ?? LINKS_BY_ROLE.student
  const meta = PAGE_META[location.pathname] ?? {
    title: 'University ERP System',
    subtitle: 'Real-time AI-powered academic management',
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 bg-dark-900/80 backdrop-blur-xl border-r border-white/10 flex-col fixed h-full z-50">
        <SidebarContent links={links} user={user} role={role} onLogout={handleLogout} />
      </aside>

      {/* Mobile sidebar (drawer) */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 bg-dark-900 border-r border-white/10 flex flex-col h-full">
            <button
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/5 hover:bg-white/10"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent
              links={links}
              user={user}
              role={role}
              onNavigate={() => setMobileNavOpen(false)}
              onLogout={handleLogout}
            />
          </aside>
        </div>
      )}

      <main className="flex-1 lg:ml-64">
        <header className="sticky top-0 z-40 bg-dark-950/80 backdrop-blur-xl border-b border-white/10 px-4 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5 text-gray-400" />
            </button>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold truncate">{meta.title}</h2>
              <p className="text-xs text-gray-500 truncate">{meta.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              className="relative p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5 text-gray-400" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-danger rounded-full" />
            </button>
            <div className="badge bg-primary-500/20 text-primary-400 border border-primary-500/30">
              Live
            </div>
          </div>
        </header>
        <div className="p-4 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}