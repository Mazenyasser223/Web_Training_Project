import { useEffect, useState } from 'react';
import { useAuth } from '../../state/AuthContext.jsx';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';

export default function Analytics() {
  const { api } = useAuth();

  const [demo, setDemo] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [dlError, setDlError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/api/analytics/demographics');
        setDemo(data);
      } catch (e) {
        setDlError('Failed to load analytics');
      }
    })();
  }, []);

  const toData = (obj) => Object.entries(obj || {}).map(([name, value]) => ({ name, value }));

  const downloadXlsx = async (kind) => {
    try {
      setDownloading(true);
      setDlError(null);
      const res = await api.get(`/api/analytics/export/${kind}.xlsx`, { responseType: 'blob' });
      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${kind}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      setDlError(e?.response?.data?.message || 'Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const downloadCsv = async (kind) => {
    try {
      setDownloading(true);
      setDlError(null);
      const res = await api.get(`/api/analytics/export/${kind}.csv`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${kind}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      setDlError(e?.response?.data?.message || 'Download failed');
    } finally {
      setDownloading(false);
    }
  };

  if (!demo) {
    return (
      <div className="space-y-4">
        <div className="card">
          <div>Loading…</div>
          {dlError && <div className="text-red-400 mt-2">{dlError}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Export buttons */}
      <div className="card">
        <div className="flex flex-wrap gap-2 items-center">
          <button
            className="btn-secondary"
            onClick={() => downloadXlsx('users')}
            disabled={downloading}
          >
            {downloading ? 'Exporting…' : 'Export Users (.xlsx)'}
          </button>
          <button
            className="btn-secondary"
            onClick={() => downloadXlsx('tickets')}
            disabled={downloading}
          >
            {downloading ? 'Exporting…' : 'Export Tickets (.xlsx)'}
          </button>
          <button
            className="btn-secondary"
            onClick={() => downloadCsv('users')}
            disabled={downloading}
          >
            {downloading ? 'Exporting…' : 'Export Users (.csv)'}
          </button>
          <button
            className="btn-secondary"
            onClick={() => downloadCsv('tickets')}
            disabled={downloading}
          >
            {downloading ? 'Exporting…' : 'Export Tickets (.csv)'}
          </button>
          {dlError && <span className="text-red-400 ml-2">{dlError}</span>}
        </div>
      </div>

      {/* Your charts (unchanged) */}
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
              <Pie data={toData(demo.gender)} dataKey="value" nameKey="name" label />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-bold mb-2">Interests (Top)</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={toData(demo.interests).sort((a,b)=>b.value-a.value).slice(0,8)}>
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
  );
}
