import { useCallback, useEffect, useState } from 'react';
import { alertsApi } from '../../api/client';
import { Icon } from '../../components/Icons';
import PageHeader from '../../components/PageHeader';

export default function AlertsPage() {
  const [channels, setChannels] = useState([]);
  const [name, setName] = useState('');
  const [type, setType] = useState('discord');
  const [target, setTarget] = useState('');
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => { try { const response = await alertsApi.list(); setChannels(response.channels); setError(''); } catch (requestError) { setError(requestError.message); } finally { setLoading(false); } }, []);
  // The request settles asynchronously; React state changes after its response arrives.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { refresh(); }, [refresh]);
  async function addChannel(event) {
    event.preventDefault(); setPending(true); setError('');
    try { await alertsApi.create({ name, type, target }); setName(''); setTarget(''); await refresh(); }
    catch (requestError) { setError(requestError.message); }
    finally { setPending(false); }
  }
  async function remove(id) {
    try { await alertsApi.remove(id); setChannels((current) => current.filter((channel) => (channel.id || channel._id) !== id)); }
    catch (requestError) { setError(requestError.message); }
  }
  return <section><PageHeader eyebrow="NOTIFICATIONS" title="Alert channels" description="Choose where PulseWatch should reach you when a service needs attention." />
    {error && <div className="form-message form-message-error page-alert" role="alert">{error}</div>}
    <div className="alerts-layout"><section className="panel alert-list-panel"><div className="panel-heading"><div><p className="eyebrow">DELIVERY DESTINATIONS</p><h2>Connected channels</h2></div><span className="channel-count">{channels.length} active</span></div>
      {loading ? <div className="loading-panel"><span className="spinner" /> Loading channels…</div> : channels.length ? <div className="alert-channel-list">{channels.map((channel) => <article className="alert-channel" key={channel.id || channel._id}><span className={`channel-icon channel-icon-${channel.type}`}>{channel.type === 'discord' ? 'D' : '@'}</span><div className="alert-channel-copy"><strong>{channel.name}</strong><span>{channel.type === 'discord' ? 'Discord webhook' : 'Email'} · Connected</span></div><span className="channel-live"><i /> Enabled</span><button className="icon-button channel-remove" aria-label={`Remove ${channel.name}`} onClick={() => remove(channel.id || channel._id)}>×</button></article>)}</div> : <div className="alert-empty"><span className="empty-panel-icon"><Icon name="alerts" size={20} /></span><strong>No alert channels yet</strong><p>Add Discord or email so the right people hear when an incident opens or resolves.</p></div>}
      {channels.some((channel) => channel.type === 'email') && <p className="smtp-hint">Email delivery also needs SMTP credentials in the backend environment.</p>}
    </section>
    <form className="panel add-channel-panel" onSubmit={addChannel}><div className="panel-heading"><div><p className="eyebrow">NEW DESTINATION</p><h2>Add a channel</h2></div><span className="channel-add-icon"><Icon name="plus" size={18} /></span></div><label>Channel name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="On-call Discord" maxLength="80" required /></label><label>Channel type<select value={type} onChange={(event) => setType(event.target.value)}><option value="discord">Discord webhook</option><option value="email">Email recipient</option></select></label><label>{type === 'discord' ? 'Webhook URL' : 'Email address'}<input type={type === 'discord' ? 'url' : 'email'} value={target} onChange={(event) => setTarget(event.target.value)} placeholder={type === 'discord' ? 'https://discord.com/api/webhooks/…' : 'oncall@company.com'} required /></label><p className="form-hint">Destinations are private to your account. Webhook credentials are never returned by the API.</p><button className="button button-primary channel-submit" disabled={pending}>{pending ? 'Adding…' : 'Add alert channel'} <Icon name="arrow" size={15} /></button></form></div>
  </section>;
}
