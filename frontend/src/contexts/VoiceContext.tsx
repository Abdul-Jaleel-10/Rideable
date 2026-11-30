import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface VoiceContextType {
  isListening: boolean;
  transcript: string;
  currentLanguage: string;
  availableLanguages: { code: string; name: string; flag: string }[];
  startListening: () => void;
  stopListening: () => void;
  speak: (text: string, lang?: string) => void;
  translate: (text: string, targetLang: string) => Promise<string>;
  setLanguage: (lang: string) => void;
  isSupported: boolean;
}

const VoiceContext = createContext<VoiceContextType | undefined>(undefined);

export const useVoice = () => {
  const context = useContext(VoiceContext);
  if (!context) {
    throw new Error('useVoice must be used within a VoiceProvider');
  }
  return context;
};

interface VoiceProviderProps {
  children: ReactNode;
}

export const VoiceProvider: React.FC<VoiceProviderProps> = ({ children }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [currentLanguage, setCurrentLanguage] = useState('en-US');
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);
  const [synthesis, setSynthesis] = useState<SpeechSynthesis | null>(null);
  const [keepAlive, setKeepAlive] = useState(false);

  const availableLanguages = [
    { code: 'en-US', name: 'English', flag: '🇺🇸' },
    { code: 'hi-IN', name: 'हिंदी', flag: '🇮🇳' },
    { code: 'es-ES', name: 'Español', flag: '🇪🇸' },
    { code: 'fr-FR', name: 'Français', flag: '🇫🇷' },
    { code: 'de-DE', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'zh-CN', name: '中文', flag: '🇨🇳' },
    { code: 'ja-JP', name: '日本語', flag: '🇯🇵' },
    { code: 'ko-KR', name: '한국어', flag: '🇰🇷' },
    { code: 'ar-SA', name: 'العربية', flag: '🇸🇦' },
    { code: 'pt-BR', name: 'Português', flag: '🇧🇷' }
  ];

  const isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;

  useEffect(() => {
    if (isSupported) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognitionInstance = new SpeechRecognition();
      
      // Keep recognition running continuously; we'll also auto-restart on end if needed
      recognitionInstance.continuous = true;
      recognitionInstance.interimResults = true;
      recognitionInstance.lang = currentLanguage;

      recognitionInstance.onstart = () => {
        setIsListening(true);
      };

      recognitionInstance.onend = () => {
        setIsListening(false);
        // Auto-restart if user intended it to keep running
        if (keepAlive) {
          // Small delay helps avoid rapid onend loops on some browsers
          setTimeout(() => {
            try {
              recognitionInstance.start();
            } catch (e) {
              // start() may throw if already started; ignore
              // console.debug('Recognition restart skipped:', e);
            }
          }, 300);
        }
      };

      recognitionInstance.onresult = (event) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setTranscript(finalTranscript);
          handleVoiceCommand(finalTranscript);
        }
      };

      recognitionInstance.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        // Attempt to recover from some transient errors if keepAlive is desired
        if (keepAlive && (event.error === 'no-speech' || event.error === 'network' || event.error === 'aborted')) {
          setTimeout(() => {
            try {
              recognitionInstance.start();
            } catch (e) {
              // Ignore
            }
          }, 500);
        } else {
          // For fatal errors, stop keepAlive
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setKeepAlive(false);
          }
        }
      };

      setRecognition(recognitionInstance);
    }

    if ('speechSynthesis' in window) {
      setSynthesis(window.speechSynthesis);
    }
  }, [currentLanguage]);

  // If recognition is recreated (e.g., language change) and keepAlive is on, restart listening
  useEffect(() => {
    if (!recognition) return;
    if (keepAlive) {
      try {
        recognition.start();
      } catch (e) {
        // ignore if already started
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recognition]);

  const handleVoiceCommand = (command: string) => {
    const lowerCommand = command.toLowerCase();
    
    // Voice command patterns
    if (lowerCommand.includes('book') && lowerCommand.includes('ride')) {
      // Navigate to book ride
      const event = new CustomEvent('voiceCommand', { detail: { action: 'bookRide' } });
      window.dispatchEvent(event);
    } else if (lowerCommand.includes('track') && lowerCommand.includes('ride')) {
      // Navigate to track ride
      const event = new CustomEvent('voiceCommand', { detail: { action: 'trackRide' } });
      window.dispatchEvent(event);
    } else if (lowerCommand.includes('history')) {
      // Navigate to ride history
      const event = new CustomEvent('voiceCommand', { detail: { action: 'rideHistory' } });
      window.dispatchEvent(event);
    } else if (lowerCommand.includes('payment')) {
      // Navigate to payments
      const event = new CustomEvent('voiceCommand', { detail: { action: 'payments' } });
      window.dispatchEvent(event);
    } else if (lowerCommand.includes('emergency') || lowerCommand.includes('help')) {
      // Trigger emergency
      const event = new CustomEvent('voiceCommand', { detail: { action: 'emergency' } });
      window.dispatchEvent(event);
    }
  };

  const startListening = () => {
    if (!recognition) return;
    setTranscript('');
    setKeepAlive(true);
    try {
      recognition.start();
    } catch (e) {
      // start may throw if already started; ignore
    }
  };

  const stopListening = () => {
    if (!recognition) return;
    setKeepAlive(false);
    try {
      recognition.stop();
    } catch (e) {
      // ignore
    }
  };

  const speak = (text: string, lang?: string) => {
    if (synthesis) {
      // Cancel any ongoing speech
      synthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang || currentLanguage;
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 0.8;
      
      synthesis.speak(utterance);
    }
  };

  const translate = async (text: string, targetLang: string): Promise<string> => {
    try {
      // Simple translation service (in production, use Google Translate API or similar)
      const translations: { [key: string]: { [key: string]: string } } = {
        'en-US': {
          'Book Your Ride': 'Book Your Ride',
          'Track Your Ride': 'Track Your Ride',
          'Ride History': 'Ride History',
          'Payments': 'Payments',
          'Pickup Location': 'Pickup Location',
          'Destination': 'Destination',
          'Emergency': 'Emergency',
          'Cancel Ride': 'Cancel Ride',
          'Driver found! They are on their way.': 'Driver found! They are on their way.',
          'Your driver has arrived!': 'Your driver has arrived!',
          'Ride in progress': 'Ride in progress'
        },
        'hi-IN': {
          'Book Your Ride': 'अपनी सवारी बुक करें',
          'Track Your Ride': 'अपनी सवारी ट्रैक करें',
          'Ride History': 'सवारी का इतिहास',
          'Payments': 'भुगतान',
          'Pickup Location': 'पिकअप स्थान',
          'Destination': 'गंतव्य',
          'Emergency': 'आपातकाल',
          'Cancel Ride': 'सवारी रद्द करें',
          'Driver found! They are on their way.': 'ड्राइवर मिल गया! वे आ रहे हैं।',
          'Your driver has arrived!': 'आपका ड्राइवर आ गया है!',
          'Ride in progress': 'सवारी चल रही है'
        },
        'es-ES': {
          'Book Your Ride': 'Reserva tu Viaje',
          'Track Your Ride': 'Rastrea tu Viaje',
          'Ride History': 'Historial de Viajes',
          'Payments': 'Pagos',
          'Pickup Location': 'Ubicación de Recogida',
          'Destination': 'Destino',
          'Emergency': 'Emergencia',
          'Cancel Ride': 'Cancelar Viaje',
          'Driver found! They are on their way.': '¡Conductor encontrado! Están en camino.',
          'Your driver has arrived!': '¡Tu conductor ha llegado!',
          'Ride in progress': 'Viaje en progreso'
        }
      };

      const langTranslations = translations[targetLang] || translations['en-US'];
      return langTranslations[text] || text;
    } catch (error) {
      console.error('Translation error:', error);
      return text;
    }
  };

  const setLanguage = (lang: string) => {
    setCurrentLanguage(lang);
    localStorage.setItem('preferredLanguage', lang);
  };

  // Load saved language preference
  useEffect(() => {
    const savedLang = localStorage.getItem('preferredLanguage');
    if (savedLang) {
      setCurrentLanguage(savedLang);
    }
  }, []);

  return (
    <VoiceContext.Provider
      value={{
        isListening,
        transcript,
        currentLanguage,
        availableLanguages,
        startListening,
        stopListening,
        speak,
        translate,
        setLanguage,
        isSupported
      }}
    >
      {children}
    </VoiceContext.Provider>
  );
};
