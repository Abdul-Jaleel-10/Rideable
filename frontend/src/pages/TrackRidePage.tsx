import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import TrackLocationPage from './TrackLocationPage';
import { useI18n } from '../contexts/I18nContext';

const TrackRidePage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [cancelled, setCancelled] = useState(false);
  let rideData = (location.state as any)?.rideData || (location.state as any)?.ride || null;
  if (!rideData) {
    try {
      const saved = localStorage.getItem('last-ride');
      if (saved) {
        rideData = JSON.parse(saved);
      }
    } catch {}
  }

  if (!rideData) {
    return (
      <div className="card text-center" style={{ padding: '2rem', maxWidth: 640, margin: '2rem auto' }}>
        <h2 style={{ marginTop: 0 }}>{t('track_page.no_ride_title')}</h2>
        <p>{t('track_page.no_ride_msg')}</p>
        <button className="btn" onClick={() => navigate('/user')}>{t('common.go_home')}</button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {/* Booking summary banner */}
      <div className="card" style={{ padding: '0.75rem 1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <strong style={{ marginBottom: 4 }}>{t('booking.in_progress')}</strong>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {rideData?.pickup?.address || 'Pickup'} → {rideData?.destination?.address || 'Destination'}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ fontSize: '0.9rem' }}>ETA ~ {Math.round(rideData?.estimatedDuration || 0)} {t('booking.min')} • ₹{rideData?.estimatedFare ?? '-' }
            </div>
            <button
              className="btn btn-secondary"
              onClick={() => { try { localStorage.removeItem('last-ride'); } catch {}; setCancelled(true); navigate('/user'); }}
              title={t('booking.cancel_ride')}
              style={{ padding: '0.4rem 0.75rem' }}
            >
              {t('booking.cancel_ride')}
            </button>
          </div>
        </div>
      </div>

      <TrackLocationPage 
        rideData={rideData}
        onBack={() => navigate(-1)}
      />
    </div>
  );
};

export default TrackRidePage;
