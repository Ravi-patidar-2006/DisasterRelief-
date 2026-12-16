import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, LocateFixed, MapPin, Search, Sparkles, Upload } from 'lucide-react';
import { apiFetch, resolveAssetUrl, uploadPhoto } from '../services/api';
import { useAuth } from '../context/AuthContext';
import MapView from '../components/MapView';

export default function ReportEmergency() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    category: 'rescue',
    urgency: 'high',
    people_affected: 1,
    location_label: '',
    latitude: 9.985,
    longitude: 76.295,
    description: '',
    photo_url: '',
  });
  const [suggestions, setSuggestions] = useState([]);
  const [searchingLoc, setSearchingLoc] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showRawCoords, setShowRawCoords] = useState(false);
  const [aiPreview, setAiPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const query = form.location_label.trim();
    if (!showSuggestions || query.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingLoc(true);
      try {
        const res = await apiFetch(`/locations/search?q=${encodeURIComponent(query)}`);
        setSuggestions(res || []);
      } catch {
        setSuggestions([]);
      } finally {
        setSearchingLoc(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [form.location_label, showSuggestions]);

  const fillFromCoords = async (lat, lng) => {
    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }));
    try {
      const rev = await apiFetch(`/locations/reverse?lat=${lat}&lon=${lng}`);
      if (rev?.display_name) {
        setShowSuggestions(false);
        setForm((prev) => ({ ...prev, latitude: lat, longitude: lng, location_label: rev.display_name }));
      }
    } catch {
      // keep existing label if reverse lookup fails
    }
  };

  const handleSelectSuggestion = (item) => {
    setShowSuggestions(false);
    setSuggestions([]);
    setForm((prev) => ({
      ...prev,
      location_label: item.display_name,
      latitude: item.lat,
      longitude: item.lon,
    }));
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        fillFromCoords(lat, lng);
      },
      () => setError('Could not read GPS location. Type your area name or click on the map to pin.')
    );
  };

  const handleAiAnalyze = async () => {
    if (form.description.trim().length < 5) return;
    try {
      const data = await apiFetch('/requests/classify', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          latitude: form.latitude,
          longitude: form.longitude,
        }),
      });
      setAiPreview(data);
    } catch {
      // ignore preview errors
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await uploadPhoto(file);
      setForm((prev) => ({ ...prev, photo_url: res.url }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await apiFetch('/requests', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          people_affected: Number(form.people_affected),
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
        }),
      });
      navigate(user.role === 'requester' ? '/my-requests' : '/map');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Report an Emergency Need</h1>
          <p className="text-sm text-slate-400">
            Search your area, tap GPS, or click on the map — coordinates are captured automatically.
          </p>
        </div>
        {!user && (
          <Link
            to="/login"
            className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
          >
            Sign in required before submitting
          </Link>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div>
            <label className="block text-xs font-medium text-slate-300">Emergency Summary Title</label>
            <input
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              placeholder="e.g., Family stranded by floodwater, need drinking water"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">Detailed Description</label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              placeholder="Describe the situation, medical conditions, water depth, or supplies needed..."
            />
            <button
              type="button"
              onClick={handleAiAnalyze}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/20"
            >
              <Sparkles className="h-3.5 w-3.5" /> Preview AI Category & Duplicate Check
            </button>
          </div>

          {aiPreview && (
            <div className="rounded-xl border border-sky-500/30 bg-sky-950/30 p-3.5 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-sky-300">
                  AI Suggestion: {aiPreview.suggested_category.toUpperCase()} • {aiPreview.suggested_urgency.toUpperCase()} ({Math.round(aiPreview.confidence * 100)}% confidence)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      category: aiPreview.suggested_category,
                      urgency: aiPreview.suggested_urgency,
                    }))
                  }
                  className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-500"
                >
                  Apply Suggestion
                </button>
              </div>
              <p className="text-slate-300">{aiPreview.reasoning}</p>
              {aiPreview.potential_duplicate_id && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-amber-200">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Possible duplicate of Request #{aiPreview.potential_duplicate_id}: "{aiPreview.potential_duplicate_title}"
                  </span>
                </div>
              )}
              <p className="text-[11px] text-slate-400">{aiPreview.human_review_note}</p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="rescue">Rescue</option>
                <option value="medical">Medical</option>
                <option value="water">Water</option>
                <option value="food">Food</option>
                <option value="shelter">Shelter</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Urgency</label>
              <select
                value={form.urgency}
                onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">People Affected</label>
              <input
                type="number"
                min={1}
                value={form.people_affected}
                onChange={(e) => setForm({ ...form, people_affected: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          {/* Location Search with Live Suggestions */}
          <div className="relative">
            <label className="block text-xs font-medium text-slate-300">
              Location / Landmark (Type to see suggestions)
            </label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                required
                value={form.location_label}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setShowSuggestions(true);
                  setForm({ ...form, location_label: e.target.value });
                }}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3.5 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                placeholder="Type area, city, or landmark (e.g., Aluva, Kochi, Pune)..."
              />
            </div>

            {showSuggestions && (searchingLoc || suggestions.length > 0) && (
              <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-slate-700 bg-slate-950 shadow-2xl">
                {searchingLoc && (
                  <div className="px-3.5 py-2 text-xs text-slate-400">Searching places...</div>
                )}
                {suggestions.map((item, idx) => (
                  <button
                    key={`${item.lat}-${item.lon}-${idx}`}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="flex w-full items-start gap-2 border-b border-slate-800/70 px-3.5 py-2.5 text-left text-xs text-slate-200 hover:bg-sky-600/20 last:border-b-0"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
                    <span>{item.display_name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2 text-xs text-slate-400">
            <span>
              Auto-captured Pin: <strong className="text-sky-300">{Number(form.latitude).toFixed(4)}, {Number(form.longitude).toFixed(4)}</strong>
            </span>
            <button
              type="button"
              onClick={() => setShowRawCoords((v) => !v)}
              className="text-sky-400 hover:underline"
            >
              {showRawCoords ? 'Hide coordinates' : 'Edit manually'}
            </button>
          </div>

          {showRawCoords && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={form.latitude}
                  onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={form.longitude}
                  onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleUseGps}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <LocateFixed className="h-4 w-4 text-sky-400" /> Use Current GPS
            </button>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700">
              <Upload className="h-4 w-4 text-emerald-400" />
              {uploading ? 'Uploading...' : form.photo_url ? 'Photo Uploaded' : 'Upload Photo (Optional)'}
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          {form.photo_url && (
            <img
              src={resolveAssetUrl(form.photo_url)}
              alt="Uploaded emergency preview"
              className="h-36 w-full rounded-xl border border-slate-700 object-cover"
            />
          )}

          <button
            disabled={submitting}
            className="w-full rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
          >
            {submitting ? 'Submitting Request...' : 'Submit Emergency Request'}
          </button>
        </form>

        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <h2 className="text-sm font-semibold text-white">Pin Exact Location on Map</h2>
            <p className="mb-3 text-xs text-slate-400">
              Or click anywhere on the map — address and coordinates fill in automatically.
            </p>
            <MapView
              height="470px"
              center={[Number(form.latitude) || 9.985, Number(form.longitude) || 76.295]}
              pickedCoords={{ lat: Number(form.latitude), lng: Number(form.longitude) }}
              onPickLocation={(lat, lng) => fillFromCoords(lat, lng)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
