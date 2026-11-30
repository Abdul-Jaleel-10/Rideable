import React, { useState } from 'react';
import { useVoice } from '../contexts/VoiceContext';
import { Mic, Volume2, Globe } from 'lucide-react';

const VoiceDemo: React.FC = () => {
  const {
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
  } = useVoice();

  const [testText, setTestText] = useState('Hello! Welcome to the ride booking app.');

  const handleTestSpeak = () => {
    speak(testText);
  };

  const handleTestTranslate = async () => {
    const translated = await translate(testText, currentLanguage);
    speak(translated);
  };

  if (!isSupported) {
    return (
      <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
        <h3>Voice Features Not Supported</h3>
        <p>Your browser doesn't support voice recognition. Please use Chrome, Edge, or Safari for the best experience.</p>
      </div>
    );
  }

  return (
    <div className="voice-demo card" style={{ padding: '2rem', margin: '1rem 0' }}>
      <h3 style={{ marginBottom: '1.5rem' }}>🎤 Voice & Translation Demo</h3>
      
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button
          onClick={isListening ? stopListening : startListening}
          className={`btn ${isListening ? 'btn-warning' : 'btn-primary'}`}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Mic size={16} />
          {isListening ? 'Stop Listening' : 'Start Voice Recognition'}
        </button>

        <button
          onClick={handleTestSpeak}
          className="btn btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Volume2 size={16} />
          Test Speech
        </button>

        <button
          onClick={handleTestTranslate}
          className="btn btn-success"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Globe size={16} />
          Translate & Speak
        </button>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
          Current Language:
        </label>
        <select
          value={currentLanguage}
          onChange={(e) => setLanguage(e.target.value)}
          className="form-control"
          style={{ maxWidth: '200px' }}
        >
          {availableLanguages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.flag} {lang.name}
            </option>
          ))}
        </select>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
          Test Text:
        </label>
        <input
          type="text"
          value={testText}
          onChange={(e) => setTestText(e.target.value)}
          className="form-control"
          placeholder="Enter text to test speech..."
        />
      </div>

      {transcript && (
        <div style={{
          background: 'var(--bg-secondary)',
          padding: '1rem',
          borderRadius: 'var(--border-radius)',
          marginBottom: '1rem'
        }}>
          <strong>Voice Recognition Result:</strong>
          <p style={{ margin: '0.5rem 0 0 0', fontStyle: 'italic' }}>"{transcript}"</p>
        </div>
      )}

      <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
        <p><strong>Voice Commands to try:</strong></p>
        <ul style={{ margin: '0.5rem 0', paddingLeft: '1.5rem' }}>
          <li>"Book a ride" - Navigate to booking</li>
          <li>"Track my ride" - Navigate to tracking</li>
          <li>"Show history" - View ride history</li>
          <li>"Emergency help" - Trigger emergency</li>
        </ul>
      </div>
    </div>
  );
};

export default VoiceDemo;
