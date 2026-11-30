import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface AccessibilitySettings {
  largeText: boolean;
  hapticFeedback: boolean;
  voiceCommands: boolean;
  wheelchairAccessible: boolean;
  womenOnlyRides: boolean;
  language: string;
  strongFocusRing?: boolean;
  autoRedirectAfterBooking?: boolean;
  highContrast?: boolean;
}

interface AccessibilityContextType {
  settings: AccessibilitySettings;
  updateSettings: (settings: Partial<AccessibilitySettings>) => void;
  triggerHaptic: (intensity: 'light' | 'medium' | 'heavy') => void;
  speak: (text: string) => void;
  isVoiceEnabled: boolean;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

const defaultSettings: AccessibilitySettings = {
  largeText: false,
  hapticFeedback: false,
  voiceCommands: false,
  wheelchairAccessible: false,
  womenOnlyRides: false,
  language: 'en',
  strongFocusRing: false,
  autoRedirectAfterBooking: true,
  highContrast: false
};

export const AccessibilityProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AccessibilitySettings>(() => {
    const saved = localStorage.getItem('accessibility-settings');
    return saved ? { ...defaultSettings, ...JSON.parse(saved) } : { ...defaultSettings, autoRedirectAfterBooking: true };
  });

  const [isVoiceEnabled, setIsVoiceEnabled] = useState(false);

  useEffect(() => {
    localStorage.setItem('accessibility-settings', JSON.stringify(settings));
    
    // Apply accessibility settings to document (theme is managed by ThemeContext)
    document.documentElement.setAttribute('data-large-text', settings.largeText.toString());
    document.documentElement.setAttribute('data-strong-focus', (settings.strongFocusRing ?? false).toString());
    document.documentElement.setAttribute('data-high-contrast', (settings.highContrast ?? false).toString());

    // High contrast overrides theme by switching data-theme
    if (settings.highContrast) {
      document.documentElement.setAttribute('data-theme', 'high-contrast');
    } else {
      // Restore user's saved theme (managed by ThemeContext). Fallback to 'light'.
      const savedTheme = (localStorage.getItem('theme') as 'light' | 'dark') || 'light';
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
    
    // Initialize speech synthesis
    if ('speechSynthesis' in window) {
      setIsVoiceEnabled(true);
    }
  }, [settings]);

  // Normalize language once on mount
  useEffect(() => {
    const supported = [
      'en','as','bn','brx','doi','gu','hi','kn','ks','gom','mai','ml','mni','mr','ne','or','pa','sa','sat','sd','ta','te','ur',
      // Keep previously supported list for backward compatibility
      'ta','te','bn','gu','kn','ml','mr','pa','ur'
    ];
    if (!supported.includes(settings.language)) {
      setSettings(prev => ({ ...prev, language: 'en' }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSettings = (newSettings: Partial<AccessibilitySettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const triggerHaptic = (intensity: 'light' | 'medium' | 'heavy') => {
    if (!settings.hapticFeedback) return;

    // Simulate haptic feedback with CSS animations
    const body = document.body;
    body.classList.add(`haptic-${intensity}`);
    
    setTimeout(() => {
      body.classList.remove(`haptic-${intensity}`);
    }, intensity === 'light' ? 100 : intensity === 'medium' ? 200 : 300);

    // Real haptic feedback if supported
    if ('vibrate' in navigator) {
      const patterns = {
        light: [10],
        medium: [20, 10, 20],
        heavy: [50, 25, 50, 25, 50]
      };
      navigator.vibrate(patterns[intensity]);
    }
  };

  const speak = (text: string) => {
    if (!settings.voiceCommands || !isVoiceEnabled) return;

    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 0.8;
      speechSynthesis.speak(utterance);
    }
  };

  const value: AccessibilityContextType = {
    settings,
    updateSettings,
    triggerHaptic,
    speak,
    isVoiceEnabled
  };

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
};

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext);
  if (context === undefined) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
};
