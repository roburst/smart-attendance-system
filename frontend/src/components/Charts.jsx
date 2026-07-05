import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler } from 'chart.js'
import { Line, Bar, Doughnut } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler)

const chartDefaults = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#9ca3af', font: { size: 11 } } },
  },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#6b7280' } },
    y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#6b7280' } },
  },
}

export function SGPAChart({ data }) {
  const chartData = {
    labels: data.map(d => `Sem ${d.semester}`),
    datasets: [{
      label: 'SGPA',
      data: data.map(d => d.sgpa),
      borderColor: '#6366f1',
      backgroundColor: 'rgba(99, 102, 241, 0.1)',
      fill: true,
      tension: 0.4,
      pointBackgroundColor: '#6366f1',
      pointRadius: 5,
    }],
  }
  return <div className="h-64"><Line data={chartData} options={{ ...chartDefaults, plugins: { ...chartDefaults.plugins, title: { display: true, text: 'SGPA History', color: '#e5e7eb' } } }} /></div>
}

export function AttendanceBarChart({ data }) {
  const chartData = {
    labels: data.map(d => d.subject?.substring(0, 15) || d.week),
    datasets: [{
      label: 'Attendance %',
      data: data.map(d => d.percent || d.present),
      backgroundColor: data.map(d => (d.percent || 0) >= 75 ? 'rgba(16, 185, 129, 0.7)' : 'rgba(239, 68, 68, 0.7)'),
      borderRadius: 8,
    }],
  }
  return <div className="h-64"><Bar data={chartData} options={chartDefaults} /></div>
}

export function WeeklyTrendChart({ data }) {
  const chartData = {
    labels: data.map(d => d.week),
    datasets: [{
      label: 'Classes Attended',
      data: data.map(d => d.present),
      borderColor: '#06b6d4',
      backgroundColor: 'rgba(6, 182, 212, 0.1)',
      fill: true,
      tension: 0.4,
    }],
  }
  return <div className="h-48"><Line data={chartData} options={chartDefaults} /></div>
}

export function RiskDoughnut({ risk }) {
  const colors = { 'Low Risk': '#10b981', 'Medium Risk': '#f59e0b', 'High Risk': '#ef4444' }
  const chartData = {
    labels: ['Risk Level'],
    datasets: [{
      data: [100],
      backgroundColor: [colors[risk] || '#6366f1'],
      borderWidth: 0,
    }],
  }
  return <div className="h-32 w-32 mx-auto"><Doughnut data={chartData} options={{ ...chartDefaults, cutout: '70%', plugins: { legend: { display: false } } }} /></div>
}

export function HeatmapGrid({ data }) {
  const max = Math.max(...data.map(d => d.value), 1)
  return (
    <div className="grid grid-cols-7 gap-2">
      {data.map((d, i) => (
        <div key={i} className="text-center">
          <div
            className="w-full aspect-square rounded-lg transition-all"
            style={{ backgroundColor: `rgba(99, 102, 241, ${d.value / max})` }}
            title={`${d.day}: ${d.value}`}
          />
          <p className="text-[10px] text-gray-500 mt-1">{d.day}</p>
        </div>
      ))}
    </div>
  )
}
