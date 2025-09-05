import { useEffect, useState } from 'react'
import { useAuth } from '../../state/AuthContext.jsx'
import {
  PieChart, Pie, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts'

export default function Analytics() {
  const { api } = useAuth()
  const [demo, setDemo] = useState(null)
  const [downloading, setDownloading] = useState(false)
  const [dlError, setDlError] = useState(null)

  // Load demographics data
  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/api/analytics/demographics')
        setDemo(data)
      } catch (e) {
        console.error('Analytics load error:', e)
        setDlError('Failed to load analytics')
      }
    })()
  }, [api])

  const toData = (obj) =>
    Object.entries(obj || {}).map(([name, value]) => ({ name, value }))

  const handleDownload = async (kind, type) => {
    try {
      setDownloading(true)
      setDlError(null)

      const res = await api.get(`/api/analytics/export/${kind}.${type}`, {
        responseType: 'blob',
      })

      const mime =
        type === 'csv'
          ? 'text/csv;charset=utf-8;'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

      const blob = new Blob([res.data], { type: mime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${kind}.${type}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error('Export failed:', e)
      setDlError(e?.response?.data?.message || 'Download failed')
    } finally {
      setDownloading(false)
    }
  }

  if (!demo) {
    return (
      <div className="space-y-4">
        <div className="card">
          <div>Loading analytics…</div>
          {dlError && <div className="text-red-400 mt-2">{dlError}</div>}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Export buttons */}
      <div className="card">
        <div className="flex flex-wrap gap-2 items-center">
          <button
            className="btn-secondary"
            onClick={() => handleDownload('users', 'xlsx')}
            disabled={downloading}
          >
            {downloading ? 'Exporting…' : 'Export Users (.xlsx)'}
          </button>
          <button
            className="btn-secondary"
            onClick={() => handleDownload('tickets', 'xlsx')}
            disabled={downloading}
          >
            {downloading ? 'Exporting…' : 'Export Tickets (.xlsx)'}
          </button>
          <button
            className="btn-secondary"
            onClick={() => handleDownload('users', 'csv')}
            disabled={downloading}
          >
            {downloading ? 'Exporting…' : 'Export Users (.csv)'}
          </button>
          <button
            className="btn-secondary"
            onClick={() => handleDownload('tickets', 'csv')}
            disabled={downloading}
          >
            {downloading ? 'Exporting…' : 'Export Tickets (.csv)'}
          </button>
          {dlError && <span className="text-red-400 ml-2">{dlError}</span>}
        </div>
      </div>

      {/* Charts */}
      <div className="grid2">
        <div className="card">
          <h2 className="font-bold mb-2">Age Groups</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={toData(demo.ageGroups)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" name="Count" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-bold mb-2">Gender</h2>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={toData(demo.gender)}
                dataKey="value"
                nameKey="name"
                label
              />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-bold mb-2">Interests (Top)</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={toData(demo.interests)
                .sort((a, b) => b.value - a.value)
                .slice(0, 8)}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" name="Count" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-bold mb-2">Locations</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={toData(demo.locations)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" name="Count" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
