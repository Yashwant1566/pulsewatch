import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { monitorsApi } from '../../api/client';
import { Icon } from '../../components/Icons';
import PageHeader from '../../components/PageHeader';

const intervals = [1, 5, 10, 15, 30, 60];
const ResponseChart = lazy(() => import('../../components/ResponseChart'));

function StatusPill({ status }) {
  const label = { up: 'Operational', down: 'Down', paused: 'Paused', pending: 'Waiting for first check' }[status] || status;
  return <span className={`status-pill status-${status}`}><i />{label}</span>;
}

function MonitorForm({ initial, onSubmit, onCancel, pending, error }) {
  const [name, setName] = useState(initial?.name || '');
  const [url, setUrl] = useState(initial?.url || '');
  const [intervalMinutes, setIntervalMinutes] = useState(initial?.intervalMinutes || 5);
  const [visibility, setVisibility] = useState(initial?.visibility || 'private');
  function submit(event) { event.preventDefault(); onSubmit({ name, url, intervalMinutes: Number(intervalMinutes), visibility }); }

  return (
    <form className="monitor-form" onSubmit={submit}>
      <div className="form-title"><div><p className="eyebrow">MONITOR SETTINGS</p><h2>{initial ? 'Update monitor' : 'Add a monitor'}</h2></div><button className="icon-button" type="button" onClick={onCancel} aria-label="Close form">×</button></div>
      {error && <div className="form-message form-message-error" role="alert">{error}</div>}
      <label>Monitor name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Production API" maxLength={100} required /></label>
      <label>URL<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://api.example.com/health" maxLength={2048} required /></label>
      <div className="form-row"><label>Check every<select value={intervalMinutes} onChange={(event) => setIntervalMinutes(event.target.value)}>{intervals.map((value) => <option value={value} key={value}>{value} minute{value > 1 ? 's' : ''}</option>)}</select></label><label>Visibility<select value={visibility} onChange={(event) => setVisibility(event.target.value)}><option value="private">Private</option><option value="public">Public status page</option></select></label></div>
      <div className="form-actions"><button className="button button-secondary" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" disabled={pending}>{pending ? 'Saving…' : initial ? 'Save changes' : 'Create monitor'}</button></div>
    </form>
  );
}

export function MonitorsPage({ navigate }) {
  const [monitors, setMonitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState('');
  const refresh = useCallback(async () => { try { const response = await monitorsApi.list(); setMonitors(response.monitors); setLoadError(''); } catch (error) { setLoadError(error.message); } finally { setLoading(false); } }, []);
  // The request settles asynchronously; React state changes after its response arrives.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { refresh(); }, [refresh]);
  async function createMonitor(values) { setPending(true); setFormError(''); try { await monitorsApi.create(values); setShowForm(false); await refresh(); } catch (error) { setFormError(error.message); } finally { setPending(false); } }
  async function toggle(monitor) { try { await monitorsApi.update(monitor.id, { isActive: !monitor.isActive }); await refresh(); } catch (error) { setLoadError(error.message); } }

  return <section><PageHeader eyebrow="SERVICE HEALTH" title="Monitors" description="Keep every important endpoint in view. Checks run on the interval you choose." action={<button className="button button-primary" onClick={() => { setShowForm(true); setFormError(''); }}><Icon name="plus" size={17} /> Add monitor</button>} />
    {loadError && <div className="form-message form-message-error page-alert" role="alert">{loadError} <button onClick={refresh}>Retry</button></div>}
    {showForm && <MonitorForm onSubmit={createMonitor} onCancel={() => setShowForm(false)} pending={pending} error={formError} />}
    {loading ? <div className="panel loading-panel"><span className="spinner" /> Loading monitors…</div> : monitors.length ? <div className="monitor-list">{monitors.map((monitor) => <article className="monitor-row" key={monitor.id}><button className={`monitor-status-dot dot-${monitor.currentStatus}`} aria-label={monitor.currentStatus} onClick={() => navigate(`/monitors/${monitor.id}`)} /><button className="monitor-row-main" onClick={() => navigate(`/monitors/${monitor.id}`)}><strong>{monitor.name}</strong><span>{monitor.url}</span></button><StatusPill status={monitor.currentStatus} /><div className="monitor-row-stat"><span>90 day uptime</span><strong>{monitor.uptimePercent == null ? '—' : `${monitor.uptimePercent}%`}</strong></div><div className="monitor-row-stat monitor-last-check"><span>Last checked</span><strong>{monitor.lastCheckedAt ? new Date(monitor.lastCheckedAt).toLocaleString() : 'No checks yet'}</strong></div><button className="button button-quiet compact-button" onClick={() => toggle(monitor)}>{monitor.isActive ? 'Pause' : 'Resume'}</button></article>)}</div> : !showForm && <div className="empty-panel"><div className="empty-orbit"><span /><span /><span /><Icon name="pulse" size={25} /></div><h2>Your first monitor starts here</h2><p>Add a URL and PulseWatch will check it on a schedule, record response times, and open an incident after repeated failures.</p><button className="button button-primary" onClick={() => setShowForm(true)}><Icon name="plus" size={17} /> Add your first monitor</button></div>}
  </section>;
}

export function MonitorDetailPage({ id, navigate }) {
  const [monitor, setMonitor] = useState(null);
  const [checks, setChecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState(false);
  const [formError, setFormError] = useState('');
  const refresh = useCallback(async () => { try { const [monitorResponse, checkResponse] = await Promise.all([monitorsApi.get(id), monitorsApi.checks(id)]); setMonitor(monitorResponse.monitor); setChecks(checkResponse.checks); setError(''); } catch (requestError) { setError(requestError.message); } finally { setLoading(false); } }, [id]);
  // The request settles asynchronously; React state changes after its response arrives.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { refresh(); }, [refresh]);
  async function runCheck() { setPending(true); setError(''); try { await monitorsApi.check(id); await refresh(); } catch (requestError) { setError(requestError.message); } finally { setPending(false); } }
  async function save(values) { setPending(true); setFormError(''); try { await monitorsApi.update(id, values); setEditing(false); await refresh(); } catch (requestError) { setFormError(requestError.message); } finally { setPending(false); } }
  async function remove() { if (!window.confirm('Delete this monitor and its check history?')) return; try { await monitorsApi.remove(id); navigate('/monitors'); } catch (requestError) { setError(requestError.message); } }

  if (loading) return <div className="panel loading-panel"><span className="spinner" /> Loading monitor…</div>;
  if (error && !monitor) return <div className="form-message form-message-error">{error} <button onClick={() => navigate('/monitors')}>Back to monitors</button></div>;
  if (!monitor) return null;
  const currentStatus = !monitor.isActive ? 'paused' : !checks.length ? 'pending' : checks[0].success ? 'up' : 'down';
  const uptime = checks.length ? `${((checks.filter((check) => check.success).length / checks.length) * 100).toFixed(2)}%` : '—';
  return <section><PageHeader eyebrow={<button className="breadcrumb-button" onClick={() => navigate('/monitors')}>MONITORS /</button>} title={monitor.name} description={monitor.url} action={<><button className="button button-secondary" onClick={() => setEditing((value) => !value)}>Edit monitor</button><button className="button button-primary" disabled={pending} onClick={runCheck}><Icon name="pulse" size={16} /> {pending ? 'Checking…' : 'Check now'}</button></>} />
    {error && <div className="form-message form-message-error page-alert">{error}</div>}{editing && <MonitorForm initial={monitor} onSubmit={save} onCancel={() => setEditing(false)} pending={pending} error={formError} />}
    <div className="detail-overview"><div className="panel detail-status"><span className="eyebrow">CURRENT STATUS</span><StatusPill status={currentStatus} /><span className="detail-subtle">Last checked {monitor.lastCheckedAt ? new Date(monitor.lastCheckedAt).toLocaleString() : 'not yet'}</span></div><div className="panel detail-stat"><span className="eyebrow">90 DAY UPTIME</span><strong>{monitor.uptimePercent == null ? uptime : `${monitor.uptimePercent}%`}</strong><span className="detail-subtle">Based on recorded checks</span></div><div className="panel detail-stat"><span className="eyebrow">CHECK INTERVAL</span><strong>{monitor.intervalMinutes} min</strong><span className="detail-subtle">{monitor.visibility === 'public' ? 'Shown on public status page' : 'Private monitor'}</span></div></div>
    <section className="panel chart-panel"><div className="panel-heading"><div><p className="eyebrow">PERFORMANCE</p><h2>Response time</h2></div><span className="chart-unit">Milliseconds</span></div><Suspense fallback={<div className="chart-empty">Loading response chart…</div>}><ResponseChart checks={checks} /></Suspense></section>
    <section className="panel check-history"><div className="panel-heading"><div><p className="eyebrow">CHECK HISTORY</p><h2>Recent checks</h2></div><button className="button button-quiet" onClick={() => monitorsApi.update(id, { isActive: !monitor.isActive }).then(refresh)}>{monitor.isActive ? 'Pause monitor' : 'Resume monitor'}</button></div>{checks.length ? <div className="table-wrap"><table><thead><tr><th>Result</th><th>Status code</th><th>Response time</th><th>Checked at</th></tr></thead><tbody>{checks.slice(0, 30).map((check) => <tr key={check.id || check._id}><td><span className={`check-result ${check.success ? 'is-success' : 'is-failure'}`}><i />{check.success ? 'Success' : 'Failure'}</span></td><td>{check.statusCode || '—'}</td><td>{check.responseTimeMs} ms</td><td>{new Date(check.checkedAt).toLocaleString()}</td></tr>)}</tbody></table></div> : <div className="chart-empty">No checks have been recorded yet. Run one now to get started.</div>}</section>
    <div className="danger-zone"><div><strong>Remove monitor</strong><span>Delete this monitor and its saved history.</span></div><button className="button button-danger" onClick={remove}>Delete monitor</button></div>
  </section>;
}
