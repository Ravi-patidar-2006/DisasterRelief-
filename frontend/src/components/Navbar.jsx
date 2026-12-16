import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, notifications, markRead } = useAuth();
  const [showNotif, setShowNotif] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read_status).length;

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'ngo'
      ? '/ngo'
      : user?.role === 'volunteer'
      ? '/volunteer'
      : '/my-requests';

  const navLink = (to, label) => {
    const active = location.pathname === to;
    return (
      <Link
        to={to}
        className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
          active
            ? 'bg-sky-500/20 text-sky-300'
            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2.5">
          <img
            src="/disaster-relief-logo.png"
            alt="DisasterRelief Logo"
            className="h-10 w-auto rounded-lg bg-white p-0.5 object-contain shadow-lg"
          />
          <div>
            <span className="text-lg font-bold tracking-tight text-white">DisasterRelief</span>
            <p className="hidden text-[11px] text-slate-400 sm:block">Coordinated Emergency Response</p>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1.5">
          {navLink('/', 'Home')}
          {navLink('/map', 'Live Map')}
          <Link
            to="/report"
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white shadow hover:bg-rose-500 transition"
          >
            <ShieldAlert className="h-4 w-4" /> Report Need
          </Link>
          {user && navLink(dashboardPath, 'Dashboard')}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="relative">
                <button
                  onClick={() => setShowNotif((v) => !v)}
                  className="relative rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-200 hover:bg-slate-700"
                  title="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {showNotif && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-700 bg-slate-900 p-3 shadow-2xl">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Live Notifications
                      </span>
                      <button
                        onClick={() => setShowNotif(false)}
                        className="text-xs text-slate-400 hover:text-white"
                      >
                        Close
                      </button>
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-500">No notifications yet.</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => !n.read_status && markRead(n.id)}
                            className={`cursor-pointer rounded-lg border p-2.5 text-xs ${
                              n.read_status
                                ? 'border-slate-800 bg-slate-950/50 text-slate-400'
                                : 'border-sky-500/40 bg-sky-950/30 text-slate-100'
                            }`}
                          >
                            <div className="font-semibold">{n.title}</div>
                            <p className="mt-0.5 text-slate-300">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="text-right leading-tight">
                <div className="text-xs font-semibold text-white">{user.name}</div>
                <div className="text-[10px] uppercase tracking-wider text-sky-400">{user.role}</div>
              </div>
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" /> Logout
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-sky-500"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
