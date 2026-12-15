import { useState, type FormEvent } from 'react';
import { Lock, Mail, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { CS_LOGO_LIGHT } from '../data/csBrand';
import { sendResetEmail, signInWithEmail } from '../utils/firebase';

function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email address or password. Contact your administrator if you need an account.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact your administrator.';
    case 'auth/too-many-requests':
      return 'Too many failed sign-in attempts. Please wait a few minutes and try again.';
    case 'auth/operation-not-allowed':
      return 'Email and password sign-in is not enabled yet in Firebase Console.';
    default:
      return err instanceof Error ? err.message : 'Unable to sign in. Please try again.';
  }
}

export function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'reset'>('signin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResetSent(false);
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        await sendResetEmail(email);
        setResetSent(true);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F6F6] text-[#151515] flex flex-col">
      <div className="h-[4px] bg-[#ED591F] w-full" />

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-[#CFCFCF] rounded-lg shadow-sm overflow-hidden">
          <div className="px-6 pt-7 pb-5 border-b border-[#ECECEC] bg-white">
            <img
              src={CS_LOGO_LIGHT}
              alt="CentralSquare Technologies"
              className="h-8 w-auto block mb-3"
            />
            <h1 className="cs-font-header text-[22px] tracking-wide uppercase text-[#151515] leading-tight">
              Pro Suite Custom Form Builder
            </h1>
            <p className="text-xs text-[#666666] mt-1">
              {mode === 'signin'
                ? 'Sign in with your team account to access the workspace and shared form library.'
                : 'Enter your account email and we will send you a password reset link.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="flex items-start gap-2.5 p-3 rounded bg-red-50 border border-red-200 text-red-800 text-xs leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {resetSent && (
              <div className="flex items-start gap-2.5 p-3 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs leading-relaxed">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Password reset email sent. Check your inbox and return here to sign in.</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#333333] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@centralsquare.com"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-[#CFCFCF] rounded focus:outline-none focus:border-[#ED591F] bg-white"
                />
              </div>
            </div>

            {mode === 'signin' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[#333333]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError(null);
                      setResetSent(false);
                    }}
                    className="text-xs text-[#0A65E6] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-[#CFCFCF] rounded focus:outline-none focus:border-[#ED591F] bg-white"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full cs-font-sub inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded bg-[#ED591F] hover:bg-[#D64B14] text-white text-sm font-bold tracking-wide transition disabled:opacity-50"
            >
              {loading
                ? mode === 'signin'
                  ? 'Signing in...'
                  : 'Sending reset link...'
                : mode === 'signin'
                  ? 'Sign In'
                  : 'Send Reset Link'}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setResetSent(false);
                }}
                className="w-full text-center text-xs text-[#333333] hover:text-[#ED591F] pt-1"
              >
                Back to Sign In
              </button>
            )}
          </form>

          <div className="px-6 py-3 bg-[#F6F6F6] border-t border-[#ECECEC] text-[11px] text-[#666666] text-center">
            Accounts are managed by your administrator in Firebase Console.
          </div>
        </div>
      </div>
    </div>
  );
}
