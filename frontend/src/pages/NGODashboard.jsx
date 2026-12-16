import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { apiFetch, resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function NGODashboard() {
  const { user, liveEvents } = useAuth();
  const [orgs, setOrgs] = useState([]);
  const [requests, setRequests] = useState([]);
  const [resources, setResources] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [matchesByReq, setMatchesByReq] = useState({});
  const [msg, setMsg] = useState('');

  const [orgForm, setOrgForm] = useState({
    name: '',
    registration_number: '',
    address: '',
    city: '',
    contact_phone: '',
  });

  const [resForm, setResForm] = useState({
    resource_type: 'food',
    name: '',
    quantity: 50,
    unit: 'packs',
    location_label: '',
  });

  const loadData = async () => {
    const [o, r, res, v] = await Promise.all([
      apiFetch('/organizations').catch(() => []),
      apiFetch('/requests?scope=all').catch(() => []),
      apiFetch('/resources').catch(() => []),
      apiFetch('/volunteers').catch(() => []),
    ]);
    setOrgs(o);
    setRequests(r);
    setResources(res);
    setVolunteers(v);
  };

  useEffect(() => {
    loadData();
  }, [liveEvents]);

  const myOrg = orgs.find((o) => o.owner_user_id === user?.id) || orgs[0];

  const handleRegisterOrg = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await apiFetch('/organizations/register', {
        method: 'POST',
        body: JSON.stringify(orgForm),
      });
      setMsg('Organization submitted for admin verification.');
      loadData();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleAddResource = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await apiFetch('/resources', {
        method: 'POST',
        body: JSON.stringify({
          ...resForm,
          quantity: Number(resForm.quantity),
          organization_id: myOrg?.id,
        }),
      });
      setResForm({ resource_type: 'food', name: '', quantity: 50, unit: 'packs', location_label: '' });
      setMsg('Resource inventory added.');
      loadData();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const loadMatches = async (reqId) => {
    const data = await apiFetch(`/requests/${reqId}/matches`);
    setMatchesByReq((prev) => ({ ...prev, [reqId]: data }));
  };

  const assignVolunteer = async (reqId, volunteerId) => {
    setMsg('');
    try {
      await apiFetch('/assignments', {
        method: 'POST',
        body: JSON.stringify({
          request_id: reqId,
          volunteer_id: volunteerId,
          organization_id: myOrg?.id,
          notes: 'Assigned via NGO Smart Match',
        }),
      });
      setMsg(`Assigned Volunteer #${volunteerId} to Request #${reqId}.`);
      loadData();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const verifyReq = async (reqId, status) => {
    await apiFetch(`/requests/${reqId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">NGO Relief Coordination Dashboard</h1>
          <p className="text-sm text-slate-400">
            Manage supplies, review emergencies, and assign verified volunteers.
          </p>
        </div>
        {myOrg && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-xs">
            <span className="font-semibold text-white">{myOrg.name}</span>
            <StatusBadge value={myOrg.verification_status} />
          </div>
        )}
      </div>

      {msg && (
        <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 p-3 text-sm text-sky-200">{msg}</div>
      )}

      {!myOrg && (
        <form onSubmit={handleRegisterOrg} className="grid gap-4 rounded-2xl border border-amber-500/30 bg-slate-900 p-6 md:grid-cols-3">
          <div className="md:col-span-3">
            <h2 className="text-base font-bold text-amber-300">Register Your Relief Organization</h2>
            <p className="text-xs text-slate-400">Admin verification is required before adding supplies or dispatching teams.</p>
          </div>
          <input
            required
            placeholder="Organization Name"
            value={orgForm.name}
            onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <input
            placeholder="Registration Number"
            value={orgForm.registration_number}
            onChange={(e) => setOrgForm({ ...orgForm, registration_number: e.target.value })}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <input
            required
            placeholder="City"
            value={orgForm.city}
            onChange={(e) => setOrgForm({ ...orgForm, city: e.target.value })}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <input
            required
            placeholder="Hub Address"
            value={orgForm.address}
            onChange={(e) => setOrgForm({ ...orgForm, address: e.target.value })}
            className="md:col-span-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <button className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-500">
            Submit for Verification
          </button>
        </form>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Add Resource */}
        <form onSubmit={handleAddResource} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="text-base font-bold text-white">Add Relief Supplies</h2>
          <select
            value={resForm.resource_type}
            onChange={(e) => setResForm({ ...resForm, resource_type: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="food">Food</option>
            <option value="water">Water</option>
            <option value="medical">Medical</option>
            <option value="shelter_kit">Shelter Kit</option>
            <option value="rescue_gear">Rescue Gear</option>
          </select>
          <input
            required
            placeholder="Resource Name (e.g., Drinking Water 20L)"
            value={resForm.name}
            onChange={(e) => setResForm({ ...resForm, name: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              required
              value={resForm.quantity}
              onChange={(e) => setResForm({ ...resForm, quantity: e.target.value })}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              required
              placeholder="Unit"
              value={resForm.unit}
              onChange={(e) => setResForm({ ...resForm, unit: e.target.value })}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <input
            placeholder="Depot Location"
            value={resForm.location_label}
            onChange={(e) => setResForm({ ...resForm, location_label: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <button className="w-full rounded-xl bg-sky-600 py-2 text-sm font-semibold text-white hover:bg-sky-500">
            Publish Supply
          </button>
        </form>

        {/* Inventory Table */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="mb-3 text-base font-bold text-white">Available Relief Inventory ({resources.length})</h2>
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {resources.map((res) => (
              <div key={res.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs">
                <div>
                  <div className="font-semibold text-white">{res.name}</div>
                  <div className="text-slate-400">{res.organization_name} • {res.location_label}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sky-300">{res.quantity} {res.unit}</span>
                  <StatusBadge value={res.availability} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Coordination & Smart Matching */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="mb-4 text-base font-bold text-white">Emergency Requests & Smart Resource Matching</h2>
        <div className="space-y-4">
          {requests.map((r) => {
            const match = matchesByReq[r.id];
            return (
              <div key={r.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-white text-sm">
                    #{r.id}: {r.title} <span className="text-xs text-slate-400">({r.location_label})</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge value={r.category} />
                    <StatusBadge value={r.urgency} />
                    <StatusBadge value={r.status} />
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-slate-300">{r.description}</p>
                <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-slate-400">
                  <span>Requester: <strong className="text-slate-200">{r.requester_name || 'Citizen'}</strong></span>
                  {r.requester_phone && (
                    <span>Phone: <a href={`tel:${r.requester_phone}`} className="text-emerald-300 underline">{r.requester_phone}</a></span>
                  )}
                  <span>People Affected: {r.people_affected}</span>
                </div>
                {r.photo_url && (
                  <img
                    src={resolveAssetUrl(r.photo_url)}
                    alt={`Request #${r.id} photo`}
                    className="mt-2.5 h-32 rounded-xl border border-slate-700 object-cover"
                  />
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {r.status === 'pending' && (
                    <button
                      onClick={() => verifyReq(r.id, 'verified')}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      Verify Request
                    </button>
                  )}
                  {r.status !== 'pending' && r.status !== 'completed' && (
                    <button
                      onClick={() => loadMatches(r.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/25"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Find Smart Matches
                    </button>
                  )}
                </div>

                {match && (
                  <div className="mt-3 grid gap-3 rounded-xl border border-sky-500/20 bg-slate-900 p-3 text-xs md:grid-cols-2">
                    <div>
                      <div className="mb-1.5 font-semibold text-sky-300">Suggested Volunteers (Human Approval)</div>
                      {match.volunteers.map((v) => (
                        <div key={v.volunteer_id} className="mb-1.5 flex items-center justify-between rounded-lg bg-slate-950 p-2">
                          <div>
                            <div className="font-semibold text-white">{v.name}</div>
                            <div className="text-[11px] text-slate-400">{v.skills} • {v.distance_km ?? '?'} km</div>
                          </div>
                          <button
                            onClick={() => assignVolunteer(r.id, v.volunteer_id)}
                            className="rounded bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500"
                          >
                            Assign
                          </button>
                        </div>
                      ))}
                    </div>
                    <div>
                      <div className="mb-1.5 font-semibold text-emerald-300">Matched Verified Supplies</div>
                      {match.resources.slice(0, 3).map((res) => (
                        <div key={res.resource_id} className="mb-1.5 rounded-lg bg-slate-950 p-2">
                          <div className="font-semibold text-white">{res.name} (Score: {res.score})</div>
                          <div className="text-[11px] text-slate-400">
                            {res.quantity} {res.unit} • {res.organization_name} • {res.distance_km ?? '?'} km
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
