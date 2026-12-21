import { useCallback, useEffect, useState } from 'react';
import { incidentsApi } from '../../api/client';
import { Icon } from '../../components/Icons';
import PageHeader from '../../components/PageHeader';

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState('');
  const refresh = useCallback(async () => {
    try { const response = await incidentsApi.list(); setIncidents(response.incidents); setNotes(Object.fromEntries(response.incidents.map((incident) => [incident.id || incident._id, incident.notes || '']))); setError(''); }
    catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }, []);
  // The request settles asynchronously; React state changes after its response arrives.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { refresh(); }, [refresh]);
  async function save(id) {
    setSaving(id); setError('');
    try { const response = await incidentsApi.update(id, { notes: notes[id] || '' }); setIncidents((items) => items.map((item) => (item.id || item._id) === id ? response.incident : item)); }
    catch (requestError) { setError(requestError.message); }
    finally { setSaving(''); }
  }
  const open = incidents.filter((incident) => incident.status === 'open');
  const resolved = incidents.filter((incident) => incident.status === 'resolved');
  return <section><PageHeader eyebrow="RELIABILITY" title="Incidents" description="Understand downtime and follow each issue through resolution." />
    {error && <div className="form-message form-message-error page-alert" role="alert">{error} <button onClick={refresh}>Retry</button></div>}
    {loading ? <div className="panel loading-panel"><span className="spinner" /> Loading incidents…</div> : incidents.length ? <>
      {open.length > 0 && <section className="incident-section"><div className="section-label"><span className="section-label-dot section-label-open" />Open incidents <span>{open.length}</span></div><div className="incident-list">{open.map((incident) => <IncidentCard incident={incident} key={incident.id || incident._id} notes={notes} setNotes={setNotes} save={save} saving={saving} />)}</div></section>}
      {resolved.length > 0 && <section className="incident-section"><div className="section-label"><span className="section-label-dot section-label-resolved" />Resolved history <span>{resolved.length}</span></div><div className="incident-list">{resolved.map((incident) => <IncidentCard incident={incident} key={incident.id || incident._id} notes={notes} setNotes={setNotes} save={save} saving={saving} />)}</div></section>}
    </> : <div className="empty-panel"><span className="empty-panel-icon"><Icon name="check" size={22} /></span><h2>All clear for now</h2><p>Incidents open automatically after three failed checks. Resolved incidents and notes will stay here for your team.</p></div>}
  </section>;
}

function IncidentCard({ incident, notes, setNotes, save, saving }) {
  const id = incident.id || incident._id;
  return <article className="incident-card"><div className={`incident-card-mark ${incident.status === 'open' ? 'incident-card-mark-open' : ''}`}><Icon name={incident.status === 'open' ? 'incident' : 'check'} size={18} /></div><div className="incident-card-content"><div className="incident-card-heading"><div><h2>{incident.monitor?.name || 'Monitor removed'}</h2><p>{incident.monitor?.url || 'Incident history'}</p></div><span className={`incident-state ${incident.status === 'open' ? 'incident-state-open' : 'incident-state-resolved'}`}>{incident.status === 'open' ? 'Ongoing' : 'Resolved'}</span></div><div className="incident-meta"><span><Icon name="clock" size={14} /> Started {new Date(incident.openedAt).toLocaleString()}</span>{incident.resolvedAt && <span><Icon name="check" size={14} /> Recovered {new Date(incident.resolvedAt).toLocaleString()}</span>}{incident.status === 'resolved' && <strong>{incident.downtimeSeconds}s downtime</strong>}</div><div className="incident-note"><label htmlFor={`note-${id}`}>Team notes</label><div className="incident-note-row"><textarea id={`note-${id}`} rows="2" maxLength="2000" value={notes[id] || ''} onChange={(event) => setNotes((current) => ({ ...current, [id]: event.target.value }))} placeholder="Add context for your team…" /><button className="button button-secondary" disabled={saving === id || (notes[id] || '') === (incident.notes || '')} onClick={() => save(id)}>{saving === id ? 'Saving…' : 'Save note'}</button></div></div></div></article>;
}
