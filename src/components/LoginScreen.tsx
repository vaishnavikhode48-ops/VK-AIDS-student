import { useState, FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';
import { Wordmark } from './Brand';
import { api } from '../lib/api';
import { isValidBtId, normalizeBtId } from '../lib/utils';

interface LoginScreenProps {
  initialMode?: 'student' | 'admin';
  pendingItemNotice?: boolean;
  onStudentLogin: (studentId: string) => void;
  onAdminLogin: (adminKey: string, items: import('../types').Item[]) => void;
  onCancelAdminHash?: () => void;
}

export function LoginScreen({
  initialMode = 'student',
  pendingItemNotice = false,
  onStudentLogin,
  onAdminLogin,
  onCancelAdminHash,
}: LoginScreenProps) {
  const [mode, setMode] = useState<'student' | 'admin'>(initialMode);
  const [btId, setBtId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStudentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const normalized = normalizeBtId(btId);
    if (!normalized) {
      setError('Enter your BT ID (for example, 24BT0076).');
      return;
    }

    if (normalized === 'ADMIN') {
      await handleAdminPromptTrigger();
      return;
    }

    if (!isValidBtId(btId)) {
      setError('Enter a valid BT ID starting with 24BT, 25BT, or 26BT followed by 3 or 4 digits (not all zeros).');
      return;
    }

    setLoading(true);
    try {
      const res = await api.login(normalized);
      if (!res.ok) {
        setError(res.error || 'Could not sign in. Please try again.');
        return;
      }
      if (res.isAdmin) {
        setMode('admin');
        setError('');
        setAdminPassword('');
        return;
      }
      onStudentLogin(normalized);
    } catch {
      setError('Could not connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminPromptTrigger = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.login('ADMIN');
      if (!res.ok) {
        setError(res.error || 'Could not reach admin sign-in.');
        return;
      }
      setMode('admin');
      setAdminPassword('');
    } catch {
      setError('Could not connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!adminPassword) {
      setError('Enter the admin password.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.adminList(adminPassword);
      if (!res.ok) {
        setError(res.error || 'Incorrect password.');
        return;
      }
      onAdminLogin(adminPassword, res.items ?? []);
    } catch {
      setError('Could not connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const switchToStudent = () => {
    setMode('student');
    setAdminPassword('');
    setError('');
    onCancelAdminHash?.();
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="rounded-3xl bg-gradient-to-br from-[#3B5F7A] via-[#4C7594] to-[#5983A3] px-6 py-7 text-white shadow-soft">
          <Wordmark variant="light" />
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-balance">
            {mode === 'admin' ? 'Admin verification' : 'Welcome back to campus'}
          </h1>
          <p className="mt-1.5 text-sm text-white/85 leading-relaxed">
            {mode === 'admin'
              ? 'Enter the admin password to review reports, moderate posts, and export records.'
              : 'Sign in with your BT ID to browse, report, and reunite lost campus items.'}
          </p>
        </div>

        <div className="-mt-4 mx-2 sm:mx-0 bg-white rounded-3xl p-6 sm:p-7 shadow-soft">
          {pendingItemNotice && mode === 'student' && (
            <div className="mb-5 rounded-2xl bg-[#ECF2F6] px-4 py-3 text-xs sm:text-sm text-[#2C4A61] leading-relaxed">
              Sign in with your BT ID to view the shared item.
            </div>
          )}

          {mode === 'student' ? (
            <form onSubmit={handleStudentSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="bt-id-input" className="block text-sm font-semibold text-[#1C2A36] mb-1.5">
                  Student BT ID
                </label>
                <input
                  id="bt-id-input"
                  type="text"
                  inputMode="text"
                  autoComplete="username"
                  autoCapitalize="characters"
                  placeholder="e.g. 24BT0076"
                  value={btId}
                  onChange={(e) => {
                    setBtId(e.target.value);
                    if (error) setError('');
                  }}
                  disabled={loading}
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-[#F6F8FA] text-[#1C2A36] text-base placeholder:text-[#64748B]/70 border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:border-[#4C7594] focus:bg-white transition-all"
                />
                <p className="mt-2 text-xs text-[#64748B] leading-relaxed">
                  Accepts <span className="font-medium text-[#4E6273]">24BT</span>,{' '}
                  <span className="font-medium text-[#4E6273]">25BT</span>, or{' '}
                  <span className="font-medium text-[#4E6273]">26BT</span> followed by 3–4 digits. No campus code is needed to browse.
                </p>
              </div>

              {error && (
                <div role="alert" className="flex items-start gap-2.5 rounded-2xl bg-[#FDECEC] text-[#A9261C] px-4 py-3 text-sm leading-snug">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] px-5 rounded-2xl bg-[#4C7594] hover:bg-[#3B5F7A] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? 'Signing in…' : 'Continue'}</span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>

              <div className="pt-3 border-t border-[#1C2A36]/8 flex justify-center">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleAdminPromptTrigger}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3 text-sm font-medium text-[#4E6273] hover:text-[#1C2A36] transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#4C7594]" />
                  <span>Signing in as admin?</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleAdminSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="admin-password-input" className="block text-sm font-semibold text-[#1C2A36] mb-1.5">
                  Admin password
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" aria-hidden="true">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    id="admin-password-input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter admin password"
                    value={adminPassword}
                    onChange={(e) => {
                      setAdminPassword(e.target.value);
                      if (error) setError('');
                    }}
                    disabled={loading}
                    className="w-full min-h-[48px] pl-10 pr-12 rounded-2xl bg-[#F6F8FA] text-[#1C2A36] text-base placeholder:text-[#64748B]/70 border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:border-[#4C7594] focus:bg-white transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#4E6273] hover:bg-[#ECF2F6] transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="mt-2 text-xs text-[#64748B]">
                  Your password stays in memory only and clears when you log out or close the tab.
                </p>
              </div>

              {error && (
                <div role="alert" className="flex items-start gap-2.5 rounded-2xl bg-[#FDECEC] text-[#A9261C] px-4 py-3 text-sm leading-snug">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] px-5 rounded-2xl bg-[#4C7594] hover:bg-[#3B5F7A] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? 'Verifying…' : 'Open Admin Panel'}</span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>

              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  disabled={loading}
                  onClick={switchToStudent}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3 text-sm font-medium text-[#4E6273] hover:text-[#1C2A36] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to student sign-in</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
