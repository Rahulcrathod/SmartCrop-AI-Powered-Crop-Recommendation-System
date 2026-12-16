import React from 'react';
import { Mic, Volume2, Square } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useVoiceAssistant } from '../hooks/useVoiceAssistant';

export function VoiceFieldMic({ onResult, numericOnly = false, label }) {
  const { t } = useLanguage();
  const { sttSupported, isListening, voiceWarning, startListening } = useVoiceAssistant();

  const handleClick = () => {
    startListening((transcript) => {
      if (numericOnly) {
        const match = transcript.match(/\d+(\.\d+)?/);
        if (match) {
          onResult(match[0]);
        }
      } else {
        onResult(transcript);
      }
    });
  };

  return (
    <div className="inline-flex flex-col items-end">
      <button
        type="button"
        onClick={handleClick}
        disabled={!sttSupported}
        title={sttSupported ? (label || t('common.voiceInput')) : t('errors.voiceUnsupported')}
        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
          isListening
            ? 'bg-red-600 text-white animate-pulse'
            : sttSupported
            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
        }`}
      >
        <Mic className="w-3.5 h-3.5" />
        <span>{isListening ? t('common.listening') : t('common.voiceInput')}</span>
      </button>
      {voiceWarning && <span className="text-[10px] text-amber-700 mt-1">{voiceWarning}</span>}
    </div>
  );
}

export function VoiceReadAloud({ text, label }) {
  const { t } = useLanguage();
  const { ttsSupported, isSpeaking, voiceWarning, speakText } = useVoiceAssistant();

  return (
    <div className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={() => speakText(text)}
        disabled={!ttsSupported}
        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
          isSpeaking
            ? 'bg-amber-100 border-amber-300 text-amber-900'
            : ttsSupported
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
            : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
        }`}
      >
        {isSpeaking ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        <span>{isSpeaking ? t('common.stopSpeaking') : (label || t('common.speak'))}</span>
      </button>
      {voiceWarning && <span className="text-[11px] text-amber-700 mt-1">{voiceWarning}</span>}
    </div>
  );
}
