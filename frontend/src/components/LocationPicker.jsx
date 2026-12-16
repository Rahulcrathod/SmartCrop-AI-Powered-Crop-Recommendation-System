import React, { useState } from 'react';
import { MapPin, Navigation, RefreshCw, Sprout } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import { VoiceFieldMic } from './VoiceControls';

export default function LocationPicker({
  value,
  onChange,
  onDetectCoords,
  savedFarms = [],
  onSelectFarm,
  showVoice = true,
}) {
  const { t } = useLanguage();
  const { notify } = useNotification();
  const [detecting, setDetecting] = useState(false);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      notify(t('locationPicker.gpsUnsupported'), 'error');
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lon = pos.coords.longitude.toFixed(4);
        const coordString = `${lat},${lon}`;
        onChange(coordString);
        notify(t('locationPicker.gpsSuccess'), 'info');
        if (onDetectCoords) {
          onDetectCoords(Number(lat), Number(lon), coordString);
        }
        setDetecting(false);
      },
      () => {
        setDetecting(false);
        notify(t('locationPicker.gpsDenied'), 'error');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  };

  return (
    <div className="space-y-2.5">
      {savedFarms.length > 0 && (
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
            <Sprout className="w-3.5 h-3.5 text-emerald-600" />
            <span>{t('locationPicker.savedFarms')}</span>
          </label>
          <select
            value=""
            onChange={(e) => {
              const selected = savedFarms.find((f) => String(f.id) === e.target.value);
              if (selected) {
                onChange(selected.location);
                if (onSelectFarm) onSelectFarm(selected);
              }
            }}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            <option value="">{t('locationPicker.selectSavedFarm')}</option>
            {savedFarms.map((farm) => (
              <option key={farm.id} value={farm.id}>
                {farm.farm_name} — {farm.location} ({farm.farm_size_hectares} ha)
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-emerald-600" />
          <span>{t('soil.farmLocation')}</span>
        </label>
        {showVoice && <VoiceFieldMic onResult={(spoken) => onChange(spoken)} />}
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t('locationPicker.manualPlaceholder')}
          className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={detecting}
          className="px-3.5 py-2.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60 whitespace-nowrap"
        >
          {detecting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
          <span>{detecting ? t('locationPicker.detecting') : t('locationPicker.detectGps')}</span>
        </button>
      </div>
    </div>
  );
}
