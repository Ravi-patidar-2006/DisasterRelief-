import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Citizen / Requester', email: 'requester@disasterrelief.org', role: 'requester' },
  { label: 'Volunteer', email: 'volunteer@disasterrelief.org', role: 'volunteer' },
  { label: 'Verified NGO', email: 'ngo@disasterrelief.org', role: 'ngo' },
];

export default function Login() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('user'); // 'user' | 'admin'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const routeByRole = (role) => {
    if (role === 'admin') return '/admin';
    if (role === 'ngo') return '/ngo';
    if (role === 'volunteer') return '/volunteer';
    return '/my-requests';
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setPassword('');
    setEmail(nextMode === 'admin' ? 'admin@disasterrelief.org' : '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (mode === 'admin' && user.role !== 'admin') {
        logout();
        setError('Access denied: Administrator account required.');
        return;
      }
      navigate(routeByRole(user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail) => {
    setError('');
    setLoading(true);
    try {
      const user = await login(demoEmail, 'Relief@123');
      navigate(routeByRole(user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 shadow-xl">
        {/* Mode Switcher */}
        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => switchMode('user')}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'user'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Citizen / Volunteer / NGO
          </button>
          <button
            type="button"
            onClick={() => switchMode('admin')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'admin'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Admin Login
          </button>
        </div>

        <h1 className="text-2xl font-bold text-white">
          {mode === 'admin' ? 'Admin Coordinator Sign In' : 'Sign in to DisasterRelief'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {mode === 'admin'
            ? 'Enter your administrator email and password to access the Admin Command dashboard.'
            : 'Access your role dashboard or report an emergency.'}
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300">
              {mode === 'admin' ? 'Admin Email' : 'Email'}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              placeholder={mode === 'admin' ? 'admin@disasterrelief.org' : 'you@example.com'}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">
              {mode === 'admin' ? 'Admin Password' : 'Password'}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              placeholder="••••••••"
            />
          </div>
          <button
            disabled={loading}
            className={`w-full rounded-xl py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${
              mode === 'admin'
                ? 'bg-indigo-600 hover:bg-indigo-500'
                : 'bg-sky-600 hover:bg-sky-500'
            }`}
          >
            {loading ? 'Signing in...' : mode === 'admin' ? 'Sign in as Admin' : 'Log in'}
          </button>
        </form>

        {mode === 'user' && (
          <>
            <div className="mt-6 border-t border-slate-800 pt-5">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Demo Logins (Password: Relief@123)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading}
                    onClick={() => quickLogin(acc.email)}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-left text-xs hover:border-sky-500 hover:bg-slate-800 transition"
                  >
                    <div className="font-semibold text-white">{acc.label}</div>
                    <div className="truncate text-[10px] text-slate-400">{acc.email}</div>
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-slate-400">
              New here?{' '}
              <Link to="/register" className="font-semibold text-sky-400 hover:underline">
                Create an account
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
