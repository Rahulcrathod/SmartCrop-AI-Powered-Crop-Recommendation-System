import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FlaskConical,
  CloudSun,
  Sparkles,
  RefreshCw,
  Lock,
  AlertTriangle,
  Thermometer,
  Droplet,
  CloudRain,
  Wind,
  Ruler,
  Droplets,
  Sprout,
  Layers,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import { translateIrrigation, translateSoilType, translateWeatherCondition } from '../localization';
import { VoiceFieldMic } from '../components/VoiceControls';
import LocationPicker from '../components/LocationPicker';

const SOIL_TYPES = [
  'Alluvial Loam',
  'Black Cotton Soil',
  'Red Laterite Soil',
  'Sandy Arid Soil',
  'Clayey Loam',
  'Silty Loam',
];

const IRRIGATION_METHODS = ['drip', 'sprinkler', 'canal', 'flood', 'rainfed'];

export default function SoilInputPage({ onRecommendationComplete }) {
  const { t, language } = useLanguage();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [savedFarms, setSavedFarms] = useState([]);
  const [form, setForm] = useState({
    nitrogen: 85,
    phosphorus: 48,
    potassium: 40,
    ph: 6.5,
    soil_type: 'Alluvial Loam',
    farm_location: '',
    farm_size_hectares: 2.0,
    irrigation_method: 'canal',
    farm_name: 'Primary Farm',
  });

  const [weatherPreview, setWeatherPreview] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    Promise.all([
      apiRequest('/api/farmer/dashboard'),
      apiRequest('/api/farmer/farms'),
    ])
      .then(([dash, farmsRes]) => {
        const farmsList = farmsRes.farms || [];
        setSavedFarms(farmsList);
        const prof = dash.profile || {};
        const defaultLoc =
          dash.latest_farm?.location ||
          [prof.village_district, prof.state].filter(Boolean).join(', ');
        if (defaultLoc) {
          setForm((prev) => ({
            ...prev,
            farm_location: defaultLoc,
            soil_type: dash.latest_farm?.soil_type || prev.soil_type,
            farm_size_hectares: dash.latest_farm?.farm_size_hectares || prev.farm_size_hectares,
            irrigation_method: dash.latest_farm?.irrigation_method || prev.irrigation_method,
            farm_name: dash.latest_farm?.farm_name || prev.farm_name,
          }));
          fetchWeatherPreview(defaultLoc);
        }
      })
      .catch(() => {});
  }, []);

  const fetchWeatherPreview = async (locQuery, lat = null, lon = null) => {
    const q = (locQuery || form.farm_location || '').trim();
    if (!q && lat === null) {
      setWeatherError(t('errors.weatherUnavailable'));
      return;
    }
    setWeatherLoading(true);
    setWeatherError('');
    try {
      const qs = lat !== null && lon !== null
        ? `lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
        : `location=${encodeURIComponent(q)}`;
      const data = await apiRequest(`/api/farmer/weather?${qs}`);
      setWeatherPreview(data);
      if (data.resolved_location) {
        setForm((p) => ({ ...p, farm_location: data.resolved_location }));
      }
      notify(`${t('common.successPrefix')}: ${data.resolved_location}`, 'success');
    } catch (err) {
      setWeatherPreview(null);
      setWeatherError(err.message || t('errors.weatherUnavailable'));
      notify(err.message, 'error');
    } finally {
      setWeatherLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const payload = {
        nitrogen: Number(form.nitrogen),
        phosphorus: Number(form.phosphorus),
        potassium: Number(form.potassium),
        ph: Number(form.ph),
        soil_type: form.soil_type,
        farm_location: form.farm_location.trim(),
        farm_size_hectares: Number(form.farm_size_hectares),
        irrigation_method: form.irrigation_method,
        farm_name: form.farm_name.trim() || 'Primary Farm',
      };
      const result = await apiRequest('/api/farmer/recommend', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      sessionStorage.setItem('smartcrop_last_result', JSON.stringify(result));
      if (onRecommendationComplete) onRecommendationComplete(result);
      notify(t('common.successPrefix'), 'success');
      navigate('/farmer/results');
    } catch (err) {
      setSubmitError(err.message || t('errors.genericError'));
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const badgeStatus = (val, low, high) => {
    const n = Number(val);
    if (n < low) return { label: t('soil.low'), cls: 'bg-amber-100 text-amber-800' };
    if (n > high) return { label: t('soil.high'), cls: 'bg-sky-100 text-sky-800' };
    return { label: t('soil.optimal'), cls: 'bg-emerald-100 text-emerald-800' };
  };
  const phStatus = (val) => {
    const n = Number(val);
    if (n < 5.5) return { label: t('soil.acidic'), cls: 'bg-amber-100 text-amber-800' };
    if (n > 7.5) return { label: t('soil.alkaline'), cls: 'bg-purple-100 text-purple-800' };
    return { label: t('soil.neutral'), cls: 'bg-emerald-100 text-emerald-800' };
  };

  const nBadge = badgeStatus(form.nitrogen, 40, 110);
  const pBadge = badgeStatus(form.phosphorus, 25, 80);
  const kBadge = badgeStatus(form.potassium, 25, 80);
  const phBadge = phStatus(form.ph);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-sm space-y-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
          <FlaskConical className="w-3.5 h-3.5" />
          <span>{t('soil.title')}</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t('soil.title')}</h1>
        <p className="text-xs sm:text-sm text-slate-600">{t('soil.subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Card 1: Farm Location & Auto-Fetched Live Weather side-by-side */}
        <section className="bg-white rounded-2xl p-6 border border-sky-200 shadow-sm grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <CloudSun className="w-4 h-4 text-sky-600" />
              <span>{t('soil.step1Title')}</span>
            </h2>
            <p className="text-xs text-slate-600 bg-sky-50 border border-sky-100 rounded-xl p-3 flex items-start gap-2">
              <Lock className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
              <span>{t('soil.weatherLockedNote')}</span>
            </p>

            <LocationPicker
              value={form.farm_location}
              onChange={(val) => setForm((p) => ({ ...p, farm_location: val }))}
              savedFarms={savedFarms}
              onSelectFarm={(farm) => {
                setForm((p) => ({
                  ...p,
                  farm_location: farm.location,
                  soil_type: farm.soil_type || p.soil_type,
                  farm_size_hectares: farm.farm_size_hectares || p.farm_size_hectares,
                  irrigation_method: farm.irrigation_method || p.irrigation_method,
                  farm_name: farm.farm_name || p.farm_name,
                }));
                fetchWeatherPreview(farm.location);
              }}
              onDetectCoords={(lat, lon) => fetchWeatherPreview('', lat, lon)}
            />

            <button
              type="button"
              onClick={() => fetchWeatherPreview()}
              disabled={weatherLoading || !form.farm_location.trim()}
              className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs inline-flex items-center gap-1.5 transition disabled:opacity-60"
            >
              {weatherLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CloudSun className="w-3.5 h-3.5" />}
              <span>{t('soil.previewWeather')}</span>
            </button>
          </div>

          <div className="bg-sky-50/60 rounded-2xl p-5 border border-sky-100 space-y-3">
            <div className="text-xs font-bold text-sky-900 flex items-center justify-between">
              <span>{t('results.weatherUsed')}</span>
              {weatherPreview && (
                <span className="text-[11px] font-semibold text-sky-700">
                  {weatherPreview.resolved_location} •{' '}
                  {translateWeatherCondition(language, weatherPreview.weather_condition_key, weatherPreview.weather_condition)}
                </span>
              )}
            </div>

            {weatherLoading && (
              <div className="py-6 text-center text-xs text-sky-700 flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{t('common.loading')}</span>
              </div>
            )}

            {weatherError && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <span>{weatherError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => fetchWeatherPreview()}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold text-xs"
                >
                  {t('common.retry')}
                </button>
              </div>
            )}

            {weatherPreview ? (
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-white border border-sky-100">
                  <div className="text-slate-500 flex items-center gap-1"><Thermometer className="w-3.5 h-3.5 text-rose-500" />{t('results.temperature')}</div>
                  <div className="font-bold text-slate-900 text-base mt-0.5">{weatherPreview.temperature_c} °C</div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-sky-100">
                  <div className="text-slate-500 flex items-center gap-1"><Droplet className="w-3.5 h-3.5 text-sky-500" />{t('results.humidity')}</div>
                  <div className="font-bold text-slate-900 text-base mt-0.5">{weatherPreview.humidity_pct} %</div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-sky-100">
                  <div className="text-slate-500 flex items-center gap-1"><CloudRain className="w-3.5 h-3.5 text-indigo-500" />{t('results.rainfall')}</div>
                  <div className="font-bold text-slate-900 text-base mt-0.5">{weatherPreview.rainfall_mm} mm</div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-sky-100">
                  <div className="text-slate-500 flex items-center gap-1"><Wind className="w-3.5 h-3.5 text-emerald-500" />{t('results.windSpeed')}</div>
                  <div className="font-bold text-slate-900 text-base mt-0.5">{weatherPreview.wind_speed_kmh} km/h</div>
                </div>
              </div>
            ) : (
              !weatherLoading && !weatherError && (
                <p className="text-xs text-slate-500 py-4">{t('dashboard.noLocationPrompt')}</p>
              )
            )}
          </div>
        </section>

        {/* Card 2: Soil Nutrients & Instant Soil Balance Visual Preview */}
        <section className="bg-white rounded-2xl p-6 border border-emerald-200 shadow-sm space-y-5">
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
            <FlaskConical className="w-4 h-4 text-emerald-600" />
            <span>{t('soil.step2Title')}</span>
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">{t('soil.nitrogen')}</label>
                  <VoiceFieldMic numericOnly onResult={(val) => setForm((p) => ({ ...p, nitrogen: Number(val) }))} />
                </div>
                <input
                  type="number"
                  required
                  min={0}
                  max={300}
                  step="0.1"
                  value={form.nitrogen}
                  onChange={(e) => setForm({ ...form, nitrogen: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <p className="text-[11px] text-slate-500">{t('soil.nitrogenHelp')}</p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">{t('soil.phosphorus')}</label>
                  <VoiceFieldMic numericOnly onResult={(val) => setForm((p) => ({ ...p, phosphorus: Number(val) }))} />
                </div>
                <input
                  type="number"
                  required
                  min={0}
                  max={300}
                  step="0.1"
                  value={form.phosphorus}
                  onChange={(e) => setForm({ ...form, phosphorus: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <p className="text-[11px] text-slate-500">{t('soil.phosphorusHelp')}</p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">{t('soil.potassium')}</label>
                  <VoiceFieldMic numericOnly onResult={(val) => setForm((p) => ({ ...p, potassium: Number(val) }))} />
                </div>
                <input
                  type="number"
                  required
                  min={0}
                  max={400}
                  step="0.1"
                  value={form.potassium}
                  onChange={(e) => setForm({ ...form, potassium: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <p className="text-[11px] text-slate-500">{t('soil.potassiumHelp')}</p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">{t('soil.ph')}</label>
                  <VoiceFieldMic numericOnly onResult={(val) => setForm((p) => ({ ...p, ph: Number(val) }))} />
                </div>
                <input
                  type="number"
                  required
                  min={0}
                  max={14}
                  step="0.1"
                  value={form.ph}
                  onChange={(e) => setForm({ ...form, ph: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <p className="text-[11px] text-slate-500">{t('soil.phHelp')}</p>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{t('soil.soilType')}</span>
                </label>
                <select
                  value={form.soil_type}
                  onChange={(e) => setForm({ ...form, soil_type: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  {SOIL_TYPES.map((s) => (
                    <option key={s} value={s}>{translateSoilType(language, s)}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Instant Soil Balance Visual Card */}
            <div className="bg-emerald-50/60 rounded-2xl p-5 border border-emerald-100 space-y-3">
              <div className="text-xs font-bold text-emerald-950">{t('soil.soilPreviewTitle')}</div>
              {[
                { name: 'N', val: `${form.nitrogen} kg/ha`, badge: nBadge, pct: Math.min(100, (Number(form.nitrogen) / 150) * 100) },
                { name: 'P', val: `${form.phosphorus} kg/ha`, badge: pBadge, pct: Math.min(100, (Number(form.phosphorus) / 120) * 100) },
                { name: 'K', val: `${form.potassium} kg/ha`, badge: kBadge, pct: Math.min(100, (Number(form.potassium) / 150) * 100) },
                { name: 'pH', val: `${form.ph}`, badge: phBadge, pct: Math.min(100, (Number(form.ph) / 14) * 100) },
              ].map((item) => (
                <div key={item.name} className="bg-white p-2.5 rounded-xl border border-emerald-100 space-y-1 text-xs">
                  <div className="flex justify-between items-center font-bold">
                    <span>{item.name}: {item.val}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] ${item.badge.cls}`}>{item.badge.label}</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${Math.max(4, item.pct)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Card 3: Field Size, Irrigation Method & Submit */}
        <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
            <Ruler className="w-4 h-4 text-emerald-600" />
            <span>{t('soil.step3Title')}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <Sprout className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t('soil.farmName')}</span>
              </label>
              <input
                type="text"
                value={form.farm_name}
                onChange={(e) => setForm({ ...form, farm_name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Ruler className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{t('soil.farmSize')}</span>
                </label>
                <VoiceFieldMic numericOnly onResult={(val) => setForm((p) => ({ ...p, farm_size_hectares: Number(val) }))} />
              </div>
              <input
                type="number"
                required
                min={0.1}
                max={10000}
                step="0.1"
                value={form.farm_size_hectares}
                onChange={(e) => setForm({ ...form, farm_size_hectares: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
              <p className="text-[11px] text-slate-500">
                {t('soil.farmSizeHelp')} ({(Number(form.farm_size_hectares || 0) * 2.471).toFixed(2)} {t('common.acres')})
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-sky-600" />
                <span>{t('soil.irrigationMethod')}</span>
              </label>
              <select
                value={form.irrigation_method}
                onChange={(e) => setForm({ ...form, irrigation_method: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                {IRRIGATION_METHODS.map((m) => (
                  <option key={m} value={m}>{translateIrrigation(language, m)}</option>
                ))}
              </select>
            </div>
          </div>

          {submitError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
              <button type="submit" className="px-3 py-1 rounded-lg bg-red-600 text-white font-semibold text-xs">
                {t('common.retry')}
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-300" />}
            <span>{t('soil.getRecommendation')}</span>
          </button>
        </section>
      </form>
    </div>
  );
}
