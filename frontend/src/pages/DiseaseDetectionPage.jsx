import React, { useEffect, useRef, useState } from 'react';
import {
  Bug,
  Upload,
  Camera,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  Leaf,
  Info,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import {
  translateDiseaseExplanation,
  translateDiseaseInfo,
  translateSafeNextSteps,
} from '../localization';
import { VoiceReadAloud } from '../components/VoiceControls';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/bmp'];
const MAX_BYTES = 5 * 1024 * 1024;

export default function DiseaseDetectionPage() {
  const { t, language } = useLanguage();
  const { notify } = useNotification();

  const [selectedCrop, setSelectedCrop] = useState('auto');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const validateAndSelectFile = (file) => {
    setError('');
    setScanResult(null);
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError(t('diseasePage.invalidFormat'));
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(t('diseasePage.fileTooLarge'));
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const startCamera = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(t('errors.genericError'));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch {
      setError(t('errors.genericError'));
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'camera_leaf_capture.jpg', { type: 'image/jpeg' });
        validateAndSelectFile(file);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
      setCameraActive(false);
    }, 'image/jpeg', 0.9);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError(t('diseasePage.emptyPrompt'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', selectedFile);
      fd.append('selected_crop', selectedCrop);
      const data = await apiRequest('/api/farmer/disease/detect', {
        method: 'POST',
        body: fd,
      });
      setScanResult(data);
    } catch (err) {
      setError(err.message);
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const formatCropLabel = (cropVal) => {
    if (!cropVal) return t('diseasePage.cropAuto');
    const lower = cropVal.toLowerCase();
    if (lower.includes('tomato')) return t('diseasePage.cropTomato');
    if (lower.includes('rice')) return t('diseasePage.cropRice');
    return t('diseasePage.cropAuto');
  };

  const predLoc =
    scanResult && (scanResult.status === 'predicted' || scanResult.status === 'inconclusive')
      ? translateDiseaseInfo(language, scanResult.predicted_class, scanResult)
      : null;

  const explanationText =
    scanResult && (scanResult.status === 'predicted' || scanResult.status === 'inconclusive')
      ? translateDiseaseExplanation(language, scanResult)
      : '';

  const nextSteps =
    scanResult && (scanResult.status === 'predicted' || scanResult.status === 'inconclusive')
      ? translateSafeNextSteps(language, scanResult)
      : [];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-rose-100 shadow-sm space-y-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-bold">
          <Bug className="w-3.5 h-3.5" />
          <span>{t('diseasePage.badge')}</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t('diseasePage.title')}</h1>
        <p className="text-xs sm:text-sm text-slate-600">{t('diseasePage.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload / Camera Panel */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Leaf className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('diseasePage.selectCropLabel')}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'auto', label: t('diseasePage.cropAuto') },
                { id: 'tomato', label: t('diseasePage.cropTomato') },
                { id: 'rice', label: t('diseasePage.cropRice') },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSelectedCrop(opt.id);
                    setScanResult(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    selectedCrop === opt.id
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition">
              <Upload className="w-4 h-4" />
              <span>{t('diseasePage.uploadBtn')}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/bmp"
                capture="environment"
                className="hidden"
                onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
              />
            </label>

            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition"
            >
              <Camera className="w-4 h-4" />
              <span>{t('diseasePage.cameraBtn')}</span>
            </button>
          </div>

          {cameraActive && (
            <div className="space-y-2">
              <video ref={videoRef} autoPlay playsInline className="w-full rounded-xl border border-slate-300 bg-black" />
              <button
                type="button"
                onClick={capturePhoto}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs"
              >
                {t('diseasePage.captureBtn')}
              </button>
            </div>
          )}

          {previewUrl && (
            <div className="space-y-2">
              <img src={previewUrl} alt="Selected leaf" className="max-h-64 rounded-xl border border-slate-200 object-contain mx-auto" />
              <p className="text-[11px] text-center text-slate-500">
                {selectedFile?.name} ({Math.round((selectedFile?.size || 0) / 1024)} KB)
              </p>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading || !selectedFile}
            className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Bug className="w-4 h-4" />}
            <span>{t('diseasePage.analyzeBtn')}</span>
          </button>
        </div>

        {/* Result Panel */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-sm text-slate-900">{t('diseasePage.outputTitle')}</h2>

          {!scanResult ? (
            <p className="text-xs text-slate-500">{t('diseasePage.emptyPrompt')}</p>
          ) : scanResult.status === 'non_leaf_rejected' ? (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 space-y-2.5">
              <div className="font-bold flex items-center gap-2 text-sm">
                <ShieldAlert className="w-5 h-5 text-red-600 flex-shrink-0" />
                <span>{t('diseasePage.nonLeafTitle')}</span>
              </div>
              <p className="font-semibold">{t('diseasePage.nonLeafDesc')}</p>
              <VoiceReadAloud text={t('diseasePage.nonLeafDesc')} label={t('common.speak')} />
            </div>
          ) : scanResult.status === 'inconclusive' ? (
            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-2">
                <div className="font-bold flex items-center gap-2 text-sm">
                  <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                  <span>{t('diseasePage.inconclusiveTitle')}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  <div>
                    <span className="text-amber-800">{t('diseasePage.selectedCropLabel')}:</span>{' '}
                    <strong>{formatCropLabel(scanResult.crop || scanResult.selected_crop)}</strong>
                  </div>
                  <div>
                    <span className="text-amber-800">{t('results.confidence')}:</span>{' '}
                    <strong>{scanResult.confidence_percent}% (&lt; {scanResult.confidence_threshold_percent}%)</strong>
                  </div>
                </div>
                <div>
                  <span className="text-amber-800">{t('diseasePage.predictionLabel')}:</span>{' '}
                  <strong>{predLoc?.name}</strong>
                </div>
                <p className="text-amber-900">{t('diseasePage.inconclusiveDesc')}</p>
              </div>

              {explanationText && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-slate-600" />
                    <span>{t('diseasePage.explanationLabel')}</span>
                  </div>
                  <p className="text-slate-700">{explanationText}</p>
                </div>
              )}

              {nextSteps.length > 0 && (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                  <div className="font-bold text-emerald-900">{t('diseasePage.nextStepsLabel')}</div>
                  <ul className="list-disc pl-4 space-y-1 text-emerald-950">
                    {nextSteps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}

              {scanResult.top_candidates?.length > 0 && (
                <div className="pt-1 space-y-1">
                  <div className="font-bold text-slate-700">{t('diseasePage.topSupportedLabel')}</div>
                  {scanResult.top_candidates.map((cand) => {
                    const locC = translateDiseaseInfo(language, cand.class_id, cand);
                    return (
                      <div key={cand.class_id} className="flex justify-between bg-amber-100/70 px-2.5 py-1.5 rounded-lg">
                        <span>{locC.name}</span>
                        <span className="font-bold">{cand.confidence_percent}%</span>
                      </div>
                    );
                  })}
                </div>
              )}

              <VoiceReadAloud
                text={`${t('diseasePage.inconclusiveTitle')}. ${explanationText} ${nextSteps.join(' ')}`}
                label={t('common.speak')}
              />
            </div>
          ) : scanResult.status === 'model_unavailable' ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>{scanResult.message}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-emerald-800 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t('diseasePage.selectedCropLabel')}: {predLoc?.crop}</span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      scanResult.confidence_level === 'high'
                        ? 'bg-emerald-200 text-emerald-900'
                        : 'bg-amber-200 text-amber-900'
                    }`}
                  >
                    {scanResult.confidence_level === 'high'
                      ? t('diseasePage.highConfBadge')
                      : t('diseasePage.modConfBadge')}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">{predLoc?.name}</h3>
                <div className="flex flex-wrap gap-4 text-emerald-900 font-semibold">
                  <span>{t('results.confidence')}: {scanResult.confidence_percent}%</span>
                  <span>{t('diseasePage.statusLabel')}: {t('diseasePage.confirmedTitle')}</span>
                </div>
              </div>

              {explanationText && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-slate-600" />
                    <span>{t('diseasePage.explanationLabel')}</span>
                  </div>
                  <p className="text-slate-700">{explanationText}</p>
                </div>
              )}

              <p><strong>{t('diseasePage.pathogenLabel')}:</strong> {predLoc?.pathogen}</p>
              <p><strong>{t('diseasePage.symptomsLabel')}:</strong> {predLoc?.symptoms}</p>

              {nextSteps.length > 0 && (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                  <div className="font-bold text-emerald-900">{t('diseasePage.nextStepsLabel')}</div>
                  <ul className="list-disc pl-4 space-y-1 text-emerald-950">
                    {nextSteps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}

              {scanResult.top_candidates?.length > 0 && (
                <div className="pt-1 space-y-1">
                  <div className="font-bold text-slate-700">{t('diseasePage.topSupportedLabel')}</div>
                  {scanResult.top_candidates.map((cand) => {
                    const locC = translateDiseaseInfo(language, cand.class_id, cand);
                    return (
                      <div key={cand.class_id} className="flex justify-between bg-slate-100 px-2.5 py-1.5 rounded-lg">
                        <span>{locC.name}</span>
                        <span className="font-bold">{cand.confidence_percent}%</span>
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="text-[11px] text-slate-500">
                <strong>{t('diseasePage.sourceLabel')}:</strong> {scanResult.reference_source}
              </p>

              <VoiceReadAloud
                text={`${predLoc?.crop}. ${predLoc?.name}. ${explanationText} ${nextSteps.join(' ')}`}
                label={t('common.speak')}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
