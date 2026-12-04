import { FormEvent, useState } from 'react';

export interface AuthUser { id: number; email: string; role: string }

function friendlyError(raw: string): string {
  if (!raw) return raw;
  const lower = raw.toLowerCase();
  if (lower.includes('already exists') || lower.includes('409')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (lower.includes('invalid email or password') || lower.includes('401')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (lower.includes('429') || lower.includes('rate limit') || lower.includes('too many')) {
    return 'Too many login or registration attempts. Please wait a minute and try again.';
  }
  if (lower.includes('special-use') || lower.includes('reserved') || lower.includes('valid email')) {
    return 'Please enter a valid email address (reserved domains like .local are not accepted).';
  }
  if (lower.includes('12 characters') || lower.includes('422')) {
    return 'Please enter a valid email and a password of at least 12 characters.';
  }
  if (lower.includes('unable to reach') || lower.includes('backend unavailable')) {
    return 'Backend Unavailable: could not reach the TraceMind API. Verify the FastAPI server is running.';
  }
  return raw;
}

export function AuthGate({
  onAuthenticated,
  initialError,
}: {
  onAuthenticated: (email: string, password: string, mode: 'login' | 'register') => Promise<void>;
  initialError?: string | null;
}) {
  const [mode,setMode]=useState<'login'|'register'>('login');
  const [email,setEmail]=useState(''); const [password,setPassword]=useState('');
  const [error,setError]=useState(initialError ?? ''); const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent) { event.preventDefault(); setBusy(true); setError(''); try { await onAuthenticated(email,password,mode); } catch(e) { setError(e instanceof Error?e.message:'Unable to sign in. Please try again.'); } finally { setBusy(false); } }
  return (
    <main className="min-h-screen grid place-items-center bg-[#faf9f5] text-[#141413] p-5">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-white border border-[#e8e6dc] p-8 shadow-[0_18px_48px_-12px_rgba(20,20,19,0.12)] space-y-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#d97757] font-heading font-semibold tracking-wider uppercase">TraceMind Incident Intelligence</p>
            <a
              href="/"
              className="text-xs font-heading font-medium text-[#5c5a54] hover:text-[#141413] underline underline-offset-2 transition-colors whitespace-nowrap"
            >
              ← Home
            </a>
          </div>
          <h1 className="text-2xl font-bold mt-2 text-[#141413]">{mode === 'login' ? 'Sign in to TraceMind' : 'Create your account'}</h1>
          <p className="text-[#5c5a54] text-sm mt-2">Your analysis history and telemetry data are private to your account.</p>
        </div>
        <label className="block text-sm font-medium text-[#141413]">
          Email address
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-lg bg-[#faf9f5] border border-[#b0aea5] p-3 text-[#141413] focus:border-[#d97757] focus:outline-none focus:ring-2 focus:ring-[#d97757]/25"
          />
        </label>
        <label className="block text-sm font-medium text-[#141413]">
          Password
          <input
            required
            minLength={12}
            maxLength={128}
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-lg bg-[#faf9f5] border border-[#b0aea5] p-3 text-[#141413] focus:border-[#d97757] focus:outline-none focus:ring-2 focus:ring-[#d97757]/25"
          />
          <span className="text-xs text-[#5c5a54] mt-1.5 block font-mono">At least 12 characters</span>
        </label>
        {error && <p role="alert" className="text-sm text-[#a54e31] bg-[#d97757]/12 border border-[#d97757]/40 rounded-lg p-2.5">{friendlyError(error)}</p>}
        <button
          disabled={busy}
          className="w-full rounded-lg bg-[#d97757] p-3 text-[#faf9f5] font-semibold hover:bg-[#c96646] transition-all shadow-md shadow-[#d97757]/25 disabled:opacity-50 cursor-pointer"
        >
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
        <button
          type="button"
          className="w-full text-sm text-[#3a648f] hover:text-[#141413] font-medium transition-colors cursor-pointer"
          onClick={() => {
            setError('');
            setMode(mode === 'login' ? 'register' : 'login');
          }}
        >
          {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
      </form>
    </main>
  );
}
