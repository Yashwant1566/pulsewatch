import { useState } from 'react';
import { useAuth } from './AuthProvider';
import { BrandMark, Icon } from '../../components/Icons';

export default function AuthScreen({ mode, navigate, sessionError = '' }) {
  const isRegister = mode === 'register';
  const { signIn, register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setPending(true);
    try {
      await (isRegister ? register : signIn)({ email, password });
      navigate('/');
    } catch (requestError) {
      setError(requestError.message || 'Something went wrong. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth-layout">
      <aside className="auth-story">
        <a className="brand brand-light" href="/login" onClick={(event) => { event.preventDefault(); navigate('/login'); }}>
          <BrandMark />
          <span>pulsewatch</span>
        </a>

        <div className="auth-story-copy">
          <p className="eyebrow eyebrow-light">UPTIME, WITH CLARITY</p>
          <h1>Know before your customers do.</h1>
          <p className="auth-story-description">
            A calmer way to keep an eye on every service that matters to your business.
          </p>
        </div>

        <div className="signal-card" aria-hidden="true">
          <div className="signal-card-heading"><span>Service health</span><span className="signal-live"><i /> Monitoring ready</span></div>
          <div className="signal-chart">
            <div className="chart-lines"><i /><i /><i /></div>
            <svg viewBox="0 0 440 112" preserveAspectRatio="none">
              <defs>
                <linearGradient id="signalFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#75d8b7" stopOpacity=".28" />
                  <stop offset="100%" stopColor="#75d8b7" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 80 C34 77 37 62 71 66 S112 89 147 70 S188 57 218 60 S256 84 286 59 S328 46 354 50 S389 55 414 33 L440 38 V112 H0Z" fill="url(#signalFill)" />
              <path d="M0 80 C34 77 37 62 71 66 S112 89 147 70 S188 57 218 60 S256 84 286 59 S328 46 354 50 S389 55 414 33 L440 38" fill="none" stroke="#83e0bd" strokeWidth="2.5" />
            </svg>
          </div>
          <div className="signal-card-footer"><span>Always know where you stand</span><span>● &nbsp;Ready for your first monitor</span></div>
        </div>

        <p className="auth-story-footnote">Simple monitoring for the things you build.</p>
      </aside>

      <section className="auth-main">
        <div className="auth-mobile-brand brand">
          <BrandMark />
          <span>pulsewatch</span>
        </div>
        <div className="auth-form-wrap">
          <div className="auth-heading">
            <span className="auth-heading-icon"><Icon name="lock" size={19} /></span>
            <p className="eyebrow">{isRegister ? 'GET STARTED' : 'WELCOME BACK'}</p>
            <h2>{isRegister ? 'Create your account' : 'Sign in to PulseWatch'}</h2>
            <p>{isRegister ? 'Set up your workspace and get ready to monitor.' : 'Your services are waiting for you.'}</p>
          </div>

          {sessionError && <div className="form-message form-message-warning" role="status">{sessionError}</div>}
          {error && <div className="form-message form-message-error" role="alert">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              maxLength={254}
            />

            <div className="password-label-row">
              <label htmlFor="auth-password">Password</label>
              {!isRegister && <span>At least 8 characters</span>}
            </div>
            <input
              id="auth-password"
              type="password"
              name="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              placeholder={isRegister ? 'Create a strong password' : 'Enter your password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={isRegister ? 8 : undefined}
              maxLength={128}
            />

            <button className="button button-primary auth-submit" type="submit" disabled={pending}>
              {pending ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
              {!pending && <Icon name="arrow" size={17} />}
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New to PulseWatch?'}{' '}
            <button type="button" onClick={() => { setError(''); navigate(isRegister ? '/login' : '/register'); }}>
              {isRegister ? 'Sign in' : 'Create an account'}
            </button>
          </p>
          <p className="auth-security"><Icon name="lock" size={14} /> Your session is protected with a secure, HTTP-only cookie.</p>
        </div>
        <p className="auth-legal">By continuing, you agree to use PulseWatch responsibly.</p>
      </section>
    </main>
  );
}
