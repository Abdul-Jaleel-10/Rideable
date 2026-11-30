import React, { useEffect } from 'react';
import { useVoice } from '../contexts/VoiceContext';
import { useI18n } from '../contexts/I18nContext';

interface VoiceControlProps {
  onVoiceCommand?: (command: string) => void;
}

/**
 * Listens for SpeechRecognition transcripts and shows a clean subtle banner
 * only while voice listening is active. All buttons live in the top-left Navbar.
 */
const VoiceControl: React.FC<VoiceControlProps> = ({ onVoiceCommand }) => {
  const { isListening, transcript, stopListening } = useVoice();
  const { t } = useI18n();

  useEffect(() => {
    if (transcript && onVoiceCommand) {
      onVoiceCommand(transcript);
    }
  }, [transcript, onVoiceCommand]);

  if (!isListening) return null;

  return (
    <div
      className="voice-feedback card"
      style={{
        position: 'fixed',
        top: '76px',
        left: '16px',
        zIndex: 300,
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        color: 'white',
        padding: '0.85rem 1rem',
        borderRadius: 'var(--border-radius)',
        maxWidth: '300px',
        boxShadow: 'var(--shadow-lg)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', gap: '0.75rem' }}>
        <strong style={{ fontSize: '0.88rem' }}>🎤 {t('vc.listening_title')}</strong>
        <button
          type="button"
          onClick={stopListening}
          style={{
            background: 'rgba(255,255,255,0.2)',
            border: 'none',
            color: 'white',
            borderRadius: '6px',
            padding: '0.15rem 0.45rem',
            cursor: 'pointer',
            fontSize: '0.75rem',
            fontWeight: 700,
          }}
        >
          Stop
        </button>
      </div>
      <div style={{ fontSize: '0.78rem', opacity: 0.92 }}>
        Try: "Book a ride", "Track my ride", "Ride history", "Payments", "Emergency"
      </div>
      {transcript && (
        <div
          style={{
            marginTop: '0.45rem',
            padding: '0.4rem 0.6rem',
            background: 'rgba(255, 255, 255, 0.2)',
            borderRadius: '6px',
            fontSize: '0.85rem',
          }}
        >
          "{transcript}"
        </div>
      )}
    </div>
  );
};

export default VoiceControl;
