import React, { useEffect, useState } from 'react';
import { TrendingUp, RefreshCw, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import { formatLocalizedYieldSummary, translateCropName, translateIrrigation } from '../localization';
import { VoiceReadAloud } from '../components/VoiceControls';
import LocationPicker from '../components/LocationPicker';

const CROPS_22 = [
  'rice', 'maize', 'chickpea', 'kidneybeans', 'pigeonpeas', 'mothbeans',
  'mungbean', 'blackgram', 'lentil', 'pomegranate', 'banana', 'mango',
  'grapes', 'watermelon', 'muskmelon', 'apple', 'orange', 'papaya',
  'coconut', 'cotton', 'jute', 'coffee',
];

const IRRIGATION_METHODS = ['drip', 'sprinkler', 'canal', 'flood', 'rainfed'];

export default function YieldPredictionPage() {
  const { t, language } = useLanguage();
  const { notify } = useNotification();

  const [savedFarms, setSavedFarms] = useState([]);
  const [form, setForm] = useState({
    crop_name: 'rice',
    farm_size_hectares: 2.0,
    nitrogen: 85,
    phosphorus: 48,
    potassium: 40,
    irrigation_method: 'canal',
    farm_location: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    Promise.all([
      apiRequest('/api/farmer/dashboard'),
      apiRequest('/api/farmer/farms'),
    ])
      .then(([dash, farmsRes]) => {
        setSavedFarms(farmsRes.farms || []);
        const prof = dash.profile || {};
        const loc = dash.latest_farm?.location || [prof.village_district, prof.state].filter(Boolean).join(', ');
        if (loc) {
          setForm((prev) => ({
            ...prev,
            farm_location: loc,
            farm_size_hectares: dash.latest_farm?.farm_size_hectares || prev.farm_size_hectares,
            irrigation_method: dash.latest_farm?.irrigation_method || prev.irrigation_method,
          }));
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/farmer/yield', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          farm_size_hectares: Number(form.farm_size_hectares),
          nitrogen: Number(form.nitrogen),
          phosphorus: Number(form.phosphorus),
          potassium: Number(form.potassium),
        }),
      });
      setResult(data);
      notify(t('common.successPrefix'), 'success');
    } catch (err) {
      setError(err.message);
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const localizedSummary = result ? formatLocalizedYieldSummary(language, result) : '';

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-amber-100 shadow-sm">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold mb-2">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>{t('yieldPage.badge')}</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t('yieldPage.title')}</h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">{t('yieldPage.subtitle')}</p>
      </div>

      {/* Prominent Baseline Model Limitation Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-950">
        <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <strong className="block text-sm">{t('yieldPage.baselineWarningTitle')}</strong>
          <p className="mt-0.5">{t('yieldPage.baselineWarningText')}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
        <LocationPicker
          value={form.farm_location}
          onChange={(val) => setForm((p) => ({ ...p, farm_location: val }))}
          savedFarms={savedFarms}
          onSelectFarm={(farm) =>
            setForm((p) => ({
              ...p,
              farm_location: farm.location,
              farm_size_hectares: farm.farm_size_hectares || p.farm_size_hectares,
              irrigation_method: farm.irrigation_method || p.irrigation_method,
            }))
          }
          onDetectCoords={(_lat, _lon, coordStr) => setForm((p) => ({ ...p, farm_location: coordStr }))}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t('common.crop')}</label>
            <select
              value={form.crop_name}
              onChange={(e) => setForm({ ...form, crop_name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
            >
              {CROPS_22.map((c) => (
                <option key={c} value={c}>{translateCropName(language, c)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t('soil.farmSize')}</label>
            <input
              type="number"
              required
              min={0.1}
              step="0.1"
              value={form.farm_size_hectares}
              onChange={(e) => setForm({ ...form, farm_size_hectares: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t('soil.irrigationMethod')}</label>
            <select
              value={form.irrigation_method}
              onChange={(e) => setForm({ ...form, irrigation_method: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
            >
              {IRRIGATION_METHODS.map((m) => (
                <option key={m} value={m}>{translateIrrigation(language, m)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t('soil.nitrogen')}</label>
            <input
              type="number"
              required
              min={0}
              max={300}
              value={form.nitrogen}
              onChange={(e) => setForm({ ...form, nitrogen: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t('soil.phosphorus')}</label>
            <input
              type="number"
              required
              min={0}
              max={300}
              value={form.phosphorus}
              onChange={(e) => setForm({ ...form, phosphorus: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t('soil.potassium')}</label>
            <input
              type="number"
              required
              min={0}
              max={400}
              value={form.potassium}
              onChange={(e) => setForm({ ...form, potassium: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm inline-flex items-center gap-2 transition disabled:opacity-60"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
          <span>{t('yieldPage.predictBtn')}</span>
        </button>
      </form>

      {result && (
        <div className="bg-white rounded-2xl p-6 border border-amber-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-slate-900 capitalize">
              {translateCropName(language, result.crop_name)} — {t('yieldPage.forecastHeading')}
            </h2>
            <VoiceReadAloud text={localizedSummary} label={t('common.speak')} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-100">
              <span className="text-xs text-slate-600">{t('results.yieldPerHa')}</span>
              <p className="text-2xl font-black text-amber-900">{result.predicted_yield_t_ha} t/{t('common.hectares')}</p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
              <span className="text-xs text-slate-600">{t('results.totalYield')}</span>
              <p className="text-2xl font-black text-emerald-900">{result.total_farm_yield_tonnes} t</p>
            </div>
            <div className="p-4 rounded-xl bg-sky-50 border border-sky-100">
              <span className="text-xs text-slate-600">{t('yieldPage.modelMetricsLabel')}</span>
              <p className="text-lg font-black text-sky-900">
                R² {result.model_metrics?.r2_score} • {result.model_metrics?.rmse_t_ha} t/{t('common.hectares')}
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-700">{localizedSummary}</p>

          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <strong>{t('yieldPage.baselineWarningTitle')}:</strong> {t('yieldPage.baselineWarningText')}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
