import React, { useEffect, useState } from 'react';
import { apiFetch, resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import MapView from '../components/MapView';

export default function AdminDashboard() {
  const { liveEvents } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [orgs, setOrgs] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [logs, setLogs] = useState([]);
  const [tab, setTab] = useState('overview');
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [pwStatus, setPwStatus] = useState({ type: '', msg: '' });

  const loadAll = async () => {
    const [an, o, v, r, s, l] = await Promise.all([
      apiFetch('/analytics/dashboard').catch(() => null),
      apiFetch('/organizations').catch(() => []),
      apiFetch('/volunteers').catch(() => []),
      apiFetch('/requests?scope=all').catch(() => []),
      apiFetch('/shelters?include_unverified=true').catch(() => []),
      apiFetch('/activity-logs').catch(() => []),
    ]);
    setAnalytics(an);
    setOrgs(o);
    setVolunteers(v);
    setRequests(r);
    setShelters(s);
    setLogs(l);
  };

  useEffect(() => {
    loadAll();
  }, [liveEvents]);

  const verifyOrg = async (id, status) => {
    await apiFetch(`/organizations/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verification_status: status }),
    });
    loadAll();
  };

  const verifyVolunteer = async (id, status) => {
    await apiFetch(`/volunteers/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verification_status: status }),
    });
    loadAll();
  };

  const updateRequest = async (id, status) => {
    await apiFetch(`/requests/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadAll();
  };

  const verifyShelter = async (id, verified) => {
    await apiFetch(`/shelters/${id}/verify?verified=${verified}`, { method: 'PATCH' });
    loadAll();
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwStatus({ type: '', msg: '' });
    if (pwForm.new_password !== pwForm.confirm_password) {
      setPwStatus({ type: 'error', msg: 'New password and confirm password do not match.' });
      return;
    }
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: pwForm.current_password,
          new_password: pwForm.new_password,
        }),
      });
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
      setPwStatus({ type: 'ok', msg: 'Admin password updated successfully. Use your new password next time you log in.' });
      loadAll();
    } catch (err) {
      setPwStatus({ type: 'error', msg: err.message });
    }
  };

  const summary = analytics?.summary || {};

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Admin Command & Analytics</h1>
          <p className="text-sm text-slate-400">
            Verify NGOs and volunteers, moderate emergency reports, monitor map, and inspect audit logs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['overview', 'moderation', 'verifications', 'logs', 'password'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize ${
                tab === t
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {t === 'password' ? 'Admin Password' : t}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ['Total Requests', summary.total_requests ?? 0, 'text-white'],
          ['Pending Review', summary.pending_requests ?? 0, 'text-amber-400'],
          ['Completed Aid', summary.completed_requests ?? 0, 'text-emerald-400'],
          ['Verified NGOs', summary.verified_ngos ?? 0, 'text-sky-400'],
          ['Verified Volunteers', summary.verified_volunteers ?? 0, 'text-indigo-400'],
        ].map(([label, val, color]) => (
          <div key={label} className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="text-xs text-slate-400">{label}</div>
            <div className={`mt-1 text-2xl font-extrabold ${color}`}>{val}</div>
          </div>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <h2 className="mb-3 text-sm font-bold text-white">Operations Live Map (All Requests & Shelters)</h2>
            <MapView height="420px" requests={requests} shelters={shelters} />
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-sm font-bold text-white">Requests by Category</h2>
            {Object.entries(analytics?.requests_by_category || {}).map(([cat, count]) => {
              const pct = Math.round((count / Math.max(1, summary.total_requests || 1)) * 100);
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="capitalize text-slate-300">{cat}</span>
                    <span className="font-semibold text-white">{count} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800">
                    <div className="h-2 rounded-full bg-sky-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}

            <h2 className="pt-4 text-sm font-bold text-white">Resources Stockpile</h2>
            <div className="space-y-1.5 text-xs text-slate-300">
              {Object.entries(analytics?.resources_by_type || {}).map(([type, qty]) => (
                <div key={type} className="flex justify-between rounded-lg bg-slate-950 px-3 py-2">
                  <span className="capitalize">{type.replace('_', ' ')}</span>
                  <span className="font-bold text-emerald-400">{qty}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'moderation' && (
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="text-base font-bold text-white">Emergency Request Moderation</h2>
          {requests.map((r) => (
            <div key={r.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-white text-sm">
                  #{r.id}: {r.title}
                </div>
                <div className="flex gap-2">
                  <StatusBadge value={r.category} />
                  <StatusBadge value={r.urgency} />
                  <StatusBadge value={r.status} />
                </div>
              </div>
              <p className="mt-1 text-xs text-slate-300">{r.description}</p>
              <div className="mt-1.5 flex flex-wrap gap-4 text-[11px] text-slate-400">
                <span>Requester: <strong className="text-slate-200">{r.requester_name || 'Citizen'}</strong></span>
                {r.requester_phone && <span>Phone: {r.requester_phone}</span>}
                <span>Location: {r.location_label}</span>
                <span>People: {r.people_affected}</span>
              </div>
              {r.photo_url && (
                <img
                  src={resolveAssetUrl(r.photo_url)}
                  alt={`Request #${r.id} photo`}
                  className="mt-2.5 h-36 rounded-xl border border-slate-700 object-cover"
                />
              )}
              {r.ai_suggested_category && (
                <p className="mt-1 text-[11px] text-sky-400">
                  AI Note: {r.ai_reasoning}
                  {r.potential_duplicate_of_id ? ` • Possible duplicate of #${r.potential_duplicate_of_id}` : ''}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {r.status === 'pending' && (
                  <>
                    <button
                      onClick={() => updateRequest(r.id, 'verified')}
                      className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white"
                    >
                      Approve & Verify
                    </button>
                    <button
                      onClick={() => updateRequest(r.id, 'rejected')}
                      className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white"
                    >
                      Reject
                    </button>
                  </>
                )}
                {r.status !== 'completed' && r.status !== 'rejected' && (
                  <button
                    onClick={() => updateRequest(r.id, 'completed')}
                    className="rounded-lg border border-emerald-500/40 px-3 py-1 text-xs font-semibold text-emerald-300"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'verifications' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
            <h2 className="text-base font-bold text-white">NGOs ({orgs.length})</h2>
            {orgs.map((o) => (
              <div key={o.id} className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="font-bold text-white">{o.name}</span>
                  <StatusBadge value={o.verification_status} />
                </div>
                <div className="text-slate-400">{o.registration_number} • {o.city}</div>
                <div className="flex gap-2">
                  <button onClick={() => verifyOrg(o.id, 'verified')} className="rounded bg-emerald-600 px-2.5 py-1 text-white">Verify</button>
                  <button onClick={() => verifyOrg(o.id, 'rejected')} className="rounded bg-rose-600 px-2.5 py-1 text-white">Reject</button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Volunteers ({volunteers.length})</h2>
            {volunteers.map((v) => (
              <div key={v.id} className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="font-bold text-white">{v.user_name}</span>
                  <StatusBadge value={v.verification_status} />
                </div>
                <div className="text-slate-400">{v.skills}</div>
                <div className="flex gap-2">
                  <button onClick={() => verifyVolunteer(v.id, 'verified')} className="rounded bg-emerald-600 px-2.5 py-1 text-white">Verify</button>
                  <button onClick={() => verifyVolunteer(v.id, 'rejected')} className="rounded bg-rose-600 px-2.5 py-1 text-white">Reject</button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Shelters ({shelters.length})</h2>
            {shelters.map((s) => (
              <div key={s.id} className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="font-bold text-white">{s.name}</span>
                  <StatusBadge value={s.is_verified ? 'verified' : 'pending'} />
                </div>
                <div className="text-slate-400">{s.address}</div>
                <div className="flex gap-2">
                  <button onClick={() => verifyShelter(s.id, true)} className="rounded bg-emerald-600 px-2.5 py-1 text-white">Confirm Safe</button>
                  <button onClick={() => verifyShelter(s.id, false)} className="rounded bg-slate-700 px-2.5 py-1 text-white">Hide</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="mb-3 text-base font-bold text-white">Audit & Activity Logs</h2>
          <div className="space-y-2 max-h-[450px] overflow-y-auto text-xs">
            {logs.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5">
                <div>
                  <span className="font-semibold text-sky-300">{l.user_name}</span>{' '}
                  <span className="text-slate-400">({l.role})</span> —{' '}
                  <span className="font-medium text-white">{l.action}</span>
                  {l.details && <span className="text-slate-400"> • {l.details}</span>}
                </div>
                <span className="text-slate-500">{new Date(l.timestamp).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'password' && (
        <form onSubmit={handlePasswordChange} className="max-w-md space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div>
            <h2 className="text-base font-bold text-white">Set / Change Admin Password</h2>
            <p className="mt-1 text-xs text-slate-400">
              Create your own private password for <span className="text-slate-200">admin@disasterrelief.org</span>.
            </p>
          </div>
          {pwStatus.msg && (
            <div
              className={`rounded-xl border p-3 text-xs font-medium ${
                pwStatus.type === 'ok'
                  ? 'border-emerald-400/60 bg-emerald-900/60 text-emerald-100'
                  : 'border-rose-400/60 bg-rose-900/60 text-rose-100'
              }`}
            >
              {pwStatus.msg}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-300">Current Password</label>
            <input
              type="password"
              required
              value={pwForm.current_password}
              onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              placeholder="Current password (default: Relief@123)"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">New Custom Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.new_password}
              onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              placeholder="At least 6 characters"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.confirm_password}
              onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              placeholder="Re-enter new password"
            />
          </div>
          <button className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-500">
            Save Admin Password
          </button>
        </form>
      )}
    </div>
  );
}
