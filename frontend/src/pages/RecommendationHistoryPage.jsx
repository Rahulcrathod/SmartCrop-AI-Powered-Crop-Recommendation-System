import React, { useEffect, useState } from 'react';
import { History, Sprout, TrendingUp, Bug } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import { formatLocalizedXaiSummary, translateCropName, translateIrrigation } from '../localization';

export default function RecommendationHistoryPage() {
  const { t, language } = useLanguage();
  const { notify } = useNotification();
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/farmer/history')
      .then(setHistory)
      .catch((err) => notify(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-sm text-emerald-700">{t('common.loading')}</div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-sm flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
          <History className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('historyPage.title')}</h1>
          <p className="text-xs text-slate-500">{t('historyPage.subtitle')}</p>
        </div>
      </div>

      {/* Crop Recommendations */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <Sprout className="w-4 h-4 text-emerald-600" />
          <span>{t('historyPage.recHistory')} ({history?.recommendations?.length || 0})</span>
        </h2>

        {!history?.recommendations?.length ? (
          <p className="text-xs text-slate-500">{t('common.noData')}</p>
        ) : (
          <div className="space-y-3">
            {history.recommendations.map((rec) => (
              <div key={rec.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div className="font-extrabold text-sm text-emerald-900 capitalize">
                    {translateCropName(language, rec.recommended_crop)} ({Math.round(rec.confidence * 1000) / 10}%)
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {new Date(rec.created_at).toLocaleString()}
                  </span>
                </div>
                <div className="text-slate-600">
                  {t('common.location')}: <strong>{rec.resolved_location || rec.farm_location}</strong> • N={rec.nitrogen}, P={rec.phosphorus}, K={rec.potassium}, pH={rec.ph} • {rec.temperature_c}°C, {rec.humidity_pct}%, {rec.rainfall_mm}mm
                  {rec.predicted_yield_t_ha && <> • {t('results.yieldTitle')}: <strong>{rec.predicted_yield_t_ha} t/{t('common.hectares')}</strong></>}
                </div>
                <p className="text-slate-700">
                  {formatLocalizedXaiSummary(language, {
                    recommended_crop: rec.recommended_crop,
                    confidence_percent: Math.round(rec.confidence * 1000) / 10,
                    top_3_crops: rec.top_3_crops,
                    xai: rec.xai,
                  })}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Yield History */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-amber-600" />
          <span>{t('historyPage.yieldHistory')} ({history?.yield_predictions?.length || 0})</span>
        </h2>
        {!history?.yield_predictions?.length ? (
          <p className="text-xs text-slate-500">{t('common.noData')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 border-b">
                <tr>
                  <th className="py-2 pr-4">{t('common.crop')}</th>
                  <th className="py-2 pr-4">{t('soil.farmSize')}</th>
                  <th className="py-2 pr-4">{t('soil.irrigationMethod')}</th>
                  <th className="py-2 pr-4">{t('results.yieldPerHa')}</th>
                  <th className="py-2 pr-4">{t('results.totalYield')}</th>
                  <th className="py-2">{t('common.date')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {history.yield_predictions.map((y) => (
                  <tr key={y.id}>
                    <td className="py-2 pr-4 font-bold capitalize">{translateCropName(language, y.crop_name)}</td>
                    <td className="py-2 pr-4">{y.farm_size_hectares}</td>
                    <td className="py-2 pr-4">{translateIrrigation(language, y.irrigation_method)}</td>
                    <td className="py-2 pr-4 font-semibold text-amber-700">{y.predicted_yield_t_ha}</td>
                    <td className="py-2 pr-4 font-semibold text-emerald-700">{y.total_farm_yield_tonnes}</td>
                    <td className="py-2 text-slate-500">{new Date(y.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Disease History */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <Bug className="w-4 h-4 text-rose-600" />
          <span>{t('historyPage.diseaseHistory')} ({history?.disease_scans?.length || 0})</span>
        </h2>
        {!history?.disease_scans?.length ? (
          <p className="text-xs text-slate-500">{t('common.noData')}</p>
        ) : (
          <div className="space-y-2 text-xs">
            {history.disease_scans.map((d) => (
              <div key={d.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-800">{d.image_filename}</span> ({d.image_format}, {Math.round(d.file_size_bytes / 1024)} KB) —{' '}
                  <span className="font-semibold text-amber-800">{d.predicted_condition || d.status}</span>
                </div>
                <span className="text-slate-400">{new Date(d.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
