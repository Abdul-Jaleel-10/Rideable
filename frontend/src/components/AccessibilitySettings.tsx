import React from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import api from '../services/api';
import { Eye, MousePointer, Volume2, Users } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';


const AccessibilitySettings: React.FC = () => {
  const { settings, updateSettings, triggerHaptic, speak } = useAccessibility();
  const { t } = useI18n();

  const syncToBackend = (patch: Record<string, any>) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    api.put('/disability/preferences', patch).catch(() => {});
  };

  const accessibilityOptions = [
    {
      id: 'largeText',
      name: 'Large Text',
      description: 'Increase text size for better readability',
      icon: Eye,
      category: 'Visual'
    },
    {
      id: 'strongFocusRing',
      name: 'Strong Focus Ring',
      description: 'Add a visible focus ring to all interactive elements',
      icon: MousePointer,
      category: 'Visual'
    },
    {
      id: 'autoRedirectAfterBooking',
      name: 'Auto-redirect After Booking',
      description: 'Automatically open tracking after a booking is confirmed',
      icon: Eye,
      category: 'Visual'
    },
    {
      id: 'voiceCommands',
      name: 'Voice Commands',
      description: 'Audio guidance and announcements',
      icon: Volume2,
      category: 'Visual'
    },
    {
      id: 'wheelchairAccessible',
      name: 'Wheelchair Accessible Rides',
      description: 'Filter for vehicles with wheelchair accessibility',
      category: 'Physical'
    },
    {
      id: 'womenOnlyRides',
      name: 'Women Only Rides',
      description: 'Request rides with female drivers only',
      icon: Users,
      category: 'Safety'
    }
  ];

  const handleToggle = (optionId: string) => {
    triggerHaptic('medium');
    const currentValue = settings[optionId as keyof typeof settings];
    const nextVal = !currentValue;
    updateSettings({ [optionId]: nextVal });
    if (optionId === 'womenOnlyRides') {
      syncToBackend({ womenOnlyRides: nextVal });
    } else {
      syncToBackend({ accessibility: { [optionId]: nextVal } });
    }

    if (settings.voiceCommands) {
      const option = accessibilityOptions.find(opt => opt.id === optionId);
      speak(`${option?.name} ${!currentValue ? 'enabled' : 'disabled'}`);
    }
  };

  const handleLanguageChange = (language: string) => {
    triggerHaptic('light');
    updateSettings({ language });
    syncToBackend({ language });
    if (settings.voiceCommands) {
      speak(`Language changed to ${language}`);
    }
  };

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'हिन्दी (Hindi)' },
    { code: 'ta', name: 'தமிழ் (Tamil)' },
    { code: 'te', name: 'తెలుగు (Telugu)' },
    { code: 'bn', name: 'বাংলা (Bengali)' },
    { code: 'gu', name: 'ગુજરાતી (Gujarati)' },
    { code: 'kn', name: 'ಕನ್ನಡ (Kannada)' },
    { code: 'ml', name: 'മലയാളം (Malayalam)' },
    { code: 'mr', name: 'मराठी (Marathi)' },
    { code: 'pa', name: 'ਪੰਜਾਬੀ (Punjabi)' },
    { code: 'ur', name: 'اردو (Urdu)' }
  ];

  const categories = {
    Visual: accessibilityOptions.filter(opt => opt.category === 'Visual'),
    Physical: accessibilityOptions.filter(opt => opt.category === 'Physical'),
    Safety: accessibilityOptions.filter(opt => opt.category === 'Safety')
  };

  return (
    <div className="accessibility-settings">
      <div className="settings-header mb-4">
        <h2>{t('accessibility.title')}</h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          {t('accessibility.subtitle')}
        </p>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions card mb-4" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button
          className="btn btn-secondary"
          onClick={() => updateSettings({ strongFocusRing: !(settings.strongFocusRing ?? false) })}
          title={t('accessibility.toggle_strong_focus')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <MousePointer size={16} />
          <span>{t('accessibility.toggle_strong_focus')}</span>
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => updateSettings({ largeText: !settings.largeText })}
          title={t('accessibility.toggle_large_text')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Eye size={16} />
          <span>{t('accessibility.toggle_large_text')}</span>
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => updateSettings({ voiceCommands: !settings.voiceCommands })}
          title={t('accessibility.toggle_voice_commands')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Volume2 size={16} />
          <span>{t('accessibility.toggle_voice_commands')}</span>
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => updateSettings({ hapticFeedback: !settings.hapticFeedback })}
          title="Haptic Feedback"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <span>{settings.hapticFeedback ? 'Disable' : 'Enable'} Haptic</span>
        </button>
      </div>

      {/* Language Selection */}
      <div className="language-section card mb-4">
        <h3 style={{ marginBottom: '1rem' }}>{t('accessibility.language_preference')}</h3>
        <div className="language-options" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => handleLanguageChange(lang.code)}
              className={`language-option ${settings.language === lang.code ? 'selected' : ''}`}
              style={{
                padding: '0.5rem 1rem',
                border: settings.language === lang.code ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                borderRadius: 'var(--border-radius)',
                background: settings.language === lang.code ? 'var(--bg-secondary)' : 'var(--bg-color)',
                color: 'var(--text-color)',
                cursor: 'pointer',
                transition: 'var(--transition)',
                fontSize: '0.9rem'
              }}
            >
              {lang.name}
            </button>
          ))}
        </div>
      </div>

      {/* Accessibility Features by Category */}
      {Object.entries(categories).map(([category, options]) => (
        <div key={category} className="category-section card mb-4">
          <h3 style={{ marginBottom: '1rem', color: 'var(--primary-color)' }}>
            {category === 'Visual' ? t('accessibility.category.visual') : category === 'Physical' ? t('accessibility.category.physical') : t('accessibility.category.safety')}
          </h3>
          <div className="options-grid" style={{ display: 'grid', gap: '1rem' }}>
            {options.map((option) => {
              const Icon = option.icon;
              const isEnabled = settings[option.id as keyof typeof settings];
              
              return (
                <div
                  key={option.id}
                  className="option-item"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    padding: '1rem',
                    border: isEnabled ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                    borderRadius: 'var(--border-radius)',
                    background: isEnabled ? 'var(--bg-secondary)' : 'var(--bg-color)',
                    cursor: 'pointer',
                    transition: 'var(--transition)'
                  }}
                  onClick={() => handleToggle(option.id)}
                >
                  <div style={{
                    background: isEnabled ? 'var(--primary-color)' : 'var(--text-secondary)',
                    color: 'white',
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'var(--transition)'
                  }}>
                    {Icon && <Icon size={18} />}
                  </div>
                  
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 0.25rem 0' }}>{option.name}</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      {option.description}
                    </p>
                  </div>
                  
                  <div style={{
                    width: '50px',
                    height: '25px',
                    background: isEnabled ? 'var(--primary-color)' : 'var(--border-color)',
                    borderRadius: '25px',
                    position: 'relative',
                    transition: 'var(--transition)'
                  }}>
                    <div style={{
                      width: '21px',
                      height: '21px',
                      background: 'white',
                      borderRadius: '50%',
                      position: 'absolute',
                      top: '2px',
                      left: isEnabled ? '27px' : '2px',
                      transition: 'var(--transition)',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                    }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Voice Commands Demo */}
      {settings.voiceCommands && (
        <div className="voice-demo card">
          <h3 style={{ marginBottom: '1rem' }}>{t('accessibility.voice_demo.title')}</h3>
          <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
            {t('accessibility.voice_demo.subtitle')}
          </p>
          <div className="voice-commands" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1rem'
          }}>
            {[
              'Book a ride',
              'Track my ride',
              'View ride history',
              'Add money to wallet',
              'Enable large text',
              'Call emergency'
            ].map((command) => (
              <div
                key={command}
                style={{
                  padding: '0.75rem',
                  background: 'var(--bg-secondary)',
                  borderRadius: 'var(--border-radius)',
                  textAlign: 'center',
                  fontSize: '0.9rem',
                  color: 'var(--text-color)'
                }}
              >
                "{command}"
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Accessibility Tips */}
      <div className="accessibility-tips card">
        <h3 style={{ marginBottom: '1rem' }}>{t('accessibility.tips.title')}</h3>
        <div className="tips-list" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
            <li>{t('accessibility.tips.voice')}</li>
            <li>{t('accessibility.tips.large_text')}</li>
            <li>{t('accessibility.tips.women_only')}</li>
            <li>{t('accessibility.tips.wheelchair')}</li>
            <li>{t('accessibility.tips.sos')}</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AccessibilitySettings;
