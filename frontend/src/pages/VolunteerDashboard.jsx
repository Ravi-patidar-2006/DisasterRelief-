import React, { useEffect, useState } from 'react';
import { ExternalLink, MapPin, Phone, Users } from 'lucide-react';
import { apiFetch, resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function VolunteerDashboard() {
  const { user, liveEvents } = useAuth();
  const [profile, setProfile] = useState({
    skills: 'First Aid, Water Rescue',
    availability: 'available',
    city: 'Kochi',
    user_phone: user?.phone || '',
    verification_status: 'pending',
  });
  const [tasks, setTasks] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState('en_route');
  const [msg, setMsg] = useState('');

  const loadData = async () => {
    try {
      const p = await apiFetch('/volunteers/profile');
      setProfile((prev) => ({ ...prev, ...p, user_phone: p.user_phone || '' }));
    } catch {
      // ignore if not created yet
    }
    const [t, a] = await Promise.all([
      apiFetch('/volunteers/tasks').catch(() => []),
      apiFetch('/assignments').catch(() => []),
    ]);
    setTasks(t);
    setAssignments(a);
  };

  useEffect(() => {
    loadData();
  }, [liveEvents]);

  const saveProfile = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      const updated = await apiFetch('/volunteers/profile', {
        method: 'POST',
        body: JSON.stringify({
          skills: profile.skills,
          availability: profile.availability,
          city: profile.city,
          phone: profile.user_phone,
        }),
      });
      setProfile(updated);
      setMsg('Volunteer profile & contact updated.');
    } catch (err) {
      setMsg(err.message);
    }
  };

  const acceptTask = async (requestId) => {
    setMsg('');
    try {
      await apiFetch('/assignments', {
        method: 'POST',
        body: JSON.stringify({ request_id: requestId, notes: 'Self-accepted by volunteer' }),
      });
      setMsg(`Accepted Request #${requestId}.`);
      loadData();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const openEditor = (a) => {
    setEditingId(a.id);
    setEditStatus(a.status);
    setEditNotes(a.notes || '');
  };

  const saveAssignmentEdit = async (e, id) => {
    e.preventDefault();
    setMsg('');
    try {
      await apiFetch(`/assignments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: editStatus, notes: editNotes }),
      });
      setEditingId(null);
      setMsg(`Updated Assignment #${id} (${editStatus}).`);
      loadData();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const quickUpdate = async (id, status) => {
    setMsg('');
    await apiFetch(`/assignments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Volunteer Dashboard</h1>
          <p className="text-sm text-slate-400">
            View full requester contact & location details, accept tasks, and edit progress notes.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-300">
          Verification: <StatusBadge value={profile.verification_status} />
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 p-3 text-sm text-sky-200">{msg}</div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={saveProfile} className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="text-base font-bold text-white">Edit My Volunteer Profile</h2>
          <div>
            <label className="block text-xs text-slate-300">Phone Number</label>
            <input
              value={profile.user_phone || ''}
              onChange={(e) => setProfile({ ...profile, user_phone: e.target.value })}
              placeholder="+91-98xxx-xxxxx"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">Skills (comma separated)</label>
            <input
              value={profile.skills}
              onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">Availability</label>
            <select
              value={profile.availability}
              onChange={(e) => setProfile({ ...profile, availability: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="available">Available</option>
              <option value="busy">Busy</option>
              <option value="offline">Offline</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-300">City / Zone</label>
            <input
              value={profile.city}
              onChange={(e) => setProfile({ ...profile, city: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <button className="w-full rounded-xl bg-sky-600 py-2 text-sm font-semibold text-white hover:bg-sky-500">
            Save Profile
          </button>
        </form>

        <div className="lg:col-span-2 space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="text-base font-bold text-white">My Assigned Emergency Calls ({assignments.length})</h2>
          <div className="space-y-4">
            {assignments.map((a) => (
              <div key={a.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-white text-sm">
                    Request #{a.request_id}: {a.request_title}
                  </div>
                  <div className="flex gap-1.5">
                    {a.request_category && <StatusBadge value={a.request_category} />}
                    {a.request_urgency && <StatusBadge value={a.request_urgency} />}
                    <StatusBadge value={a.status} />
                  </div>
                </div>

                {a.request_description && (
                  <p className="text-xs leading-relaxed text-slate-200">{a.request_description}</p>
                )}

                <div className="grid gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-300 sm:grid-cols-2">
                  <div>
                    <span className="text-slate-400">Requester:</span>{' '}
                    <strong className="text-white">{a.requester_name || 'Citizen'}</strong>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-slate-400">Call:</span>{' '}
                    {a.requester_phone ? (
                      <a href={`tel:${a.requester_phone}`} className="font-semibold text-emerald-300 underline">
                        {a.requester_phone}
                      </a>
                    ) : (
                      <span className="text-slate-500">Not provided</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-sky-400" />
                    <span>{a.request_location}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-amber-400" /> {a.people_affected ?? 1} affected
                    </span>
                    {a.request_latitude && a.request_longitude && (
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${a.request_latitude}&mlon=${a.request_longitude}#map=16/${a.request_latitude}/${a.request_longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sky-400 hover:underline"
                      >
                        Open Map <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                {a.request_photo_url && (
                  <img
                    src={resolveAssetUrl(a.request_photo_url)}
                    alt="Emergency evidence"
                    className="h-32 rounded-lg border border-slate-700 object-cover"
                  />
                )}

                {a.notes && (
                  <p className="text-xs text-slate-400">
                    <strong className="text-slate-300">Latest Note:</strong> {a.notes}
                  </p>
                )}

                {editingId === a.id ? (
                  <form onSubmit={(e) => saveAssignmentEdit(e, a.id)} className="space-y-2.5 rounded-xl border border-sky-500/30 bg-slate-900 p-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] text-slate-300">Update Status</label>
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                        >
                          <option value="accepted">Accepted</option>
                          <option value="en_route">En Route</option>
                          <option value="completed">Completed</option>
                          <option value="declined">Declined</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-300">Progress / Field Note</label>
                        <input
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="e.g., Reached site, delivering medical kit"
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500">
                        Save Update
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:bg-slate-800"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {a.status === 'assigned' && (
                      <button
                        onClick={() => quickUpdate(a.id, 'accepted')}
                        className="rounded-lg bg-sky-600 px-3 py-1 text-xs font-semibold text-white hover:bg-sky-500"
                      >
                        Accept Task
                      </button>
                    )}
                    {['assigned', 'accepted'].includes(a.status) && (
                      <button
                        onClick={() => quickUpdate(a.id, 'en_route')}
                        className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-500"
                      >
                        Mark En Route
                      </button>
                    )}
                    <button
                      onClick={() => openEditor(a)}
                      className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-500/25"
                    >
                      Edit Status & Notes
                    </button>
                  </div>
                )}
              </div>
            ))}
            {assignments.length === 0 && (
              <p className="text-sm text-slate-500">No assignments yet. Accept an approved task below.</p>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="mb-4 text-base font-bold text-white">Approved Tasks Available for Support</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {tasks.map((t) => (
            <div key={t.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-white text-sm">#{t.id}: {t.title}</div>
                <div className="flex gap-1.5">
                  <StatusBadge value={t.category} />
                  <StatusBadge value={t.urgency} />
                  <StatusBadge value={t.status} />
                </div>
              </div>
              <p className="text-xs text-slate-300">{t.description}</p>
              <div className="grid gap-1 text-xs text-slate-400 sm:grid-cols-2">
                <span>
                  Requester: <strong className="text-slate-200">{t.requester_name || 'Citizen'}</strong>
                </span>
                <span>
                  Phone:{' '}
                  {t.requester_phone ? (
                    <a href={`tel:${t.requester_phone}`} className="text-emerald-300 underline">
                      {t.requester_phone}
                    </a>
                  ) : (
                    'Not provided'
                  )}
                </span>
                <span>Location: {t.location_label}</span>
                <span>People Affected: {t.people_affected}</span>
              </div>
              {t.photo_url && (
                <img src={resolveAssetUrl(t.photo_url)} alt="Request" className="h-28 rounded-lg border border-slate-700 object-cover" />
              )}
              <div className="flex items-center justify-between pt-1 text-xs">
                <a
                  href={`https://www.openstreetmap.org/?mlat=${t.latitude}&mlon=${t.longitude}#map=16/${t.latitude}/${t.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sky-400 hover:underline"
                >
                  View Pin <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  onClick={() => acceptTask(t.id)}
                  className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-300 hover:bg-emerald-500/25"
                >
                  Volunteer for Task
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
