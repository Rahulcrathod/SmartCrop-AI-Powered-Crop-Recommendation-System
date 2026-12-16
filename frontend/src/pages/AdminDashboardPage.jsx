import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  CloudSun,
  Cpu,
  Activity,
  Settings,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';

export default function AdminDashboardPage() {
  const { t, languages } = useLanguage();
  const { notify } = useNotification();

  const [overview, setOverview] = useState(null);
  const [farmers, setFarmers] = useState([]);
  const [activity, setActivity] = useState([]);
  const [settings, setSettings] = useState({
    default_language: 'en',
    maintenance_mode: 'false',
    app_name: 'SmartCrop AI',
  });
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ov, fm, act, st] = await Promise.all([
        apiRequest('/api/admin/overview'),
        apiRequest('/api/admin/farmers'),
        apiRequest('/api/admin/activity'),
        apiRequest('/api/admin/settings'),
      ]);
      setOverview(ov);
      setFarmers(fm.farmers || []);
      setActivity(act.activities || []);
      if (st.settings) {
        setSettings({
          default_language: st.settings.default_language || 'en',
          maintenance_mode: st.settings.maintenance_mode || 'false',
          app_name: st.settings.app_name || 'SmartCrop AI',
        });
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleToggleFarmer = async (farmerId) => {
    try {
      await apiRequest(`/api/admin/farmers/${farmerId}/toggle-active`, { method: 'PATCH' });
      notify('Farmer account status updated.', 'success');
      loadAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          default_language: settings.default_language,
          maintenance_mode: settings.maintenance_mode === 'true',
          app_name: settings.app_name,
        }),
      });
      notify('Application settings saved.', 'success');
      loadAll();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-600">{t('common.loading')}</div>;
  }

  const kpis = overview?.kpis || {};
  const weather = overview?.weather_status || {};
  const cropMetrics = overview?.models?.crop_classifier?.metrics || {};
  const yieldMetrics = overview?.models?.yield_regressor?.metrics || {};

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase">
            <ShieldCheck className="w-4 h-4" />
            <span>Administrator Control Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">{t('nav.adminDashboard')}</h1>
          <p className="text-xs text-slate-300 mt-1">
            Signed in as {overview?.admin?.name} ({overview?.admin?.email})
          </p>
        </div>

        <Link
          to="/admin/weather-settings"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow transition"
        >
          <CloudSun className="w-4 h-4" />
          <span>Configure Weather API</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: 'Registered Farmers', val: kpis.registered_farmers ?? 0 },
          { label: 'Recommendations', val: kpis.total_recommendations ?? 0 },
          { label: 'Yield Forecasts', val: kpis.total_yield_predictions ?? 0 },
          { label: 'Leaf Scans', val: kpis.total_disease_scans ?? 0 },
          { label: 'Weather OK', val: kpis.weather_fetches_ok ?? 0 },
          { label: 'Weather Errors', val: kpis.weather_api_errors ?? 0 },
        ].map((item) => (
          <div key={item.label} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <span className="text-[11px] font-bold text-slate-500 uppercase">{item.label}</span>
            <p className="text-2xl font-black text-slate-900 mt-1">{item.val}</p>
          </div>
        ))}
      </div>

      {/* Weather Status + ML Models */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3 text-xs">
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <CloudSun className="w-4 h-4 text-sky-600" />
            <span>Weather API Status</span>
          </h2>
          <div className="flex items-center gap-2">
            {weather.last_status === 'connected' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            )}
            <span className="font-bold uppercase">{weather.last_status}</span>
          </div>
          <p><strong>Provider:</strong> {weather.provider}</p>
          <p><strong>API Key:</strong> {weather.masked_api_key}</p>
          {weather.last_error && <p className="text-red-600"><strong>Last Error:</strong> {weather.last_error}</p>}
          <Link to="/admin/weather-settings" className="inline-block text-sky-700 font-bold hover:underline">
            Manage Weather API Settings →
          </Link>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3 text-xs">
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-600" />
            <span>Measured ML Model Status</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-100 space-y-1">
              <div className="font-bold text-emerald-900">Crop Classifier (22 crops)</div>
              <div>Test Accuracy: <strong>{Math.round((cropMetrics.test_accuracy || 0) * 10000) / 100}%</strong></div>
              <div>5-Fold CV: <strong>{Math.round((cropMetrics.cv_accuracy_mean || 0) * 10000) / 100}%</strong></div>
              <div>Samples: {cropMetrics.total_samples}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-100 space-y-1">
              <div className="font-bold text-amber-900">Yield Regressor</div>
              <div>Test R²: <strong>{yieldMetrics.r2_score}</strong></div>
              <div>RMSE: <strong>{yieldMetrics.rmse_t_ha} t/ha</strong></div>
              <div>Samples: {yieldMetrics.total_samples}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-bold text-slate-900">Leaf Disease Detector</div>
              <div>Status: <strong>{overview?.models?.disease_detector?.model_ready ? 'Trained' : 'Dataset Pending'}</strong></div>
              <div>Conditions: {overview?.models?.disease_detector?.supported_conditions_count}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Registered Farmers + App Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-600" />
            <span>Registered Farmers ({farmers.length})</span>
          </h2>
          {!farmers.length ? (
            <p className="text-xs text-slate-500">No farmers registered yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-slate-500 border-b">
                  <tr>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Location</th>
                    <th className="py-2 pr-3">Recs</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {farmers.map((f) => (
                    <tr key={f.id}>
                      <td className="py-2 pr-3 font-bold">{f.name}</td>
                      <td className="py-2 pr-3">{f.email}</td>
                      <td className="py-2 pr-3">{[f.village_district, f.state].filter(Boolean).join(', ') || '—'}</td>
                      <td className="py-2 pr-3">{f.recommendation_count}</td>
                      <td className="py-2 pr-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${f.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                          {f.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="py-2">
                        <button
                          type="button"
                          onClick={() => handleToggleFarmer(f.id)}
                          className="text-xs font-semibold text-sky-700 hover:underline"
                        >
                          {f.is_active ? 'Disable' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Application Settings */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Settings className="w-4 h-4 text-slate-700" />
            <span>Application Settings</span>
          </h2>
          <form onSubmit={handleSaveSettings} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Application Name</label>
              <input
                type="text"
                value={settings.app_name}
                onChange={(e) => setSettings({ ...settings, app_name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Default Language</label>
              <select
                value={settings.default_language}
                onChange={(e) => setSettings({ ...settings, default_language: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
              >
                {languages.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Maintenance Mode</label>
              <select
                value={settings.maintenance_mode}
                onChange={(e) => setSettings({ ...settings, maintenance_mode: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="false">Disabled (Normal Operation)</option>
                <option value="true">Enabled</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold"
            >
              {savingSettings ? t('common.loading') : t('common.save')}
            </button>
          </form>
        </div>
      </div>

      {/* Recent Application Activity */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
        <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-600" />
          <span>Application Activity Log</span>
        </h2>
        <div className="space-y-2 text-xs max-h-72 overflow-y-auto">
          {activity.map((a) => (
            <div key={a.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap justify-between gap-2">
              <div>
                <span className="font-bold uppercase text-emerald-800 mr-2">[{a.actor_role}] {a.action}</span>
                <span className="text-slate-700">{a.details}</span>
              </div>
              <span className="text-[11px] text-slate-400">{new Date(a.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
