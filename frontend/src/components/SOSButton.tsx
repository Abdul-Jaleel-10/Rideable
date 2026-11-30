import React, { useState, useRef } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useI18n } from '../contexts/I18nContext';
import api from '../services/api';
import { AlertTriangle, Phone } from 'lucide-react';

const SOSButton: React.FC = () => {
  const { settings, triggerHaptic, speak } = useAccessibility();
  const { t } = useI18n();
  const [isActive, setIsActive] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const intervalRef = useRef<any>(null);

  const handleSOSPress = () => {
    if (isActive) return;
    setIsActive(true);
    triggerHaptic('heavy');
    if (settings.voiceCommands) speak(t('sos.voice_arming'));

    setCountdown(5);
    intervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          triggerEmergencySOS();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleCancel = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setIsActive(false);
    setCountdown(0);
    triggerHaptic('medium');
    if (settings.voiceCommands) speak(t('sos.voice_cancelled'));
  };

  const triggerEmergencySOS = async () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (settings.voiceCommands) speak(t('sos.voice_activated'));

    let loc: any = null;
    if (navigator.geolocation) {
      await new Promise<void>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            resolve();
          },
          () => resolve(),
          { timeout: 3000 }
        );
      });
    }

    try {
      const res = await api.post('/disability/sos', { location: loc, message: 'Emergency SOS activated by user' });
      alert(res.data?.message || t('sos.alert_activated'));
    } catch {
      alert(t('sos.alert_activated'));
    }

    setIsActive(false);
    setCountdown(0);
  };

  return (
    <>
      <button
        className={`sos-button ${isActive ? 'active' : ''}`}
        onClick={isActive ? handleCancel : handleSOSPress}
        style={{
          background: isActive ? 'var(--warning-color)' : 'var(--error-color)',
          animation: isActive ? 'pulse 1s infinite' : 'none',
          transform: isActive ? 'scale(1.1)' : 'scale(1)',
        }}
        title={isActive ? t('sos.btn_title_cancel') : t('sos.btn_title_hold')}
      >
        {isActive ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px' }}>{t('sos.cancel')}</div>
            <div style={{ fontSize: '16px', fontWeight: 'bold' }}>{t('sos.label')}</div>
            {countdown > 0 && <div style={{ fontSize: '10px' }}>{countdown}</div>}
          </div>
        ) : (
          <div style={{ textAlign: 'center' }}>
            <AlertTriangle size={24} />
            <div style={{ fontSize: '10px', fontWeight: 'bold' }}>{t('sos.label')}</div>
          </div>
        )}
      </button>

      {isActive && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '2rem',
          }}
        >
          <div
            style={{
              background: 'var(--bg-color)',
              padding: '2rem',
              borderRadius: 'var(--border-radius)',
              maxWidth: '400px',
              width: '100%',
              textAlign: 'center',
              border: '3px solid var(--error-color)',
            }}
          >
            <AlertTriangle size={48} style={{ color: 'var(--error-color)', margin: '0 auto 1rem' }} />
            <h2 style={{ color: 'var(--error-color)', marginBottom: '1rem' }}>{t('sos.modal_title')}</h2>
            <p style={{ marginBottom: '1rem' }}>{t('sos.modal_contacting_in').replace('{seconds}', String(countdown))}</p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button className="btn btn-error" onClick={triggerEmergencySOS} style={{ flex: 1 }}>
                <Phone size={16} /> {t('sos.call_now')}
              </button>
              <button className="btn btn-secondary" onClick={handleCancel} style={{ flex: 1 }}>
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.1); }
          100% { transform: scale(1); }
        }
      `}</style>
    </>
  );
};

export default SOSButton;
