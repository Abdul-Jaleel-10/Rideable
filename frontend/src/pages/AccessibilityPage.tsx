import React, { useState } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAuth } from '../contexts/AuthContext';
import AccessibilitySettings from '../components/AccessibilitySettings';
import EmergencyContacts from '../components/EmergencyContacts';
import WomenOnlyRides from '../components/WomenOnlyRides';
import SOSButton from '../components/SOSButton';
import { useI18n } from '../contexts/I18nContext';
import { 
  Accessibility, 
  Settings, 
  Heart, 
  Users, 
  Volume2,
  Eye,
  MousePointer,
  SunMoon
} from 'lucide-react';

const AccessibilityPage: React.FC = () => {
  const { user } = useAuth();
  const { settings, updateSettings, triggerHaptic, speak } = useAccessibility();
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState('settings');

  const handleTabChange = (tab: string) => {
    triggerHaptic('light');
    setActiveTab(tab);
    if (settings.voiceCommands) {
      speak(`Switched to ${tab} tab`);
    }
  };

  const tabs = [
    { id: 'settings', label: t('accessibility.tab.settings'), icon: Settings },
    { id: 'emergency', label: t('accessibility.tab.emergency'), icon: Heart },
    { id: 'women-only', label: t('accessibility.tab.women_only'), icon: Users }
  ];

  const accessibilityFeatures = [
    {
      id: 'largeText',
      name: 'Large Text',
      description: 'Increase text size for better readability',
      icon: Eye,
      category: 'Visual'
    },
    {
      id: 'highContrast',
      name: 'High Contrast',
      description: 'High contrast colors for better visibility',
      icon: SunMoon, // ✅ fixed
      category: 'Visual'
    },
    {
      id: 'hapticFeedback',
      name: 'Haptic Feedback',
      description: 'Vibration feedback for interactions',
      icon: MousePointer,
      category: 'Physical'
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
      name: 'Wheelchair Accessible',
      description: 'Filter for wheelchair accessible rides',
      icon: Accessibility, // ✅ fixed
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

  return (
    <div className="accessibility-page">
      <div className="page-header mb-4">
        <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Accessibility size={32} />
          {t('accessibility.header')}
        </h1>
        <p>{t('accessibility.subtitle_full')}</p>
      </div>

      {/* Quick Action Buttons */}
      <div className="card mb-4" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button
          className="btn btn-secondary"
          onClick={() => updateSettings({ largeText: !settings.largeText })}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Eye size={16} />
          <span>{settings.largeText ? 'Disable Large Text' : 'Enable Large Text'}</span>
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => updateSettings({ highContrast: !(settings.highContrast ?? false) })}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <SunMoon size={16} />
          <span>{settings.highContrast ? 'Disable High Contrast' : 'Enable High Contrast'}</span>
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => updateSettings({ womenOnlyRides: !settings.womenOnlyRides })}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Users size={16} />
          <span>{settings.womenOnlyRides ? 'Disable Women-only Rides' : 'Enable Women-only Rides'}</span>
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => updateSettings({ wheelchairAccessible: !settings.wheelchairAccessible })}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Accessibility size={16} />
          <span>{settings.wheelchairAccessible ? 'Disable Wheelchair Accessibility' : 'Enable Wheelchair Accessibility'}</span>
        </button>
      </div>

      {/* Quick Access Features */}
      <div className="quick-features grid grid-3 mb-4">
        {accessibilityFeatures.map((feature) => {
          const Icon = feature.icon;
          const isEnabled = settings[feature.id as keyof typeof settings];
          
          return (
            <div
              key={feature.id}
              className="feature-card card"
              style={{
                textAlign: 'center',
                border: isEnabled ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                background: isEnabled ? 'var(--bg-secondary)' : 'var(--bg-color)',
                cursor: 'pointer',
                transition: 'var(--transition)'
              }}
              onClick={() => {
                triggerHaptic('medium');
                updateSettings({ [feature.id]: !isEnabled });
                if (settings.voiceCommands) {
                  speak(`${feature.name} ${!isEnabled ? 'enabled' : 'disabled'}`);
                }
              }}
            >
              <div style={{
                background: isEnabled ? 'var(--primary-color)' : 'var(--text-secondary)',
                color: 'white',
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
                transition: 'var(--transition)'
              }}>
                <Icon size={24} />
              </div>
              
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem' }}>{feature.name}</h3>
              <p style={{ margin: '0 0 1rem 0', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                {feature.description}
              </p>
              
              <div style={{
                padding: '0.25rem 0.5rem',
                background: isEnabled ? 'var(--success-color)' : 'var(--text-secondary)',
                color: 'white',
                borderRadius: 'var(--border-radius)',
                fontSize: '0.8rem',
                display: 'inline-block'
              }}>
                {isEnabled ? 'Enabled' : 'Disabled'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tab Navigation */}
      <div className="tab-navigation mb-4" style={{ 
        display: 'flex', 
        gap: '1rem', 
        borderBottom: '1px solid var(--border-color)',
        marginBottom: '2rem'
      }}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '1rem 1.5rem',
                border: 'none',
                background: activeTab === tab.id ? 'var(--primary-color)' : 'transparent',
                color: activeTab === tab.id ? 'white' : 'var(--text-color)',
                borderRadius: 'var(--border-radius) var(--border-radius) 0 0',
                cursor: 'pointer',
                transition: 'var(--transition)',
                borderBottom: activeTab === tab.id ? '3px solid var(--primary-color)' : '3px solid transparent'
              }}
            >
              <Icon size={18} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'settings' && (
          <div className="settings-section">
            <AccessibilitySettings />
          </div>
        )}

        {/* Language selection remains available in AccessibilitySettings component */}

        {activeTab === 'emergency' && (
          <div className="emergency-section">
            <EmergencyContacts />
          </div>
        )}

        {activeTab === 'women-only' && (
          <div className="women-only-section">
            <WomenOnlyRides />
          </div>
        )}
      </div>

      {/* SOS Button - Always visible */}
      <SOSButton />
    </div>
  );
};

export default AccessibilityPage;
