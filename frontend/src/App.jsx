import { useEffect } from 'react';
import { AuthProvider, useAuth } from './features/auth/AuthProvider';
import AuthScreen from './features/auth/AuthScreen';
import AppShell from './app/AppShell';
import { useNavigation } from './app/useNavigation';
import DashboardPage from './features/dashboard/DashboardPage';
import { MonitorDetailPage, MonitorsPage } from './features/monitors/MonitorPages';
import IncidentsPage from './features/incidents/IncidentsPage';
import AlertsPage from './features/alerts/AlertsPage';
import PublicStatusPage from './features/status/PublicStatusPage';

function Workspace() {
  const { path, navigate } = useNavigation();
  const { user, status, sessionError, signOut, retrySession } = useAuth();
  const publicMatch = path.match(/^\/status\/([^/]+)\/?$/);

  useEffect(() => {
    if (user && (path === '/login' || path === '/register')) navigate('/');
  }, [navigate, path, user]);

  if (publicMatch) return <PublicStatusPage slug={decodeURIComponent(publicMatch[1])} navigate={navigate} />;
  if (status === 'loading') return <div className="screen-loading"><span className="spinner" /><span>Loading your workspace</span></div>;
  if (status === 'error') return <main className="auth-layout"><section className="auth-main"><div className="form-message form-message-error">{sessionError}</div><button className="button button-primary" onClick={retrySession}>Try again</button></section></main>;
  if (!user) return <AuthScreen mode={path === '/register' ? 'register' : 'login'} navigate={navigate} />;

  let page;
  const detailMatch = path.match(/^\/monitors\/([^/]+)\/?$/);
  if (detailMatch) page = <MonitorDetailPage id={decodeURIComponent(detailMatch[1])} navigate={navigate} />;
  else if (path === '/monitors') page = <MonitorsPage navigate={navigate} />;
  else if (path === '/incidents') page = <IncidentsPage />;
  else if (path === '/alerts') page = <AlertsPage />;
  else page = <DashboardPage user={user} navigate={navigate} />;

  return <AppShell user={user} path={path} navigate={navigate} onSignOut={signOut}>{page}</AppShell>;
}

function App() {
  return <AuthProvider><Workspace /></AuthProvider>;
}

export default App;
