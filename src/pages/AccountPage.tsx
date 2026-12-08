import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  ShoppingBag,
  User,
} from 'lucide-react';
import { PageLayout } from '../components/layout';
import { PAGE_METADATA } from '../data';

/* ── Social provider config ───────────────────────────────────────── */
const SOCIAL_PROVIDERS = [
  {
    id: 'google',
    label: 'Continue with Google',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
      </svg>
    ),
    className: 'bg-white text-[#1a1a1a] hover:bg-gray-50 border border-gray-200',
  },
  {
    id: 'facebook',
    label: 'Continue with Facebook',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="#1877F2">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
      </svg>
    ),
    className: 'bg-[#1877F2] text-white hover:bg-[#166fe5] border border-[#1877F2]',
  },
  {
    id: 'apple',
    label: 'Continue with Apple',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="currentColor">
        <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/>
      </svg>
    ),
    className: 'bg-[#111] text-white hover:bg-black border border-white/15',
  },
] as const;

function SocialAuthDivider() {
  return (
    <div className="relative my-6 flex items-center gap-3" aria-hidden="true">
      <div className="h-px flex-1 bg-white/10" />
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/30">or continue with</span>
      <div className="h-px flex-1 bg-white/10" />
    </div>
  );
}

function SocialAuthButtons() {
  const handleSocialClick = (provider: string) => {
    alert(`${provider} sign-in coming soon. Social auth will be enabled in production.`);
  };

  return (
    <div className="space-y-3">
      {SOCIAL_PROVIDERS.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => handleSocialClick(p.label)}
          className={`inline-flex w-full items-center justify-center gap-3 rounded-full px-5 py-3 text-sm font-semibold transition-all duration-200 active:scale-[0.98] ${p.className}`}
        >
          <span className="flex shrink-0 items-center">{p.icon}</span>
          <span>{p.label}</span>
        </button>
      ))}
    </div>
  );
}

const ACCOUNT_STORAGE_KEY = 'insoleace_account_v1';

interface StoredCustomerSession {
  name: string;
  email: string;
  signedInAt: string;
}

function readStoredAccount(): StoredCustomerSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACCOUNT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof (parsed as StoredCustomerSession).email === 'string' &&
      typeof (parsed as StoredCustomerSession).name === 'string'
    ) {
      return parsed as StoredCustomerSession;
    }
    return null;
  } catch {
    return null;
  }
}

export interface AccountPageProps {
  mode?: 'account' | 'lost-password';
}

export function AccountPage({ mode }: AccountPageProps) {
  const location = useLocation();
  const isLostPassword =
    mode === 'lost-password' ||
    location.pathname.includes('lost-password');

  const meta = isLostPassword
    ? {
        title: 'Lost Password | InsoleAce',
        description:
          'Reset your InsoleAce customer account password using your username or email address.',
      }
    : PAGE_METADATA['/my-account/'];

  const [session, setSession] = useState<StoredCustomerSession | null>(() =>
    readStoredAccount()
  );
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');

  // Login form state
  const [loginIdentity, setLoginIdentity] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);

  // Lost password state
  const [resetIdentity, setResetIdentity] = useState('');
  const [resetSent, setResetSent] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setResetSent(null);
  }, [isLostPassword, authTab]);

  const persistSession = (next: StoredCustomerSession | null) => {
    setSession(next);
    try {
      if (next) {
        window.localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(ACCOUNT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const handleLoginSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!loginIdentity.trim() || !loginPassword.trim()) {
      setError('Please enter your username/email address and password.');
      return;
    }
    const cleanIdentity = loginIdentity.trim();
    const displayName = cleanIdentity.includes('@')
      ? cleanIdentity.split('@')[0]
      : cleanIdentity;
    persistSession({
      name: displayName,
      email: cleanIdentity.includes('@')
        ? cleanIdentity
        : `${cleanIdentity}@customer.insoleace.com`,
      signedInAt: new Date().toLocaleDateString('en-IN'),
    });
    setError(null);
  };

  const handleRegisterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!regName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    persistSession({
      name: regName.trim(),
      email: regEmail.trim(),
      signedInAt: new Date().toLocaleDateString('en-IN'),
    });
    setError(null);
  };

  const handleLostPasswordSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!resetIdentity.trim()) {
      setError('Please enter your username or email address.');
      return;
    }
    setError(null);
    setResetSent(
      `Password reset instructions have been prepared for "${resetIdentity.trim()}". Please check your inbox or contact info@insoleace.com for assistance.`
    );
  };

  return (
    <PageLayout title={meta.title} description={meta.description}>
      <section className="border-b border-white/10 bg-obsidian ambient-glow-obsidian">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex items-center gap-2 font-mono text-xs text-silver-muted"
          >
            <Link to="/" className="hover:text-teal">
              Home
            </Link>
            <span>/</span>
            <Link to="/my-account/" className="hover:text-teal">
              My Account
            </Link>
            {isLostPassword && (
              <>
                <span>/</span>
                <span className="text-bone">Lost Password</span>
              </>
            )}
          </nav>

          <h1 className="font-display text-3xl font-semibold tracking-tight text-bone sm:text-5xl">
            {isLostPassword ? 'Lost Password' : 'My Account'}
          </h1>
          <p className="mt-2 font-mono text-xs text-silver-muted">
            Manage your InsoleAce orders, saved footwear sizes, and account preferences
          </p>
        </div>
      </section>

      <section className="bg-charcoal">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          {isLostPassword ? (
            <div className="rounded-3xl border border-white/12 bg-[#15171E] p-6 shadow-2xl sm:p-8">
              <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-teal">
                <KeyRound className="h-4 w-4" />
                <span>Account Recovery</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-silver-muted">
                Lost your password? Please enter your username or email address. You will receive a link to create a new password via email.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-copper/60 bg-copper/15 px-4 py-3 text-xs text-bone"
                >
                  {error}
                </div>
              )}

              {resetSent && (
                <div
                  role="status"
                  data-testid="lost-password-confirmation"
                  className="mt-4 flex items-start gap-2 rounded-xl border border-emerald/50 bg-emerald/15 px-4 py-3 text-xs text-emerald"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{resetSent}</span>
                </div>
              )}

              <form
                onSubmit={handleLostPasswordSubmit}
                noValidate
                className="mt-5 space-y-4"
              >
                <div>
                  <label
                    htmlFor="lost-pw-identity"
                    className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                  >
                    Username or email *
                  </label>
                  <input
                    id="lost-pw-identity"
                    type="text"
                    value={resetIdentity}
                    onChange={(e) => setResetIdentity(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-4 py-3 text-sm text-bone focus:border-teal focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="submit"
                    className="rounded-full bg-copper px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
                  >
                    Reset password
                  </button>
                  <Link
                    to="/my-account/"
                    className="font-mono text-xs text-teal underline underline-offset-4 hover:text-alabaster"
                  >
                    Back to Log in
                  </Link>
                </div>
              </form>
            </div>
          ) : session ? (
            <div
              data-testid="account-dashboard"
              className="rounded-3xl border border-emerald/35 bg-[#15171E] p-6 shadow-2xl sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-teal/40 bg-teal/15 text-teal">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald">
                      Signed In
                    </span>
                    <h2 className="font-display text-2xl font-semibold text-bone">
                      Hello, {session.name}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => persistSession(null)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 font-mono text-xs text-bone transition hover:border-copper hover:text-copper"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Log out</span>
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-[#0D0E12] p-4">
                  <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-silver-muted">
                    Account Email
                  </div>
                  <div className="mt-1 text-sm font-medium text-bone">
                    {session.email}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0D0E12] p-4">
                  <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-silver-muted">
                    Fulfilment Workshop
                  </div>
                  <div className="mt-1 text-sm font-medium text-teal">
                    Meerut Orthotic Unit • Pan-India Shipping
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/products/"
                  className="inline-flex items-center gap-2 rounded-full bg-copper px-5 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Shop EVA &amp; MCR Insoles</span>
                </Link>
                <Link
                  to="/cart/"
                  className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-bone transition hover:border-teal hover:text-teal"
                >
                  View Cart
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-white/12 bg-[#15171E] p-6 shadow-2xl sm:p-8">
              {/* Tabs */}
              <div
                role="tablist"
                className="mb-6 flex gap-2 border-b border-white/10 pb-4"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'login'}
                  onClick={() => setAuthTab('login')}
                  className={`rounded-full border px-5 py-2 font-mono text-xs transition ${
                    authTab === 'login'
                      ? 'border-teal bg-teal text-ink font-semibold'
                      : 'border-white/15 bg-[#0D0E12] text-bone/85 hover:border-white/30'
                  }`}
                >
                  Log in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'register'}
                  onClick={() => setAuthTab('register')}
                  className={`rounded-full border px-5 py-2 font-mono text-xs transition ${
                    authTab === 'register'
                      ? 'border-teal bg-teal text-ink font-semibold'
                      : 'border-white/15 bg-[#0D0E12] text-bone/85 hover:border-white/30'
                  }`}
                >
                  Register
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-copper/60 bg-copper/15 px-4 py-3 text-xs text-bone"
                >
                  {error}
                </div>
              )}

              {authTab === 'login' ? (
                <form
                  onSubmit={handleLoginSubmit}
                  noValidate
                  data-testid="account-login-form"
                  className="space-y-4"
                >
                  <div>
                    <label
                      htmlFor="login-identity"
                      className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                    >
                      Username or email address *
                    </label>
                    <input
                      id="login-identity"
                      type="text"
                      value={loginIdentity}
                      onChange={(e) => setLoginIdentity(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-4 py-3 text-sm text-bone focus:border-teal focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                    >
                      Password *
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="login-password"
                        type={showLoginPw ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-[#0D0E12] py-3 pl-4 pr-11 text-sm text-bone focus:border-teal focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPw((v) => !v)}
                        aria-label={
                          showLoginPw ? 'Hide password' : 'Show password'
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-silver-muted hover:text-bone"
                      >
                        {showLoginPw ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-silver-muted">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-white/25 bg-[#0D0E12] accent-teal"
                      />
                      <span>Remember me</span>
                    </label>

                    <Link
                      to="/my-account/lost-password/"
                      className="font-mono text-xs text-teal underline underline-offset-4 hover:text-alabaster"
                    >
                      Lost your password?
                    </Link>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center rounded-full bg-copper px-6 py-3.5 text-sm font-semibold text-ink transition hover:bg-[#ff7f50] hover:shadow-[0_0_20px_rgba(205,133,63,0.35)] active:scale-[0.98]"
                  >
                    Log in
                  </button>

                  <SocialAuthDivider />
                  <SocialAuthButtons />
                </form>
              ) : (
                <form
                  onSubmit={handleRegisterSubmit}
                  noValidate
                  data-testid="account-register-form"
                  className="space-y-4"
                >
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                    >
                      Full Name *
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-4 py-3 text-sm text-bone focus:border-teal focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                    >
                      Email address *
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-4 py-3 text-sm text-bone focus:border-teal focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                    >
                      Password (min 6 characters) *
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="reg-password"
                        type={showRegPw ? 'text' : 'password'}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-[#0D0E12] py-3 pl-4 pr-11 text-sm text-bone focus:border-teal focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPw((v) => !v)}
                        aria-label={
                          showRegPw ? 'Hide password' : 'Show password'
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-silver-muted hover:text-bone"
                      >
                        {showRegPw ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-silver-muted">
                    Your personal data will be used to support your experience throughout this website in accordance with our{' '}
                    <Link
                      to="/privacy-policy/"
                      className="text-teal underline"
                    >
                      privacy policy
                    </Link>
                    .
                  </p>

                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center rounded-full bg-teal px-6 py-3.5 text-sm font-semibold text-ink transition hover:bg-[#5eead4] hover:shadow-[0_0_20px_rgba(94,234,212,0.3)] active:scale-[0.98]"
                  >
                    Register
                  </button>

                  <SocialAuthDivider />
                  <SocialAuthButtons />
                </form>
              )}
            </div>
          )}
        </div>
      </section>
    </PageLayout>
  );
}
export default AccountPage;
