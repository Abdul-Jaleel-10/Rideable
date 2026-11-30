import React, { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { Clock, MapPin, Navigation, RefreshCw, Share2, Star, Send } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';

interface RideHistoryItem {
  id: string;
  userId: string;
  vehicleType?: string;
  type: string;
  pickupLocation: any;
  dropoffLocation: any;
  distance: number;
  estimatedDuration: number;
  fare: { total: number };
  status?: string;
  rating?: { userRating?: number; userFeedback?: string };
  createdAt?: string;
}

const HistoryPage: React.FC = () => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [rides, setRides] = useState<RideHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [ratingInput, setRatingInput] = useState<Record<string, { rating: number; feedback: string }>>({});
  const [ratingStatus, setRatingStatus] = useState<Record<string, string>>({});

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api
      .get('/rides/history')
      .then((res) => {
        if (!mounted) return;
        setRides(res.data?.data || []);
      })
      .catch(() => setError('Failed to load ride history'))
      .finally(() => setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  const onRebook = async (ride: RideHistoryItem) => {
    try {
      const vType = ['standard_car', 'premium_car', 'shared_car', 'standard_auto', 'shared_auto', 'bike_taxi'].includes(
        ride.vehicleType || ''
      )
        ? ride.vehicleType
        : 'standard_car';
      const resp = await api.post('/rides/book', {
        pickupLocation: ride.pickupLocation,
        dropoffLocation: ride.dropoffLocation,
        vehicleType: vType,
        distance: ride.distance || 5,
        estimatedDuration: ride.estimatedDuration || 15,
        paymentMethod: 'wallet',
        forceNew: true,
      });
      const saved = resp.data?.data?.ride;
      const confirmRide = {
        rideId: saved?.id,
        pickup: ride.pickupLocation,
        destination: ride.dropoffLocation,
        estimatedDuration: saved?.estimatedDuration ?? ride.estimatedDuration,
        estimatedFare: saved?.fare?.total ?? ride.fare.total,
        rideType: vType,
        ride: saved,
      };
      navigate('/confirm', { state: { ride: confirmRide } });
    } catch {}
  };

  const detailsText = (ride: RideHistoryItem) =>
    [
      `${t('booking.details')}:`,
      `Vehicle: ${(ride.vehicleType || ride.type).replace(/_/g, ' ')}`,
      `${t('booking.pickup')}: ${ride.pickupLocation?.address || '-'}`,
      `${t('booking.destination')}: ${ride.dropoffLocation?.address || '-'}`,
      `${t('booking.duration')}: ${Math.round(ride.estimatedDuration)} ${t('booking.min')}`,
      `${t('booking.fare')}: ₹${ride.fare?.total ?? 0}`,
      `ID: ${ride.id}`,
    ].join('\n');

  const onShare = async (ride: RideHistoryItem) => {
    const text = detailsText(ride);
    try {
      if ((navigator as any).share) {
        await (navigator as any).share({ text, title: t('app.name') });
      } else {
        await navigator.clipboard.writeText(text);
      }
    } catch {}
  };

  const onSetRating = (rideId: string, rating: number) => {
    setRatingInput((prev) => ({
      ...prev,
      [rideId]: { rating, feedback: prev[rideId]?.feedback ?? '' },
    }));
  };

  const onSubmitRating = async (ride: RideHistoryItem) => {
    try {
      const input = ratingInput[ride.id];
      if (!input?.rating) return;
      await api.post(`/rides/${ride.id}/rate`, { rating: input.rating, feedback: input.feedback || '' });
      setRatingStatus((prev) => ({ ...prev, [ride.id]: `Rated ${input.rating}★!` }));
      setRatingInput((prev) => ({ ...prev, [ride.id]: { rating: 0, feedback: '' } }));
    } catch (err: any) {
      setRatingStatus((prev) => ({ ...prev, [ride.id]: err?.response?.data?.message || 'Rating unavailable' }));
    }
  };

  const items = useMemo(() => rides, [rides]);

  return (
    <div style={{ padding: '1rem', maxWidth: 900, margin: '0 auto' }}>
      <h1 style={{ marginTop: 0, marginBottom: '1rem' }}>{t('history.title')}</h1>
      {loading && <div className="card" style={{ padding: '1rem' }}>{t('common.loading')}</div>}
      {error && <div className="card" style={{ padding: '1rem', color: 'var(--error-color)' }}>{error}</div>}
      {!loading && !error && items.length === 0 && (
        <div className="card" style={{ padding: '1rem' }}>{t('history.empty')}</div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
        {items.map((r) => (
          <div key={r.id} className="card" style={{ padding: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Clock size={16} />
                <strong>{new Date(r.createdAt || Date.now()).toLocaleString()}</strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                  ({(r.vehicleType || r.type).replace(/_/g, ' ')} • {(r.status || '').replace(/_/g, ' ')})
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-secondary" onClick={() => onRebook(r)} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <RefreshCw size={14} /> <span>{t('history.rebook')}</span>
                </button>
                <button className="btn" onClick={() => onShare(r)} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Share2 size={14} /> <span>{t('history.share')}</span>
                </button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
              <div className="card" style={{ padding: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  <MapPin size={16} /> <strong>{t('booking.pickup')}</strong>
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>{r.pickupLocation?.address}</div>
              </div>
              <div className="card" style={{ padding: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  <Navigation size={16} /> <strong>{t('booking.destination')}</strong>
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>{r.dropoffLocation?.address}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', color: 'var(--text-secondary)' }}>
              <div>
                {t('booking.duration')}: <strong>{Math.round(r.estimatedDuration)} {t('booking.min')}</strong>
              </div>
              <div>
                {t('booking.fare')}: <strong>₹{r.fare?.total ?? 0}</strong>
              </div>
            </div>
            {r.status === 'completed' && (
              <div style={{ marginTop: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
                <div style={{ fontSize: '0.9rem', marginBottom: '0.25rem' }}>{t('history.rate_title')}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" className="btn btn-secondary" onClick={() => onSetRating(r.id, n)}>
                      <Star size={16} fill={(ratingInput[r.id]?.rating ?? r.rating?.userRating ?? 0) >= n ? 'currentColor' : 'transparent'} />
                    </button>
                  ))}
                  <input
                    className="input"
                    style={{ flex: 1, minWidth: 220 }}
                    placeholder="Feedback (optional)"
                    value={ratingInput[r.id]?.feedback ?? ''}
                    onChange={(e) =>
                      setRatingInput((prev) => ({
                        ...prev,
                        [r.id]: { rating: prev[r.id]?.rating ?? 0, feedback: e.target.value },
                      }))
                    }
                  />
                  <button className="btn" onClick={() => onSubmitRating(r)} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Send size={14} /> <span>{t('history.submit')}</span>
                  </button>
                </div>
                {ratingStatus[r.id] && <div style={{ marginTop: '0.35rem', fontSize: '0.85rem', color: 'var(--success-color)' }}>{ratingStatus[r.id]}</div>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default HistoryPage;
