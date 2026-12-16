import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiFetch, resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import MapView from '../components/MapView';
import StatusBadge from '../components/StatusBadge';

export default function LiveMap() {
  const { liveEvents } = useAuth();
  const [requests, setRequests] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [resources, setResources] = useState([]);
  const [category, setCategory] = useState('all');
  const [showShelters, setShowShelters] = useState(true);
  const [showResources, setShowResources] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const loadAll = async () => {
    const [reqs, shs, ress] = await Promise.all([
      apiFetch('/requests?scope=approved').catch(() => []),
      apiFetch('/shelters').catch(() => []),
      apiFetch('/resources').catch(() => []),
    ]);
    setRequests(reqs);
    setShelters(shs);
    setResources(ress);
    setLastUpdated(new Date());
  };

  useEffect(() => {
    loadAll();
  }, [liveEvents]);

  const filteredRequests =
    category === 'all' ? requests : requests.filter((r) => r.category === category);

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Live Disaster Relief Map</h1>
          <p className="text-xs text-slate-400">
            Last updated: {lastUpdated.toLocaleTimeString()} • Only verified requests & confirmed safe shelters shown publicly
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
          >
            <option value="all">All Categories</option>
            <option value="rescue">Rescue</option>
            <option value="medical">Medical</option>
            <option value="water">Water</option>
            <option value="food">Food</option>
            <option value="shelter">Shelter</option>
          </select>

          <label className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={showShelters}
              onChange={(e) => setShowShelters(e.target.checked)}
            />
            Verified Shelters ({shelters.length})
          </label>

          <label className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={showResources}
              onChange={(e) => setShowResources(e.target.checked)}
            />
            NGO Supply Hubs ({resources.length})
          </label>

          <button
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-slate-300">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-rose-500" /> Critical Request</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-orange-500" /> High Request</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-yellow-500" /> Medium Request</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-emerald-500" /> Confirmed Safe Shelter</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-violet-500" /> Verified NGO Supplies</span>
      </div>

      <MapView
        height="520px"
        requests={filteredRequests}
        shelters={showShelters ? shelters : []}
        resources={showResources ? resources : []}
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredRequests.map((r) => (
          <div key={r.id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="font-semibold text-white text-sm">#{r.id}: {r.title}</div>
              <StatusBadge value={r.urgency} />
            </div>
            <p className="mt-1.5 text-xs text-slate-400 line-clamp-2">{r.description}</p>
            {r.photo_url && (
              <img
                src={resolveAssetUrl(r.photo_url)}
                alt={`Request #${r.id}`}
                className="mt-2 h-28 w-full rounded-xl border border-slate-700 object-cover"
              />
            )}
            <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
              <span>{r.location_label}</span>
              <StatusBadge value={r.status} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
