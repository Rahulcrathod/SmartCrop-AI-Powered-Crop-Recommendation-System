import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getStoredToken } from '../services/api';

export function useVoiceAssistant() {
  const { language, speechLang, t } = useLanguage();
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState([]);
  const [voiceWarning, setVoiceWarning] = useState('');
  const audioRef = useRef(null);
  const audioUrlRef = useRef('');

  const sttSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
  const browserTtsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const ttsSupported = true; // Supported via browser Web Speech API or backend neural TTS audio

  useEffect(() => {
    if (!browserTtsSupported) return;
    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices() || []);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [browserTtsSupported]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  const stopAllAudio = () => {
    if (browserTtsSupported) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = '';
    }
    setIsSpeaking(false);
  };

  const startListening = (onTranscript) => {
    setVoiceWarning('');
    if (!sttSupported) {
      setVoiceWarning(t('errors.voiceUnsupported'));
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = speechLang;
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setIsListening(false);
      if (onTranscript && transcript) {
        onTranscript(transcript);
      }
    };
    recognition.onerror = (event) => {
      setIsListening(false);
      setVoiceWarning(`Speech input error (${event.error || 'unavailable'}).`);
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const speakWithBrowserFallback = (cleanText) => {
    if (!browserTtsSupported) {
      setVoiceWarning(t('errors.voiceUnsupported'));
      setIsSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = speechLang;
    const langPrefix = speechLang.split('-')[0].toLowerCase();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === speechLang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const speakText = async (text) => {
    setVoiceWarning('');
    if (isSpeaking) {
      stopAllAudio();
      return;
    }

    const clean = (text || '').replace(/[*#_`]/g, '').trim();
    if (!clean) return;

    // Prefer native browser voice ONLY if an exact regional/Indian voice is installed locally
    const langPrefix = speechLang.split('-')[0].toLowerCase();
    const exactVoice =
      voices.find((v) => v.lang.toLowerCase() === speechLang.toLowerCase()) ||
      (langPrefix !== 'en' && voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)));

    if (exactVoice && browserTtsSupported) {
      speakWithBrowserFallback(clean);
      return;
    }

    // Use backend neural / regional TTS endpoint (/api/tts) so all 8 languages work in every browser (e.g. Firefox)
    const token = getStoredToken();
    if (token) {
      try {
        setIsSpeaking(true);
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ text: clean, language }),
        });
        if (!res.ok) {
          throw new Error(`TTS HTTP ${res.status}`);
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => stopAllAudio();
        audio.onerror = () => {
          stopAllAudio();
          speakWithBrowserFallback(clean);
        };
        await audio.play();
        return;
      } catch {
        stopAllAudio();
      }
    }

    speakWithBrowserFallback(clean);
  };

  return {
    sttSupported,
    ttsSupported,
    isListening,
    isSpeaking,
    voiceWarning,
    startListening,
    speakText,
    stopAllAudio,
  };
}
