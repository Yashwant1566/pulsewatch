import { useState } from 'react';
import { BrandMark, Icon } from '../components/Icons';

const navigation = [
  { label: 'Overview', href: '/', icon: 'dashboard' },
  { label: 'Monitors', href: '/monitors', icon: 'monitor' },
  { label: 'Incidents', href: '/incidents', icon: 'incident' },
  { label: 'Alert channels', href: '/alerts', icon: 'alerts' },
];

function NavItem({ item, path, navigate }) {
  const active = item.href === '/'
    ? path === '/'
    : path === item.href || path.startsWith(`${item.href}/`);

  return (
    <a
      className={`sidebar-link${active ? ' is-active' : ''}`}
      href={item.href}
      aria-current={active ? 'page' : undefined}
      onClick={(event) => { event.preventDefault(); navigate(item.href); }}
    >
      <Icon name={item.icon} size={18} />
      <span>{item.label}</span>
    </a>
  );
}

export default function AppShell({ user, path, navigate, onSignOut, children }) {
  const [logoutPending, setLogoutPending] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const initials = (user?.email || 'P').slice(0, 1).toUpperCase();

  async function handleSignOut() {
    setLogoutPending(true);
    setLogoutError('');
    try {
      await onSignOut();
      navigate('/login');
    } catch (error) {
      setLogoutError(error.message || 'Could not sign out. Please try again.');
    } finally {
      setLogoutPending(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand brand-light sidebar-brand" href="/" onClick={(event) => { event.preventDefault(); navigate('/'); }}>
          <BrandMark />
          <span>pulsewatch</span>
        </a>

        <div className="sidebar-caption">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map((item) => <NavItem key={item.href} item={item} path={path} navigate={navigate} />)}
          <div className="sidebar-divider" />
          <NavItem item={{ label: 'Public status page', href: `/status/${user?.statusPageSlug || 'demo'}`, icon: 'globe' }} path={path} navigate={navigate} />
        </nav>

        <div className="sidebar-bottom">
          <a className="workspace-note" href="/api/docs" target="_blank" rel="noreferrer"><span className="workspace-note-dot" /> API documentation <Icon name="arrow" size={13} /></a>
          <div className="sidebar-profile">
            <span className="avatar">{initials}</span>
            <span className="profile-email" title={user?.email}>{user?.email}</span>
            <button className="icon-button signout-button" type="button" onClick={handleSignOut} disabled={logoutPending} aria-label="Sign out" title="Sign out">
              <Icon name="arrow" size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-context"><span className="topbar-context-dot" /> Workspace <span className="topbar-chevron">/</span> <span className="topbar-current">{path === '/' ? 'Overview' : navigation.find((item) => item.href === path)?.label || 'PulseWatch'}</span></div>
          <div className="topbar-actions">
            <button className="button button-quiet topbar-status" type="button" onClick={() => navigate(`/status/${user?.statusPageSlug || 'demo'}`)}>
              <Icon name="globe" size={16} /> View status page <Icon name="arrow" size={14} />
            </button>
            <span className="avatar avatar-small" aria-label={`Signed in as ${user?.email}`}>{initials}</span>
          </div>
        </header>

        <main className="page-content">
          {logoutError && <div className="form-message form-message-error logout-error" role="alert">{logoutError}</div>}
          {children}
        </main>
        <footer className="app-footer"><span>PulseWatch</span><span>Know before your customers do.</span></footer>
      </div>
    </div>
  );
}
