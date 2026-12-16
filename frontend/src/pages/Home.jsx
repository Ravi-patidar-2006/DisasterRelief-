import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  MapPin,
  Package,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { apiFetch, resolveAssetUrl } from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function Home() {
  const [requests, setRequests] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  useEffect(() => {
    Promise.all([
      apiFetch('/requests?scope=approved').catch(() => []),
      apiFetch('/shelters').catch(() => []),
    ]).then(([reqs, shs]) => {
      setRequests(reqs);
      setShelters(shs);
      setLastUpdated(new Date());
    });
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/60 p-8 md:p-12">
        <div className="flex flex-col items-center justify-between gap-8 lg:flex-row">
          <div className="max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
              <Activity className="h-3.5 w-3.5" />
              One Platform. Coordinated Relief. Stronger Communities.
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Emergency Resource Coordination Without the Chaos
            </h1>
            <p className="text-base text-slate-300 sm:text-lg">
              DisasterRelief connects affected citizens, verified NGOs, skilled volunteers, and relief
              coordinators in one transparent workflow — from reporting an emergency to verified delivery.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/report"
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-600/30 hover:bg-rose-500 transition"
              >
                Report an Emergency <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700 transition"
              >
                <MapPin className="h-4 w-4 text-sky-400" /> View Live Relief Map
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-5 py-3 text-sm font-semibold text-sky-300 hover:bg-sky-500/20 transition"
              >
                Role Dashboards & Demo Accounts
              </Link>
            </div>
          </div>
          <div className="shrink-0">
            <img
              src="/disaster-relief-logo.png"
              alt="DisasterRelief — One Platform. Coordinated Relief. Stronger Communities."
              className="w-full max-w-xs sm:max-w-sm rounded-2xl bg-white p-4 shadow-2xl"
            />
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">5-Step Coordinated Relief Workflow</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ['1. Report Need', 'Citizens share location, urgency, description, and optional photo.'],
            ['2. Human Verification', 'Admins or verified NGOs review details & AI duplicate flags.'],
            ['3. Smart Matching', 'System suggests nearby verified stock, shelters & skilled volunteers.'],
            ['4. Assign Support', 'Authorized coordinators dispatch a volunteer or relief team.'],
            ['5. Track Resolution', 'Live WebSocket updates & completion notes keep everyone informed.'],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-sm font-bold text-sky-300">{title}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Live Snapshot */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-lg font-bold text-white">
              <ShieldCheck className="h-5 w-5 text-rose-400" /> Verified Active Requests
            </h3>
            <span className="text-[11px] text-slate-400">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          </div>
          <div className="space-y-3">
            {requests.slice(0, 4).map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-white text-sm">{r.title}</span>
                  <div className="flex gap-1.5">
                    <StatusBadge value={r.urgency} />
                    <StatusBadge value={r.status} />
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-400">{r.location_label} • {r.people_affected} people</p>
                {r.photo_url && (
                  <img
                    src={resolveAssetUrl(r.photo_url)}
                    alt={`Request #${r.id}`}
                    className="mt-2 h-24 w-full rounded-lg border border-slate-700 object-cover"
                  />
                )}
              </div>
            ))}
            {requests.length === 0 && (
              <p className="text-sm text-slate-500">No verified public requests right now.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-lg font-bold text-white">
              <Building2 className="h-5 w-5 text-emerald-400" /> Confirmed Safe Shelters
            </h3>
            <span className="text-[11px] text-emerald-400">Admin Verified Only</span>
          </div>
          <div className="space-y-3">
            {shelters.map((s) => (
              <div key={s.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white text-sm">{s.name}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-medium text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" /> {Math.max(0, s.capacity - s.occupied)} beds free
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{s.address} • {s.contact_phone}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: ShieldCheck, title: 'Affected Citizens', desc: 'Report urgent needs with GPS/map pin & track live status.' },
          { icon: Users, title: 'Volunteers', desc: 'Set skills & availability, accept approved tasks, log completion.' },
          { icon: Package, title: 'NGOs & Relief Orgs', desc: 'Get verified, manage supplies & shelters, dispatch teams.' },
          { icon: Activity, title: 'Administrators', desc: 'Verify NGOs/volunteers, moderate requests, inspect audit logs.' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <Icon className="h-6 w-6 text-sky-400" />
            <h3 className="mt-3 font-bold text-white">{title}</h3>
            <p className="mt-1 text-xs text-slate-400">{desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
