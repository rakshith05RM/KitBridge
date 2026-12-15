import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { Empty, ErrorAlert, Loading, errorMessage } from './ui';
import { downloadCsv, formatDate } from '../utils/format';

const REPORTS = [
  { key: 'usage', label: 'Equipment Usage', endpoint: '/reports/usage' },
  { key: 'availability', label: 'Availability', endpoint: '/reports/availability' },
  { key: 'borrowing', label: 'Borrowing', endpoint: '/reports/borrowing' },
  { key: 'overdue', label: 'Overdue', endpoint: '/reports/overdue' },
];

const cellText = (value) => {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'object') {
    if (value.name) return value.name;
    return JSON.stringify(value);
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return formatDate(value);
  }
  return String(value);
};

// Flatten one level for display/CSV (student/equipment objects -> names).
const flattenRow = (row) => {
  const flat = {};
  Object.entries(row).forEach(([key, value]) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      flat[`${key}Name`] = value.name || '';
      if (value.email) flat[`${key}Email`] = value.email;
    } else {
      flat[key] = value;
    }
  });
  return flat;
};

export const ReportsPanel = () => {
  const [activeKey, setActiveKey] = useState('usage');
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setSummary(null);
    try {
      const report = REPORTS.find((r) => r.key === activeKey);
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const qs = params.toString();
      const data = await api.get(`${report.endpoint}${qs ? `?${qs}` : ''}`);
      setRows((data.report || []).map(flattenRow));
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setError(errorMessage(err));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [activeKey, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const active = REPORTS.find((r) => r.key === activeKey);
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div>
      <div className="card">
        <div className="row-actions" style={{ marginBottom: '0.75rem' }}>
          {REPORTS.map((report) => (
            <button
              key={report.key}
              type="button"
              className={report.key === activeKey ? 'btn' : 'btn btn-secondary'}
              onClick={() => setActiveKey(report.key)}
            >
              {report.label}
            </button>
          ))}
        </div>
        <div className="form-inline" style={{ marginBottom: 0 }}>
          <label className="field">
            From
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="field">
            To
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={rows.length === 0}
            onClick={() => downloadCsv(`kitbridge-${activeKey}-report.csv`, rows)}
          >
            Download CSV
          </button>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>
          {active.label} report for your institution
          {summary && summary.byStatus
            ? ` · ${Object.entries(summary.byStatus)
                .map(([status, count]) => `${status}: ${count}`)
                .join(' · ')}`
            : ''}
        </p>
      </div>

      <ErrorAlert error={error} />

      <div className="card">
        {loading ? (
          <Loading label="Loading report…" />
        ) : rows.length === 0 ? (
          <Empty>No data for this report yet.</Empty>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={`${row.borrowRequestId || row.equipmentId || index}`}>
                    {columns.map((column) => (
                      <td key={column}>{cellText(row[column])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
