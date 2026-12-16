import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { apiFetch, resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function RequesterDashboard() {
  const { liveEvents } = useAuth();
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    apiFetch('/requests?scope=mine')
      .then(setRequests)
      .catch(() => setRequests([]));
  }, [liveEvents]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">My Emergency Requests</h1>
          <p className="text-sm text-slate-400">Track verification, assigned teams, and resolution updates in real time.</p>
        </div>
        <Link
          to="/report"
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
        >
          <Plus className="h-4 w-4" /> New Request
        </Link>
      </div>

      <div className="space-y-4">
        {requests.map((r) => (
          <div key={r.id} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white">#{r.id}: {r.title}</h3>
              <div className="flex gap-2">
                <StatusBadge value={r.category} />
                <StatusBadge value={r.urgency} />
                <StatusBadge value={r.status} />
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-300">{r.description}</p>
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-400">
              <span>Location: {r.location_label}</span>
              <span>People Affected: {r.people_affected}</span>
              <span>Submitted: {new Date(r.created_at).toLocaleString()}</span>
            </div>
            {r.photo_url && (
              <img src={resolveAssetUrl(r.photo_url)} alt="Request evidence" className="mt-3 h-32 rounded-xl border border-slate-700 object-cover" />
            )}
            {r.completion_notes && (
              <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3 text-xs text-emerald-200">
                <strong>Resolution Note:</strong> {r.completion_notes}
              </div>
            )}
          </div>
        ))}
        {requests.length === 0 && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
            You haven't submitted any emergency requests yet.
          </div>
        )}
      </div>
    </div>
  );
}
