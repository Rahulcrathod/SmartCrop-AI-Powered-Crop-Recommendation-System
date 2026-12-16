import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Brain,
  TrendingUp,
  CloudSun,
  ArrowRight,
  FlaskConical,
  AlertTriangle,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  formatLocalizedXaiSummary,
  formatLocalizedYieldSummary,
  translateCropName,
  translateFeatureName,
  translateWeatherCondition,
} from '../localization';
import { VoiceReadAloud } from '../components/VoiceControls';

export default function RecommendationResultsPage({ lastResult }) {
  const { t, language } = useLanguage();
  const [result, setResult] = useState(lastResult || null);

  useEffect(() => {
    if (lastResult) {
      setResult(lastResult);
      return;
    }
    const saved = sessionStorage.getItem('smartcrop_last_result');
    if (saved) {
      try {
        setResult(JSON.parse(saved));
      } catch {
        setResult(null);
      }
    }
  }, [lastResult]);

  if (!result) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-4">
        <FlaskConical className="w-10 h-10 text-emerald-600 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">{t('results.emptyTitle')}</h1>
        <p className="text-sm text-slate-600">{t('results.emptyDesc')}</p>
        <Link
          to="/farmer/soil-input"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-sm"
        >
          <span>{t('nav.soilInput')}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const rec = result.recommendation;
  const xai = rec.xai;
  const weather = result.weather;
  const yieldPred = result.yield_prediction;
  const localizedSummary = formatLocalizedXaiSummary(language, rec);
  const localizedYieldText = formatLocalizedYieldSummary(language, yieldPred);
  const spokenSummary = `${localizedSummary} ${localizedYieldText}`;

  const alignmentLabel = (align) => {
    if (align === 'within_typical_range') return t('results.withinRange');
    if (align === 'below_typical_range') return t('results.belowRange');
    if (align === 'above_typical_range') return t('results.aboveRange');
    return '';
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-green-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
            <CheckCircle2 className="w-4 h-4" />
            <span>{t('results.bestCrop')}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black capitalize">
            {translateCropName(language, rec.recommended_crop)}
          </h1>
          <p className="text-xs text-emerald-200">
            {t('results.confidence')}: <strong>{rec.confidence_percent}%</strong> • {t('results.modelTestAcc')}:{' '}
            <strong>{Math.round((rec.model_metrics?.test_accuracy || 0) * 1000) / 10}%</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <VoiceReadAloud text={spokenSummary} label={t('results.listenSummary')} />
          <Link
            to="/farmer/guidance"
            className="px-4 py-2 rounded-xl bg-emerald-400 text-emerald-950 font-bold text-xs hover:bg-emerald-300 transition"
          >
            {t('nav.guidance')} →
          </Link>
        </div>
      </div>

      {/* Top 3 + Auto-Fetched Weather + Yield */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top 3 */}
        <div className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-sm space-y-4">
          <h2 className="font-bold text-sm text-slate-900">{t('results.top3Title')}</h2>
          <div className="space-y-3">
            {rec.top_3_crops.map((item, idx) => (
              <div key={item.crop} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span className="capitalize text-slate-800">
                    #{idx + 1} {translateCropName(language, item.crop)}
                  </span>
                  <span className="text-emerald-700">{item.confidence_percent}%</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${idx === 0 ? 'bg-emerald-600' : idx === 1 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                    style={{ width: `${Math.min(100, Math.max(4, item.confidence_percent))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Weather Context */}
        <div className="bg-white rounded-2xl p-6 border border-sky-100 shadow-sm space-y-3">
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <CloudSun className="w-4 h-4 text-sky-600" />
            <span>{t('results.weatherUsed')}</span>
          </h2>
          <p className="text-xs font-semibold text-sky-800">
            {weather.resolved_location} •{' '}
            {translateWeatherCondition(language, weather.weather_condition_key, weather.weather_condition)}
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-sky-50">
              <span className="text-slate-500">{t('results.temperature')}</span>
              <div className="font-bold text-slate-900">{weather.temperature_c} °C</div>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-50">
              <span className="text-slate-500">{t('results.humidity')}</span>
              <div className="font-bold text-slate-900">{weather.humidity_pct} %</div>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-50">
              <span className="text-slate-500">{t('results.rainfall')}</span>
              <div className="font-bold text-slate-900">{weather.rainfall_mm} mm</div>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-50">
              <span className="text-slate-500">{t('results.windSpeed')}</span>
              <div className="font-bold text-slate-900">{weather.wind_speed_kmh} km/h</div>
            </div>
          </div>
          <p className="text-[11px] text-slate-400">
            {t('results.providerLabel')}: {weather.provider}
          </p>
        </div>

        {/* Baseline Yield Estimate + Prominent Calibration Warning */}
        <div className="bg-white rounded-2xl p-6 border border-amber-200 shadow-sm space-y-3">
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-600" />
            <span>{t('results.yieldTitle')}</span>
          </h2>
          {yieldPred?.available ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-amber-50">
                  <span className="text-slate-600">{t('results.yieldPerHa')}</span>
                  <div className="text-xl font-black text-amber-800">{yieldPred.predicted_yield_t_ha} t/{t('common.hectares')}</div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50">
                  <span className="text-slate-600">{t('results.totalYield')}</span>
                  <div className="text-xl font-black text-amber-800">{yieldPred.total_farm_yield_tonnes} t</div>
                </div>
              </div>
              <p className="text-xs text-slate-700">{localizedYieldText}</p>
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block">{t('yieldPage.baselineWarningTitle')}</strong>
                  <span>{t('yieldPage.baselineWarningText')}</span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">{yieldPred?.message || t('common.noData')}</p>
          )}
        </div>
      </div>

      {/* XAI Explanation */}
      <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Brain className="w-5 h-5 text-purple-600" />
              <span>{t('results.xaiTitle')}</span>
            </h2>
            <p className="text-xs text-slate-500">{t('results.xaiMethod')}</p>
          </div>
          <VoiceReadAloud text={localizedSummary} label={t('common.speak')} />
        </div>

        <p className="text-sm text-slate-700 bg-purple-50/70 border border-purple-100 rounded-xl p-4 leading-relaxed">
          {localizedSummary}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {xai.feature_contributions.map((fc) => {
            const pctWidth = Math.min(100, Math.max(6, Math.abs(fc.local_contribution) * 220));
            const isPositive = fc.local_contribution >= 0;
            return (
              <div key={fc.feature} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between font-bold">
                  <span>{translateFeatureName(language, fc.feature)}</span>
                  <span className={isPositive ? 'text-emerald-700' : 'text-amber-700'}>
                    {fc.local_contribution >= 0 ? '+' : ''}{fc.local_contribution.toFixed(4)}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${isPositive ? 'bg-emerald-600' : 'bg-amber-500'}`}
                    style={{ width: `${pctWidth}%` }}
                  />
                </div>
                <div className="flex flex-wrap justify-between gap-1 text-[11px] text-slate-500">
                  <span>{t('results.inputLabel')}: <strong>{fc.input_value}</strong> ({alignmentLabel(fc.alignment)})</span>
                  {fc.typical_range_p10_p90 && (
                    <span>{t('results.typicalRangeLabel')}: {fc.typical_range_p10_p90[0]} – {fc.typical_range_p10_p90[1]}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
