import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CloudSun,
  FlaskConical,
  TrendingUp,
  Bug,
  Droplets,
  User,
  RefreshCw,
  AlertTriangle,
  ArrowRight,
  Thermometer,
  Droplet,
  CloudRain,
  Wind,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import { formatLocalizedXaiSummary, translateCropName, translateWeatherCondition } from '../localization';
import { VoiceReadAloud } from '../components/VoiceControls';
import LocationPicker from '../components/LocationPicker';

export default function FarmerDashboardPage() {
  const { t, language, languages, setLanguage } = useLanguage();
  const { notify } = useNotification();

  const [dashboard, setDashboard] = useState(null);
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [profileForm, setProfileForm] = useState({
    full_name: '',
    phone: '',
    village_district: '',
    state: '',
    experience_years: 0,
    preferred_language: language,
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [liveWeather, setLiveWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');

  const fetchWeather = async (locationQuery, lat = null, lon = null) => {
    const query = (locationQuery || '').trim();
    if (!query && lat === null) return;
    setWeatherLoading(true);
    setWeatherError('');
    try {
      const qs = lat !== null && lon !== null
        ? `lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
        : `location=${encodeURIComponent(query)}`;
      const w = await apiRequest(`/api/farmer/weather?${qs}`);
      setLiveWeather(w);
      if (w.resolved_location) {
        setSelectedLocation(w.resolved_location);
      }
    } catch (err) {
      setWeatherError(err.message || t('errors.weatherUnavailable'));
      setLiveWeather(null);
    } finally {
      setWeatherLoading(false);
    }
  };

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [data, farmsRes] = await Promise.all([
        apiRequest('/api/farmer/dashboard'),
        apiRequest('/api/farmer/farms'),
      ]);
      setDashboard(data);
      setFarms(farmsRes.farms || []);

      const prof = data.profile || {};
      setProfileForm({
        full_name: prof.full_name || data.farmer?.name || '',
        phone: prof.phone || data.farmer?.phone || '',
        village_district: prof.village_district || '',
        state: prof.state || '',
        experience_years: prof.experience_years || 0,
        preferred_language: data.farmer?.preferred_language || language,
      });

      const loc =
        data.latest_farm?.location ||
        [prof.village_district, prof.state].filter(Boolean).join(', ');
      if (loc) {
        setSelectedLocation(loc);
        fetchWeather(loc);
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/api/farmer/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm),
      });
      setLanguage(profileForm.preferred_language);
      notify(t('common.successPrefix'), 'success');
      loadDashboard();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-emerald-700">{t('common.loading')}</div>;
  }

  const latestRec = dashboard?.recent_recommendations?.[0];

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="bg-gradient-to-r from-emerald-900 to-green-800 text-white rounded-3xl p-6 sm:p-8 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-emerald-300 font-semibold">
            {t('dashboard.welcome')}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            {dashboard?.farmer?.name}
          </h1>
          <p className="text-xs text-emerald-100 mt-1">
            {selectedLocation
              ? `${t('common.location')}: ${selectedLocation}`
              : t('dashboard.noLocationPrompt')}
          </p>
        </div>

        <Link
          to="/farmer/soil-input"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold text-sm shadow transition"
        >
          <FlaskConical className="w-4 h-4" />
          <span>{t('dashboard.startNewRec')}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-sm">
          <span className="text-xs text-slate-500 font-semibold">{t('dashboard.totalRecommendations')}</span>
          <p className="text-3xl font-black text-emerald-700 mt-1">{dashboard?.stats?.total_recommendations ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-sm">
          <span className="text-xs text-slate-500 font-semibold">{t('dashboard.totalYields')}</span>
          <p className="text-3xl font-black text-amber-600 mt-1">{dashboard?.stats?.total_yield_predictions ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-sm">
          <span className="text-xs text-slate-500 font-semibold">{t('dashboard.totalScans')}</span>
          <p className="text-3xl font-black text-rose-600 mt-1">{dashboard?.stats?.total_disease_scans ?? 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Weather Card with GPS + Farm Selector + Manual Location */}
        <div className="bg-white rounded-2xl p-6 border border-sky-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <CloudSun className="w-4 h-4 text-sky-600" />
              <span>{t('dashboard.weatherCardTitle')}</span>
            </h2>
            {selectedLocation && (
              <button
                type="button"
                onClick={() => fetchWeather(selectedLocation)}
                disabled={weatherLoading}
                className="text-xs font-semibold text-sky-700 hover:underline inline-flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
                <span>{t('common.retry')}</span>
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500">{t('dashboard.weatherAutoNote')}</p>

          <LocationPicker
            value={selectedLocation}
            onChange={setSelectedLocation}
            savedFarms={farms}
            onSelectFarm={(farm) => fetchWeather(farm.location)}
            onDetectCoords={(lat, lon) => fetchWeather('', lat, lon)}
            showVoice={false}
          />

          <button
            type="button"
            onClick={() => fetchWeather(selectedLocation)}
            disabled={weatherLoading || !selectedLocation.trim()}
            className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition disabled:opacity-50"
          >
            {weatherLoading ? t('common.loading') : t('soil.previewWeather')}
          </button>

          {weatherError && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>{weatherError}</span>
              </div>
            </div>
          )}

          {liveWeather ? (
            <div className="space-y-3 pt-1">
              <div className="text-xs font-bold text-slate-700">
                {liveWeather.resolved_location} •{' '}
                <span className="text-sky-700">
                  {translateWeatherCondition(language, liveWeather.weather_condition_key, liveWeather.weather_condition)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-sky-50">
                  <div className="flex items-center gap-1 text-slate-500"><Thermometer className="w-3.5 h-3.5" />{t('results.temperature')}</div>
                  <div className="font-bold text-slate-900 text-sm mt-0.5">{liveWeather.temperature_c} °C</div>
                </div>
                <div className="p-2.5 rounded-xl bg-sky-50">
                  <div className="flex items-center gap-1 text-slate-500"><Droplet className="w-3.5 h-3.5" />{t('results.humidity')}</div>
                  <div className="font-bold text-slate-900 text-sm mt-0.5">{liveWeather.humidity_pct} %</div>
                </div>
                <div className="p-2.5 rounded-xl bg-sky-50">
                  <div className="flex items-center gap-1 text-slate-500"><CloudRain className="w-3.5 h-3.5" />{t('results.rainfall')}</div>
                  <div className="font-bold text-slate-900 text-sm mt-0.5">{liveWeather.rainfall_mm} mm</div>
                </div>
                <div className="p-2.5 rounded-xl bg-sky-50">
                  <div className="flex items-center gap-1 text-slate-500"><Wind className="w-3.5 h-3.5" />{t('results.windSpeed')}</div>
                  <div className="font-bold text-slate-900 text-sm mt-0.5">{liveWeather.wind_speed_kmh} km/h</div>
                </div>
              </div>
              <p className="text-[10px] text-slate-400">
                {t('results.providerLabel')}: {liveWeather.provider} • {t('results.updatedLabel')}:{' '}
                {new Date(liveWeather.last_updated).toLocaleTimeString()}
              </p>
            </div>
          ) : (
            !weatherError && (
              <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-500">
                {t('dashboard.noLocationPrompt')}
              </div>
            )
          )}
        </div>

        {/* Latest Recommendation Summary */}
        <div className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-sm space-y-4">
          <h2 className="font-bold text-sm text-slate-900">{t('dashboard.latestRec')}</h2>
          {latestRec ? (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-[11px] uppercase font-bold text-emerald-700">{t('results.bestCrop')}</span>
                <div className="text-2xl font-black text-emerald-950 capitalize mt-0.5">
                  {translateCropName(language, latestRec.recommended_crop)}
                </div>
                <div className="text-xs text-emerald-800 mt-1">
                  {t('results.confidence')}: <strong>{Math.round(latestRec.confidence * 1000) / 10}%</strong>
                  {latestRec.predicted_yield_t_ha && (
                    <> • {t('results.yieldTitle')}: <strong>{latestRec.predicted_yield_t_ha} t/{t('common.hectares')}</strong></>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-700">{t('results.top3Title')}:</p>
                <div className="flex flex-wrap gap-1.5">
                  {latestRec.top_3_crops?.map((c, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
                      {idx + 1}. {translateCropName(language, c.crop)} ({c.confidence_percent}%)
                    </span>
                  ))}
                </div>
              </div>

              <p className="text-xs text-slate-600 line-clamp-4">
                {formatLocalizedXaiSummary(language, {
                  recommended_crop: latestRec.recommended_crop,
                  confidence_percent: Math.round(latestRec.confidence * 1000) / 10,
                  top_3_crops: latestRec.top_3_crops,
                  xai: latestRec.xai,
                })}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <VoiceReadAloud
                  text={formatLocalizedXaiSummary(language, {
                    recommended_crop: latestRec.recommended_crop,
                    confidence_percent: Math.round(latestRec.confidence * 1000) / 10,
                    top_3_crops: latestRec.top_3_crops,
                    xai: latestRec.xai,
                  })}
                  label={t('common.speak')}
                />
                <Link to="/farmer/history" className="text-xs font-bold text-emerald-700 hover:underline">
                  {t('nav.history')} →
                </Link>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-4">{t('common.noData')}</p>
          )}
        </div>

        {/* Farmer Profile Management */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <User className="w-4 h-4 text-emerald-600" />
            <span>{t('dashboard.profileTitle')}</span>
          </h2>

          <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">{t('auth.fullName')}</label>
              <input
                type="text"
                required
                value={profileForm.full_name}
                onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">{t('auth.village')}</label>
                <input
                  type="text"
                  value={profileForm.village_district}
                  onChange={(e) => setProfileForm({ ...profileForm, village_district: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">{t('auth.state')}</label>
                <input
                  type="text"
                  value={profileForm.state}
                  onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">{t('auth.phone')}</label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">{t('auth.preferredLanguage')}</label>
                <select
                  value={profileForm.preferred_language}
                  onChange={(e) => setProfileForm({ ...profileForm, preferred_language: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  {languages.map((l) => (
                    <option key={l.code} value={l.code}>{l.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition"
            >
              {savingProfile ? t('common.loading') : t('common.save')}
            </button>
          </form>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { to: '/farmer/soil-input', label: t('nav.soilInput'), icon: FlaskConical },
          { to: '/farmer/yield', label: t('nav.yield'), icon: TrendingUp },
          { to: '/farmer/disease', label: t('nav.disease'), icon: Bug },
          { to: '/farmer/guidance', label: t('nav.guidance'), icon: Droplets },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.to}
              to={card.to}
              className="bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-2xl p-4 flex items-center gap-3 shadow-sm transition"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <span className="font-bold text-xs sm:text-sm text-slate-800">{card.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
