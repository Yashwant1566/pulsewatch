import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { alertsApi, incidentsApi, monitorsApi } from '../../api/client';
import { Icon } from '../../components/Icons';
import PageHeader from '../../components/PageHeader';

const ResponseChart = lazy(() => import('../../components/ResponseChart'));

function MetricCard({ label, icon, value, note, tone }) {
  return <article className="metric-card"><div className="metric-card-top"><span>{label}</span><span className={`metric-icon ${tone || ''}`}><Icon name={icon} size={17} /></span></div><div className="metric-value">{value}</div><p className="metric-note">{note}</p></article>;
}

function statusLabel(monitor) {
  if (monitor.currentStatus === 'paused') return 'Paused';
  if (monitor.currentStatus === 'pending') return 'Waiting for check';
  return monitor.currentStatus === 'up' ? 'Operational' : 'Down';
}

export default function DashboardPage({ user, navigate }) {
  const [monitors, setMonitors] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [alertCount, setAlertCount] = useState(0);
  const [checks, setChecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const firstName = user?.email?.split('@')[0] || 'there';
  const refresh = useCallback(async () => {
    try {
      const [monitorData, incidentData, alertData] = await Promise.all([monitorsApi.list(), incidentsApi.list(), alertsApi.list()]);
      setMonitors(monitorData.monitors); setIncidents(incidentData.incidents); setAlertCount(alertData.channels.length); setError('');
      if (monitorData.monitors[0]) { const response = await monitorsApi.checks(monitorData.monitors[0].id, 36); setChecks(response.checks); } else setChecks([]);
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }, []);
  // The request settles asynchronously; React state changes after its response arrives.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { refresh(); }, [refresh]);
  const activeIncidents = incidents.filter((incident) => incident.status === 'open').length;
  const uptimeValues = monitors.map((monitor) => monitor.uptimePercent).filter((value) => value != null);
  const uptime = uptimeValues.length ? `${(uptimeValues.reduce((sum, value) => sum + value, 0) / uptimeValues.length).toFixed(2)}%` : '—';
  const chartData = [...checks].reverse().map((check) => ({ time: new Date(check.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), response: check.success ? check.responseTimeMs : null }));

  return <section className="dashboard-page"><PageHeader eyebrow="YOUR WORKSPACE" title={`Good to see you, ${firstName}`} description="A clear view of how your services are doing." action={<button className="button button-primary" onClick={() => navigate('/monitors')}><Icon name="plus" size={17} /> Add monitor</button>} />
    {error && <div className="form-message form-message-error page-alert" role="alert">{error} <button onClick={refresh}>Retry</button></div>}
    <div className="metric-grid"><MetricCard label="Monitors" icon="monitor" value={loading ? '…' : monitors.length} note={`${monitors.filter((monitor) => monitor.isActive).length} currently active`} /><MetricCard label="Average uptime" icon="pulse" value={loading ? '…' : uptime} note="Across monitors with check history" tone="metric-icon-green" /><MetricCard label="Open incidents" icon="incident" value={loading ? '…' : activeIncidents} note={activeIncidents ? 'Needs attention' : 'No active issues'} tone={activeIncidents ? 'metric-icon-orange' : ''} /><MetricCard label="Alert channels" icon="alerts" value={loading ? '…' : alertCount} note="Configured for this workspace" /></div>
    <div className="dashboard-panels"><section className="panel monitor-panel"><div className="panel-heading"><div><p className="eyebrow">MONITORING</p><h2>Your services</h2></div><button className="button button-quiet" onClick={() => navigate('/monitors')}>View monitors <Icon name="arrow" size={15} /></button></div>
      {monitors.length ? <div className="dashboard-monitor-list">{monitors.slice(0, 5).map((monitor) => <button className="dashboard-monitor" key={monitor.id} onClick={() => navigate(`/monitors/${monitor.id}`)}><span className={`monitor-status-dot dot-${monitor.currentStatus}`} /><span className="dashboard-monitor-name"><strong>{monitor.name}</strong><small>{monitor.url}</small></span><span className={`compact-status compact-${monitor.currentStatus}`}>{statusLabel(monitor)}</span><strong className="dashboard-uptime">{monitor.uptimePercent == null ? '—' : `${monitor.uptimePercent}%`}</strong><Icon name="arrow" size={15} /></button>)}</div> : !loading && <div className="dashboard-empty"><div className="empty-orbit"><span /><span /><span /><Icon name="pulse" size={25} /></div><h3>Start monitoring your first service</h3><p>Add an endpoint and PulseWatch will check it on a schedule, record response times, and open an incident after repeated failures.</p><button className="button button-secondary" onClick={() => navigate('/monitors')}><Icon name="plus" size={16} /> Create a monitor</button></div>}
    </section>
    <section className="panel activity-panel"><div className="panel-heading"><div><p className="eyebrow">LATEST UPDATES</p><h2>Activity</h2></div><button className="button button-quiet" onClick={() => navigate('/incidents')}>All incidents <Icon name="arrow" size={14} /></button></div>
      {chartData.length > 1 && <div className="dashboard-chart"><p className="chart-caption">Latest response time</p><Suspense fallback={<div className="chart-empty">Loading chart…</div>}><ResponseChart checks={checks} compact /></Suspense></div>}
      {incidents.slice(0, 3).length ? <div className="activity-list">{incidents.slice(0, 3).map((incident) => <div className="activity-item" key={incident.id || incident._id}><span className={`activity-icon ${incident.status === 'open' ? 'activity-icon-alert' : ''}`}><Icon name={incident.status === 'open' ? 'incident' : 'check'} size={16} /></span><div><strong>{incident.monitor?.name || 'Service incident'} {incident.status === 'open' ? 'is experiencing issues' : 'was resolved'}</strong><p>{new Date(incident.openedAt).toLocaleString()}</p></div></div>)}</div> : <div className="activity-empty"><span className="activity-empty-icon"><Icon name="clock" size={19} /></span><div><strong>No incidents yet</strong><p>When a monitor has repeated failures, the incident will appear here.</p></div></div>}
      <div className="activity-footnote"><Icon name="lock" size={14} /> Check history is retained for 90 days</div>
    </section></div>
  </section>;
}
