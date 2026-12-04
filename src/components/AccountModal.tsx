import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  MailCheck,
  RefreshCw,
  Shield,
  UserPlus,
  X,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { PAKISTAN_CITIES, formatPKR } from '../utils/dealership';
import {
  formatFirebaseAuthError,
  formatFirestoreTimestamp,
} from '../utils/firebaseHelpers';

interface AccountModalProps {
  isOpen: boolean;
  initialTab?: 'signin' | 'signup';
  onClose: () => void;
  onOpenAdminConsole: () => void;
}

export function AccountModal({
  isOpen,
  initialTab = 'signin',
  onClose,
  onOpenAdminConsole,
}: AccountModalProps) {
  const {
    user,
    userProfile,
    isAdmin,
    myBookings,
    myInstallmentRequests,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    resendVerificationEmail,
    refreshUserVerification,
    signOutUser,
    updateOwnProfile,
    cancelOwnBooking,
  } = useFirebase();

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>(initialTab);
  const [accountTab, setAccountTab] = useState<'profile' | 'bookings' | 'plans'>(
    'profile',
  );

  // Auth form fields
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState<string>('Lahore');

  // Profile edit fields
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('Lahore');

  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAuthMode(initialTab);
      setAuthError(null);
      setInfoMsg(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (userProfile) {
      setEditName(userProfile.displayName || '');
      setEditPhone(userProfile.phone || '');
      setEditCity(userProfile.city || 'Lahore');
    }
  }, [userProfile]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setBusy(true);
    setAuthError(null);
    setInfoMsg(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setInfoMsg(null);

    if (authMode === 'signup') {
      if (displayName.trim().length < 2) {
        setAuthError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (!email.trim().includes('@')) {
        setAuthError('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }
    } else {
      if (!email.trim() || !password) {
        setAuthError('Please enter both email and password.');
        return;
      }
    }

    setBusy(true);
    try {
      if (authMode === 'signup') {
        const res = await signUpWithEmail({
          displayName,
          email,
          password,
          phone,
          city,
        });
        if (res.needsVerification) {
          setInfoMsg(
            'Account created! A verification email was sent—please verify your email to unlock cloud bookings and saved installment plans.',
          );
        }
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editName.trim().length < 2) {
      setAuthError('Name must be at least 2 characters.');
      return;
    }
    setBusy(true);
    setAuthError(null);
    setInfoMsg(null);
    try {
      await updateOwnProfile({
        displayName: editName,
        phone: editPhone,
        city: editCity,
      });
      setInfoMsg('Profile saved to your New Asia Vehicle account.');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to save profile.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setBusy(true);
    setAuthError(null);
    try {
      await resendVerificationEmail();
      setInfoMsg('Verification email re-sent. Please check your inbox.');
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    setBusy(true);
    setAuthError(null);
    try {
      const ok = await refreshUserVerification();
      if (!ok) {
        setInfoMsg(
          'Email is still marked unverified. Click the link in your inbox, then refresh again.',
        );
      }
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutUser();
      setInfoMsg(null);
      setAuthError(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur-sm">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#D32F2F] uppercase">
              NEW ASIA VEHICLE · Customer &amp; Dealership Portal
            </p>
            <h2
              id="account-modal-title"
              className="font-display text-2xl font-bold uppercase text-[#0F172A]"
            >
              {!user
                ? authMode === 'signup'
                  ? 'Create Customer Account'
                  : 'Sign In to Your Account'
                : userProfile?.displayName || user.displayName || 'My Account'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6">
          {authError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#B71C1C]"
            >
              {authError}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* Signed-Out: Google + Email/Password Sign In & Sign Up */}
          {!user && (
            <div className="space-y-5">
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleLogin}
                className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-[#0F172A] shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-60"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="grow border-t border-slate-200" />
                <span className="mx-3 text-xs font-medium text-slate-400">
                  or with email &amp; password
                </span>
                <div className="grow border-t border-slate-200" />
              </div>

              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signin'}
                  onClick={() => {
                    setAuthMode('signin');
                    setAuthError(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold ${
                    authMode === 'signin'
                      ? 'bg-[#0F172A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signup'}
                  onClick={() => {
                    setAuthMode('signup');
                    setAuthError(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold ${
                    authMode === 'signup'
                      ? 'bg-[#0F172A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  New User Sign Up
                </button>
              </div>

              <form onSubmit={handleEmailAuth} className="space-y-4">
                {authMode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-fullname"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-fullname"
                      type="text"
                      required
                      placeholder="e.g. Muhammad Arhum"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                    >
                      Email Address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                    >
                      Password
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      placeholder="Min 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20"
                    />
                  </div>
                </div>

                {authMode === 'signup' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="auth-phone"
                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                      >
                        Mobile Number (Optional)
                      </label>
                      <input
                        id="auth-phone"
                        type="tel"
                        placeholder="0300-1234567"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#0F172A] placeholder:font-sans focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="auth-city"
                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                      >
                        City
                      </label>
                      <select
                        id="auth-city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20"
                      >
                        {PAKISTAN_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D32F2F] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B71C1C] disabled:opacity-60"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {busy
                      ? 'Please wait...'
                      : authMode === 'signup'
                        ? 'Create Account'
                        : 'Sign In'}
                  </span>
                </button>
              </form>
            </div>
          )}

          {/* Signed-In but Unverified Email Gate */}
          {user && !user.emailVerified && (
            <div className="space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-start gap-3">
                <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    Verify Your Email Address
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-amber-900">
                    Signed in as <strong>{user.email}</strong>. Please open the
                    verification link sent to your inbox to activate cloud
                    bookings and installment tracking.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCheckVerified}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>I&apos;ve Verified — Refresh</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleResendVerification}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <span>Resend Email</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}

          {/* Signed-In & Verified Customer Portal */}
          {user && user.emailVerified && (
            <div className="space-y-6">
              {/* Top Role & Admin Shortcut Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                <div>
                  <p className="text-xs text-slate-500">{user.email}</p>
                  <p className="mt-0.5 text-sm font-bold text-[#0F172A]">
                    Role:{' '}
                    <span className={isAdmin ? 'text-[#D32F2F]' : 'text-slate-700'}>
                      {isAdmin ? 'Dealership Admin' : 'Verified Customer'}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAdminConsole();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Shield className="h-3.5 w-3.5 text-[#F59E0B]" />
                      <span>Open Admin Console</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>

              {/* Account Tabs */}
              <div
                role="tablist"
                aria-label="Customer account sections"
                className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={accountTab === 'profile'}
                  onClick={() => setAccountTab('profile')}
                  className={`rounded-lg py-2 text-xs font-semibold ${
                    accountTab === 'profile'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  My Profile
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={accountTab === 'bookings'}
                  onClick={() => setAccountTab('bookings')}
                  className={`rounded-lg py-2 text-xs font-semibold ${
                    accountTab === 'bookings'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  My Bookings ({myBookings.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={accountTab === 'plans'}
                  onClick={() => setAccountTab('plans')}
                  className={`rounded-lg py-2 text-xs font-semibold ${
                    accountTab === 'plans'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Saved Plans ({myInstallmentRequests.length})
                </button>
              </div>

              {/* Tab 1: Profile */}
              {accountTab === 'profile' && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="profile-name"
                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                      >
                        Display Name
                      </label>
                      <input
                        id="profile-name"
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="profile-phone"
                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                      >
                        Phone Number
                      </label>
                      <input
                        id="profile-phone"
                        type="tel"
                        placeholder="0300-1234567"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#0F172A]"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="profile-city"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                    >
                      City
                    </label>
                    <select
                      id="profile-city"
                      value={editCity}
                      onChange={(e) => setEditCity(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A]"
                    >
                      {PAKISTAN_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-[#D32F2F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#B71C1C] disabled:opacity-60"
                  >
                    Save Profile
                  </button>
                </form>
              )}

              {/* Tab 2: My Bookings */}
              {accountTab === 'bookings' && (
                <div className="space-y-3">
                  {myBookings.length === 0 ? (
                    <p className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-600">
                      No test ride or quotation bookings yet. Use the booking
                      form on the showroom page to submit your first request.
                    </p>
                  ) : (
                    myBookings.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl border border-slate-200 bg-white p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-display text-base font-bold uppercase text-[#0F172A]">
                              {b.vehicleName}
                            </p>
                            <p className="text-xs text-slate-600">
                              {b.city} · {b.purpose} ·{' '}
                              {formatFirestoreTimestamp(b.createdAt)}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-semibold uppercase text-[#D32F2F]">
                            {b.status}
                          </span>
                        </div>
                        {b.adminNotes && (
                          <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                            Dealership Note: {b.adminNotes}
                          </p>
                        )}
                        {b.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => cancelOwnBooking(b.id)}
                            className="mt-3 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Cancel Request
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 3: Saved Installment Plans */}
              {accountTab === 'plans' && (
                <div className="space-y-3">
                  {myInstallmentRequests.length === 0 ? (
                    <p className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-600">
                      No saved installment plans yet. Click &quot;Save Plan to
                      My Account&quot; inside the PKR Installment Estimator.
                    </p>
                  ) : (
                    myInstallmentRequests.map((plan) => (
                      <div
                        key={plan.id}
                        className="rounded-xl border border-slate-200 bg-white p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-display text-base font-bold uppercase text-[#0F172A]">
                              {plan.vehicleName}
                            </p>
                            <p className="text-xs text-slate-600">
                              Down {plan.downPaymentPct}% (
                              {formatPKR(plan.downPaymentAmount)}) ·{' '}
                              {plan.tenureMonths} Months
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono text-sm font-bold text-[#D32F2F] tabular-nums">
                              {formatPKR(plan.monthlyInstallment)} / mo
                            </p>
                            <p className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                              {plan.status}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
