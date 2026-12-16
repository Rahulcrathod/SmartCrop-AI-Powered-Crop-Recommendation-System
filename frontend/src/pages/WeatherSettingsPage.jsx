import React, { useEffect, useState } from 'react';
import { CloudSun, KeyRound, CheckCircle2, AlertTriangle, RefreshCw, Shield } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';

export default function WeatherSettingsPage() {
  const { t } = useLanguage();
  const { notify } = useNotification();

  const [config, setConfig] = useState(null);
  const [recentErrors, setRecentErrors] = useState([]);
  const [form, setForm] = useState({
    provider: 'openweathermap',
    api_key: '',
    enabled: true,
    units: 'metric',
    timeout_seconds: 8,
  });
  const [testLocation, setTestLocation] = useState('Bengaluru,IN');
  const [testResult, setTestResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/api/admin/weather-config');
      setConfig(data.config);
      setRecentErrors(data.recent_errors || []);
      setForm((prev) => ({
        ...prev,
        provider: data.config.provider || 'openweathermap',
        enabled: Boolean(data.config.enabled),
        units: data.config.units || 'metric',
        timeout_seconds: data.config.timeout_seconds || 8,
        api_key: '',
      }));
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/admin/weather-config', {
        method: 'PUT',
        body: JSON.stringify({
          provider: form.provider,
          api_key: form.api_key.trim() ? form.api_key.trim() : null,
          enabled: form.enabled,
          units: form.units,
          timeout_seconds: Number(form.timeout_seconds),
        }),
      });
      notify('Weather API configuration updated securely on server.', 'success');
      await loadConfig();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await apiRequest(
        `/api/admin/weather-config/test?location=${encodeURIComponent(testLocation)}`,
        { method: 'POST' }
      );
      setTestResult(res);
      notify(res.connected ? 'Weather API connection succeeded.' : `Connection failed: ${res.error}`, res.connected ? 'success' : 'error');
      await loadConfig();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-600">{t('common.loading')}</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-amber-200 shadow-sm space-y-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
          <CloudSun className="w-3.5 h-3.5" />
          <span>Admin-Managed Weather Integration</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t('nav.weatherSettings')}</h1>
        <p className="text-xs sm:text-sm text-slate-600">
          API keys are encrypted and stored strictly on the backend. Keys are never exposed in frontend code or responses.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configuration Form */}
        <form onSubmit={handleSave} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 text-xs">
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-600" />
            <span>Weather Provider & API Key</span>
          </h2>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Weather API Provider</label>
            <select
              value={form.provider}
              onChange={(e) => setForm({ ...form, provider: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 bg-white text-sm"
            >
              <option value="openweathermap">OpenWeatherMap (api.openweathermap.org)</option>
              <option value="weatherapi">WeatherAPI.com (api.weatherapi.com)</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              API Key (Current: <span className="font-mono text-emerald-700">{config?.masked_api_key}</span>)
            </label>
            <input
              type="password"
              value={form.api_key}
              onChange={(e) => setForm({ ...form, api_key: e.target.value })}
              placeholder="Enter new API key (leave blank to keep existing key)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Timeout (seconds)</label>
              <input
                type="number"
                min={2}
                max={30}
                value={form.timeout_seconds}
                onChange={(e) => setForm({ ...form, timeout_seconds: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                  className="rounded accent-emerald-600"
                />
                <span>Weather Fetching Enabled</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold text-sm flex items-center justify-center gap-2"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
            <span>Save Weather Configuration</span>
          </button>
        </form>

        {/* Connection Tester & Status */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 text-xs">
          <h2 className="font-bold text-sm text-slate-900">Connection Status & Live Verification</h2>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="flex items-center gap-2">
              {config?.last_status === 'connected' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              )}
              <span className="font-bold uppercase">Status: {config?.last_status}</span>
            </div>
            <p>Key Source: <strong>{config?.key_source}</strong></p>
            {config?.last_checked_at && <p>Last Checked: {new Date(config.last_checked_at).toLocaleString()}</p>}
            {config?.last_error && <p className="text-red-700">Last Error: {config.last_error}</p>}
          </div>

          <div className="space-y-2">
            <label className="block font-bold text-slate-700">Test Location Query</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={testLocation}
                onChange={(e) => setTestLocation(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold inline-flex items-center gap-1.5"
              >
                {testing && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Check Connection</span>
              </button>
            </div>
          </div>

          {testResult && (
            <div className={`p-3.5 rounded-xl border ${testResult.connected ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'}`}>
              {testResult.connected ? (
                <div>
                  <strong>Connected!</strong> {testResult.sample_location}: {testResult.sample_temperature_c}°C ({testResult.latency_ms} ms)
                </div>
              ) : (
                <div>
                  <strong>Failed ({testResult.code}):</strong> {testResult.error}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* API Error Logs */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
        <h2 className="font-bold text-sm text-slate-900">Weather API Error Logs ({recentErrors.length})</h2>
        {!recentErrors.length ? (
          <p className="text-xs text-slate-500">No Weather API errors recorded.</p>
        ) : (
          <div className="space-y-2 text-xs max-h-64 overflow-y-auto">
            {recentErrors.map((err) => (
              <div key={err.id} className="p-3 rounded-xl bg-red-50 border border-red-100 flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-bold text-red-800 mr-2">[{err.endpoint} • HTTP {err.status_code || '?'}]</span>
                  <span className="text-slate-800">{err.error_message}</span>
                  {err.location_query && <span className="text-slate-500 ml-2">(Location: {err.location_query})</span>}
                </div>
                <span className="text-[11px] text-slate-400">{new Date(err.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
