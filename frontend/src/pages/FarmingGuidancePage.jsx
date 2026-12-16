import React, { useEffect, useState } from 'react';
import { Droplets, FlaskConical, RefreshCw } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import { translateCropName, translateIrrigation, translateSoilType } from '../localization';
import LocationPicker from '../components/LocationPicker';

const CROPS_22 = [
  'rice', 'maize', 'chickpea', 'kidneybeans', 'pigeonpeas', 'mothbeans',
  'mungbean', 'blackgram', 'lentil', 'pomegranate', 'banana', 'mango',
  'grapes', 'watermelon', 'muskmelon', 'apple', 'orange', 'papaya',
  'coconut', 'cotton', 'jute', 'coffee',
];

const SOIL_TYPES = [
  'Alluvial Loam',
  'Black Cotton Soil',
  'Red Laterite Soil',
  'Sandy Arid Soil',
  'Clayey Loam',
  'Silty Loam',
];

const IRRIGATION_METHODS = ['drip', 'sprinkler', 'canal', 'flood', 'rainfed'];

export default function FarmingGuidancePage() {
  const { t, language } = useLanguage();
  const { notify } = useNotification();
  const [savedFarms, setSavedFarms] = useState([]);

  const [irrForm, setIrrForm] = useState({
    crop_name: 'rice',
    growth_stage: 'vegetative',
    irrigation_method: 'drip',
    farm_size_hectares: 2.0,
    farm_location: '',
  });
  const [irrResult, setIrrResult] = useState(null);
  const [irrLoading, setIrrLoading] = useState(false);

  const [npkForm, setNpkForm] = useState({
    crop_name: 'rice',
    nitrogen: 60,
    phosphorus: 30,
    potassium: 35,
    ph: 6.4,
    farm_size_hectares: 2.0,
    soil_type: 'Alluvial Loam',
  });
  const [npkResult, setNpkResult] = useState(null);
  const [npkLoading, setNpkLoading] = useState(false);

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
          setIrrForm((p) => ({
            ...p,
            farm_location: loc,
            farm_size_hectares: dash.latest_farm?.farm_size_hectares || p.farm_size_hectares,
            irrigation_method: dash.latest_farm?.irrigation_method || p.irrigation_method,
          }));
        }
      })
      .catch(() => {});
  }, []);

  const handleIrrigation = async (e) => {
    e.preventDefault();
    setIrrLoading(true);
    try {
      const data = await apiRequest('/api/farmer/guidance/irrigation', {
        method: 'POST',
        body: JSON.stringify({
          ...irrForm,
          farm_size_hectares: Number(irrForm.farm_size_hectares),
        }),
      });
      setIrrResult(data);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setIrrLoading(false);
    }
  };

  const handleNutrients = async (e) => {
    e.preventDefault();
    setNpkLoading(true);
    try {
      const data = await apiRequest('/api/farmer/guidance/nutrients', {
        method: 'POST',
        body: JSON.stringify({
          ...npkForm,
          nitrogen: Number(npkForm.nitrogen),
          phosphorus: Number(npkForm.phosphorus),
          potassium: Number(npkForm.potassium),
          ph: Number(npkForm.ph),
          farm_size_hectares: Number(npkForm.farm_size_hectares),
        }),
      });
      setNpkResult(data);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setNpkLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">{t('guidancePage.title')}</h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">{t('guidancePage.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Irrigation Guidance */}
        <div className="bg-white rounded-2xl p-6 border border-sky-100 shadow-sm space-y-5">
          <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
            <Droplets className="w-5 h-5 text-sky-600" />
            <span>{t('guidancePage.irrigationTitle')}</span>
          </h2>

          <form onSubmit={handleIrrigation} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('common.crop')}</label>
                <select
                  value={irrForm.crop_name}
                  onChange={(e) => setIrrForm({ ...irrForm, crop_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  {CROPS_22.map((c) => <option key={c} value={c}>{translateCropName(language, c)}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('guidancePage.growthStage')}</label>
                <select
                  value={irrForm.growth_stage}
                  onChange={(e) => setIrrForm({ ...irrForm, growth_stage: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="germination">{t('guidancePage.stageGermination')}</option>
                  <option value="vegetative">{t('guidancePage.stageVegetative')}</option>
                  <option value="maturity">{t('guidancePage.stageMaturity')}</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('soil.irrigationMethod')}</label>
                <select
                  value={irrForm.irrigation_method}
                  onChange={(e) => setIrrForm({ ...irrForm, irrigation_method: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  {IRRIGATION_METHODS.map((m) => (
                    <option key={m} value={m}>{translateIrrigation(language, m)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('soil.farmSize')}</label>
                <input
                  type="number"
                  min={0.1}
                  step="0.1"
                  value={irrForm.farm_size_hectares}
                  onChange={(e) => setIrrForm({ ...irrForm, farm_size_hectares: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
            </div>

            <LocationPicker
              value={irrForm.farm_location}
              onChange={(val) => setIrrForm((p) => ({ ...p, farm_location: val }))}
              savedFarms={savedFarms}
              onSelectFarm={(farm) => setIrrForm((p) => ({ ...p, farm_location: farm.location }))}
              onDetectCoords={(_lat, _lon, coordStr) => setIrrForm((p) => ({ ...p, farm_location: coordStr }))}
              showVoice={false}
            />

            <button
              type="submit"
              disabled={irrLoading}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold flex items-center justify-center gap-2"
            >
              {irrLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
              <span>{t('guidancePage.calcIrrigationBtn')}</span>
            </button>
          </form>

          {irrResult?.guidance && (
            <div className="space-y-3 pt-3 border-t border-slate-100 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-sky-50">
                  <span className="text-slate-500">{t('guidancePage.seasonalNeed')}</span>
                  <div className="font-bold text-sky-900">{irrResult.guidance.seasonal_water_requirement_mm} mm</div>
                </div>
                <div className="p-3 rounded-xl bg-sky-50">
                  <span className="text-slate-500">{t('guidancePage.dailyVolume')}</span>
                  <div className="font-bold text-sky-900">
                    {irrResult.guidance.estimated_daily_volume_liters.toLocaleString()} {t('guidancePage.litersPerDay')}
                  </div>
                </div>
              </div>
              <ul className="list-disc list-inside space-y-1 text-slate-700">
                {irrResult.guidance.recommendations.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                <strong>{t('common.assumptions')}:</strong>
                {irrResult.guidance.assumptions.map((a, i) => <p key={i}>• {a}</p>)}
              </div>
            </div>
          )}
        </div>

        {/* NPK Nutrient Guidance */}
        <div className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-sm space-y-5">
          <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-emerald-600" />
            <span>{t('guidancePage.npkTitle')}</span>
          </h2>

          <form onSubmit={handleNutrients} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('common.crop')}</label>
                <select
                  value={npkForm.crop_name}
                  onChange={(e) => setNpkForm({ ...npkForm, crop_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  {CROPS_22.map((c) => <option key={c} value={c}>{translateCropName(language, c)}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('soil.soilType')}</label>
                <select
                  value={npkForm.soil_type}
                  onChange={(e) => setNpkForm({ ...npkForm, soil_type: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  {SOIL_TYPES.map((s) => <option key={s} value={s}>{translateSoilType(language, s)}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('soil.nitrogen')}</label>
                <input
                  type="number"
                  value={npkForm.nitrogen}
                  onChange={(e) => setNpkForm({ ...npkForm, nitrogen: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('soil.phosphorus')}</label>
                <input
                  type="number"
                  value={npkForm.phosphorus}
                  onChange={(e) => setNpkForm({ ...npkForm, phosphorus: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('soil.potassium')}</label>
                <input
                  type="number"
                  value={npkForm.potassium}
                  onChange={(e) => setNpkForm({ ...npkForm, potassium: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('soil.ph')}</label>
                <input
                  type="number"
                  step="0.1"
                  value={npkForm.ph}
                  onChange={(e) => setNpkForm({ ...npkForm, ph: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={npkLoading}
              className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center justify-center gap-2"
            >
              {npkLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
              <span>{t('guidancePage.evalNutrientsBtn')}</span>
            </button>
          </form>

          {npkResult && (
            <div className="space-y-3 pt-3 border-t border-slate-100 text-xs">
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(npkResult.nutrient_assessment).map(([k, info]) => (
                  <div key={k} className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100">
                    <div className="uppercase font-bold text-slate-600">{k}</div>
                    <div className="font-bold text-emerald-900">{info.status}</div>
                    <div className="text-[11px] text-slate-500">
                      {info.input_kg_ha} / {info.reference_kg_ha} kg/ha
                    </div>
                  </div>
                ))}
              </div>
              <ul className="list-disc list-inside space-y-1 text-slate-700">
                {npkResult.suggestions.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                <strong>{t('common.assumptions')}:</strong>
                {npkResult.assumptions.map((a, i) => <p key={i}>• {a}</p>)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
