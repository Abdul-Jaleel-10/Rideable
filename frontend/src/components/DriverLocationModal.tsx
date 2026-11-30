import React, { useEffect, useState } from 'react';
import { MapPin, X, Crosshair } from 'lucide-react';

interface DriverLocationModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (coords: { lat: number; lng: number }) => void;
  defaultLat?: number;
  defaultLng?: number;
}

const DriverLocationModal: React.FC<DriverLocationModalProps> = ({ open, onClose, onSave, defaultLat, defaultLng }) => {
  const [lat, setLat] = useState<number | ''>(defaultLat ?? '');
  const [lng, setLng] = useState<number | ''>(defaultLng ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLat(defaultLat ?? '');
    setLng(defaultLng ?? '');
  }, [defaultLat, defaultLng, open]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return;
    }
    setLoading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLoading(false);
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
      },
      (err) => {
        setLoading(false);
        setError('Unable to fetch current location. Please enter manually.');
        console.error('Geolocation error', err);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSave = () => {
    setError('');
    if (lat === '' || lng === '') {
      setError('Please enter valid latitude and longitude values.');
      return;
    }
    if (lat! < -90 || lat! > 90 || lng! < -180 || lng! > 180) {
      setError('Coordinates out of bounds.');
      return;
    }
    onSave({ lat: Number(lat), lng: Number(lng) });
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="driver-location-title"
      className="modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}
    >
      <div className="card" style={{ width: 'min(560px, 92vw)', position: 'relative' }}>
        <button
          onClick={onClose}
          aria-label="Close"
          className="interactive-icon"
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: '10px',
            width: 36,
            height: 36,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <X size={16} />
        </button>

        <h3 id="driver-location-title" style={{ marginTop: 0, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <MapPin size={20} />
          Update Driver Location
        </h3>
        <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>Provide your current coordinates for better ride matching.</p>

        {error && (
          <div
            style={{
              background: 'var(--error-color)',
              color: 'white',
              borderRadius: 'var(--border-radius)',
              padding: '0.75rem 1rem',
              marginBottom: '1rem'
            }}
          >
            {error}
          </div>
        )}

        <div className="grid grid-2" style={{ gap: '1rem' }}>
          <div>
            <label className="input-label">Latitude</label>
            <input
              type="number"
              className="input"
              placeholder="e.g., 12.9716"
              value={lat}
              onChange={(e) => setLat(e.target.value === '' ? '' : Number(e.target.value))}
              step="any"
            />
          </div>
          <div>
            <label className="input-label">Longitude</label>
            <input
              type="number"
              className="input"
              placeholder="e.g., 77.5946"
              value={lng}
              onChange={(e) => setLng(e.target.value === '' ? '' : Number(e.target.value))}
              step="any"
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
          <button
            className="btn btn-secondary"
            onClick={handleUseCurrentLocation}
            disabled={loading}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            {loading ? <div className="loading" /> : <Crosshair size={16} />}
            Use Current Location
          </button>
          <button className="btn" onClick={handleSave} style={{ marginLeft: 'auto' }}>
            Save Location
          </button>
        </div>
      </div>
    </div>
  );
};

export default DriverLocationModal;
