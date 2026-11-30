import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  MapPin,
  Navigation,
  DollarSign,
  Clock,
  Home,
  ArrowLeft,
  Play,
  Copy,
  Share2,
  QrCode,
  Users,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useAuth } from '../contexts/AuthContext';
import GoogleMap from '../components/GoogleMap';
import api from '../services/api';
import { getSocket, joinRideRoom } from '../services/socket';

const BookingConfirmationPage: React.FC = () => {
  const { t } = useI18n();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as any;
  const initialRide = state?.ride || state?.rideData || null;

  const [rideRecord, setRideRecord] = useState<any>(initialRide?.ride || initialRide);
  const rideId = initialRide?.rideId || initialRide?.id || rideRecord?.id;

  const [isCancelled, setIsCancelled] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [rating, setRating] = useState<number>(5);
  const [feedback, setFeedback] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const googleMapsApiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY || '';

  const [verificationCode] = useState<string>(() => {
    const base = rideId || `${initialRide?.pickup?.address || ''}-${Date.now()}`;
    const hash = Array.from(String(base)).reduce((acc: number, ch: string) => (acc << 5) - acc + ch.charCodeAt(0), 0);
    return Math.abs(hash).toString().slice(0, 6).padStart(6, '0');
  });

  // Persist last ride for /track
  useEffect(() => {
    if (!initialRide) return;
    try {
      localStorage.setItem('last-ride', JSON.stringify(initialRide));
    } catch {}
  }, [initialRide]);

  // Real-time Socket.IO & backend sync
  useEffect(() => {
    if (!rideId) return;
    const socket = getSocket();
    joinRideRoom(rideId);

    const fetchRide = async () => {
      try {
        const res = await api.get(`/rides/${rideId}`);
        if (res.data?.data) setRideRecord(res.data.data);
      } catch {}
    };
    fetchRide();

    socket.on('driver-assigned', fetchRide);
    socket.on('driver-accepted', fetchRide);
    socket.on('ride-status-update', fetchRide);
    socket.on('passenger-joined', fetchRide);
    socket.on('ride-cancelled', fetchRide);

    const poll = setInterval(fetchRide, 8000);
    return () => {
      clearInterval(poll);
      socket.off('driver-assigned', fetchRide);
      socket.off('driver-accepted', fetchRide);
      socket.off('ride-status-update', fetchRide);
      socket.off('passenger-joined', fetchRide);
      socket.off('ride-cancelled', fetchRide);
    };
  }, [rideId]);

  const pickupAddr = rideRecord?.pickupLocation?.address || initialRide?.pickup?.address || '-';
  const destAddr = rideRecord?.dropoffLocation?.address || initialRide?.destination?.address || '-';
  const pickupCoords = rideRecord?.pickupLocation?.coordinates || initialRide?.pickup?.coordinates;
  const destCoords = rideRecord?.dropoffLocation?.coordinates || initialRide?.destination?.coordinates;
  const myPassenger = rideRecord?.passengers?.find((p: any) => p.userId === user?.id && p.status !== 'cancelled');
  const fareAmount = myPassenger?.fare ?? rideRecord?.fare?.total ?? initialRide?.estimatedFare ?? 0;
  const durationMin = Math.round(rideRecord?.estimatedDuration ?? initialRide?.estimatedDuration ?? 0);
  const driver = rideRecord?.driver || initialRide?.driver || null;
  const status = rideRecord?.status || 'searching';
  const vehicleType = rideRecord?.vehicleType || initialRide?.rideType || 'standard_car';
  const isShared = ['shared_car', 'shared_auto'].includes(vehicleType);

  const handleCancelRide = async () => {
    try {
      if (rideId) {
        await api.put(`/rides/${rideId}/passenger/cancel`);
      }
      setIsCancelled(true);
      try {
        localStorage.removeItem('last-ride');
      } catch {}
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Unable to cancel ride');
    }
  };

  const handleSubmitFeedback = async () => {
    if (!rideId) return;
    setFeedbackMsg(null);
    try {
      await api.post(`/rides/${rideId}/rate`, { rating, feedback });
      setFeedbackMsg('Thank you! Your rating has been saved.');
      setFeedback('');
    } catch (err: any) {
      setFeedbackMsg(err?.response?.data?.message || 'Rating can be submitted after ride completion.');
    }
  };

  const detailsText = () =>
    [
      `${t('booking.details')}:`,
      `Vehicle: ${vehicleType.replace(/_/g, ' ')}`,
      `${t('booking.pickup')}: ${pickupAddr}`,
      `${t('booking.destination')}: ${destAddr}`,
      `${t('booking.duration')}: ${durationMin} ${t('booking.min')}`,
      `${t('booking.fare')}: ₹${fareAmount}`,
      `${t('booking.verification_code')}: ${verificationCode}`,
    ].join('\n');

  const handleCopyDetails = async () => {
    try {
      await navigator.clipboard.writeText(detailsText());
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {}
  };

  const handleShare = async () => {
    const text = detailsText();
    try {
      if ((navigator as any).share) {
        await (navigator as any).share({ text, title: t('app.name') });
      } else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }
    } catch {}
  };

  const isWaitingForDriverAccept = ['searching', 'requested', 'driver_assigned'].includes(status);
  const isDriverConfirmed = ['driver_accepted', 'accepted', 'driver_arriving', 'driver_arrived', 'arrived', 'in_progress', 'started', 'completed'].includes(status);

  return (
    <div className="booking-confirmation" style={{ padding: '1.25rem', maxWidth: '1000px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
        <button
          className="btn btn-secondary"
          style={{ width: 52, height: 52, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={() => navigate('/user')}
          title={t('common.go_home')}
        >
          <ArrowLeft size={22} />
        </button>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'var(--bg-secondary)',
            color: isWaitingForDriverAccept ? 'var(--warning-color)' : status === 'cancelled' ? 'var(--error-color)' : 'var(--success-color)',
            border: `1px solid ${isWaitingForDriverAccept ? 'var(--warning-color)' : status === 'cancelled' ? 'var(--error-color)' : 'var(--success-color)'}`,
            padding: '0.5rem 0.9rem',
            borderRadius: 9999,
            fontWeight: 600,
          }}
        >
          {isWaitingForDriverAccept ? <Clock size={20} /> : <CheckCircle size={20} />}
          <span>
            {isWaitingForDriverAccept
              ? 'Waiting for Driver to Accept...'
              : status === 'cancelled'
                ? 'Ride Cancelled'
                : initialRide?.joinedShared
                  ? 'Joined Shared Ride — Confirmed'
                  : 'Driver Accepted — Ride Confirmed'}
          </span>
        </div>
      </div>

      {isWaitingForDriverAccept && (
        <div
          className="card"
          style={{
            marginBottom: '1rem',
            borderLeft: '4px solid var(--warning-color)',
            background: 'rgba(245, 158, 11, 0.1)',
            padding: '1rem 1.25rem',
          }}
        >
          <strong style={{ color: 'var(--warning-color)' }}>⏳ Waiting for driver to accept your ride request...</strong>
          <p style={{ margin: '0.35rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Your request has been sent to eligible online drivers. Your ride will only start after a driver clicks Accept.
          </p>
        </div>
      )}

      <div className="card" style={{ padding: '1.5rem' }}>
        {initialRide ? (
          <>
            <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>
              {t('booking.details')} · <span style={{ textTransform: 'capitalize' }}>{vehicleType.replace(/_/g, ' ')}</span>
            </h3>

            {isShared && rideRecord?.maxPassengers && (
              <div
                className="card"
                style={{
                  padding: '0.75rem 1rem',
                  marginBottom: '1rem',
                  background: 'var(--bg-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <Users size={18} style={{ color: 'var(--primary-color)' }} />
                <span>
                  Occupied Seats: <strong>{rideRecord.maxPassengers - rideRecord.seatsAvailable} / {rideRecord.maxPassengers}</strong>
                </span>
                <span>
                  Available Seats: <strong style={{ color: 'var(--success-color)' }}>{rideRecord.seatsAvailable}</strong>
                </span>
                <span>
                  Individual Fare: <strong>₹{fareAmount}</strong>
                </span>
              </div>
            )}

            <div className="grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
              <div className="card" style={{ padding: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <CheckCircle size={18} style={{ color: 'var(--success-color)' }} />
                    <strong>{t('booking.status')}</strong>
                  </div>
                  <span
                    style={{
                      background: 'var(--bg-secondary)',
                      color: 'var(--primary-color)',
                      border: '1px solid var(--primary-color)',
                      padding: '0.25rem 0.6rem',
                      borderRadius: 9999,
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    {status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="card" style={{ padding: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <MapPin size={18} style={{ color: 'var(--success-color)' }} />
                    <strong>{t('booking.pickup')}</strong>
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>{pickupAddr}</div>
                </div>
                <div className="card" style={{ padding: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <Navigation size={18} style={{ color: 'var(--primary-color)' }} />
                    <strong>{t('booking.destination')}</strong>
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>{destAddr}</div>
                </div>
              </div>

              <div className="card" style={{ padding: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  {isDriverConfirmed && driver ? (
                    <CheckCircle size={18} style={{ color: 'var(--success-color)' }} />
                  ) : (
                    <Clock size={18} style={{ color: 'var(--warning-color)' }} />
                  )}
                  <strong>
                    {isDriverConfirmed && driver
                      ? t('booking.driver.assigned')
                      : driver
                        ? `Request sent to ${driver.name} — Waiting for acceptance...`
                        : 'Waiting for Driver to Accept...'}
                  </strong>
                </div>

                {driver && isDriverConfirmed ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: '50%',
                        background: 'var(--primary-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        color: 'white',
                      }}
                    >
                      {driver.name?.[0] || 'D'}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ fontWeight: 700 }}>{driver.name}</div>
                        <span
                          style={{
                            background: 'var(--bg-secondary)',
                            color: 'var(--warning-color)',
                            border: '1px solid var(--warning-color)',
                            padding: '0.2rem 0.5rem',
                            borderRadius: 9999,
                            fontSize: '0.8rem',
                            fontWeight: 700,
                          }}
                        >
                          ⭐ {driver.rating || 4.8}
                        </span>
                      </div>
                      <div style={{ marginTop: '0.25rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                        {driver.vehicleDetails?.make} {driver.vehicleDetails?.model} • {driver.vehicleDetails?.plateNumber}
                      </div>
                      {rideRecord?.driverEtaMinutes && (
                        <div style={{ marginTop: '0.25rem', color: 'var(--primary-color)', fontWeight: 600 }}>
                          {t('booking.eta')}: {rideRecord.driverEtaMinutes} {t('booking.min')}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {driver
                      ? `Waiting for ${driver.name} (${driver.vehicleDetails?.make || ''} ${driver.vehicleDetails?.model || ''}) to accept your request. This page updates automatically.`
                      : 'Waiting for an eligible online driver to accept your ride request. This page updates automatically.'}
                  </div>
                )}

                <div className="grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '1rem' }}>
                  <div className="card" style={{ padding: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                      <Clock size={16} style={{ color: 'var(--info-color)' }} />
                      <strong>{t('booking.duration')}</strong>
                    </div>
                    <div>{durationMin} {t('booking.min')}</div>
                  </div>
                  <div className="card" style={{ padding: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                      <DollarSign size={16} style={{ color: 'var(--accent-color)' }} />
                      <strong>{t('booking.fare')}</strong>
                    </div>
                    <div>₹{fareAmount}</div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
              <button
                className="btn"
                onClick={() => navigate('/track', { state: { rideData: { ...initialRide, rideId, ride: rideRecord } } })}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Play size={18} />
                <span>{t('booking.start_tracking')}</span>
              </button>
              <button
                className="btn btn-secondary"
                onClick={handleCancelRide}
                disabled={['completed', 'cancelled', 'in_progress', 'started'].includes(status)}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <span>{t('booking.cancel_ride')}</span>
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => navigate('/user')}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Home size={18} />
                <span>{t('booking.go_home')}</span>
              </button>
              <button className="btn btn-secondary" onClick={handleCopyDetails} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Copy size={18} />
                <span>{t('booking.copy_details')}</span>
              </button>
              <button className="btn" onClick={handleShare} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Share2 size={18} />
                <span>{t('booking.share')}</span>
              </button>
              {copied && <span style={{ alignSelf: 'center', color: 'var(--text-secondary)' }}>{t('booking.copied')}</span>}
            </div>

            {/* Map Preview */}
            <div className="card" style={{ padding: '1rem', marginTop: '1rem' }}>
              <strong>{t('booking.map_preview')}</strong>
              {googleMapsApiKey && pickupCoords ? (
                <GoogleMap
                  apiKey={googleMapsApiKey}
                  center={pickupCoords}
                  zoom={13}
                  markers={[
                    { position: pickupCoords, title: 'Pickup', icon: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png' },
                    ...(destCoords
                      ? [{ position: destCoords, title: 'Destination', icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png' }]
                      : []),
                  ]}
                  directions={pickupCoords && destCoords ? { origin: pickupCoords, destination: destCoords } : undefined}
                  style={{ height: '220px', width: '100%', borderRadius: 12, marginTop: '0.5rem' }}
                />
              ) : null}
            </div>

            {/* Verification Code / QR */}
            <div className="card" style={{ padding: '1rem', marginTop: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <QrCode size={18} />
                <strong>{t('booking.verification_code')}</strong>
              </div>
              <div style={{ fontFamily: 'monospace', fontSize: '1.25rem', fontWeight: 800, letterSpacing: 2 }}>
                {verificationCode}
              </div>
              <div style={{ marginTop: '0.25rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {t('booking.scan_qr')}
              </div>
            </div>

            {/* Rating / Feedback (when ride completes) */}
            {status === 'completed' && (
              <div className="card" style={{ padding: '1rem', marginTop: '1rem' }}>
                <strong>Rate Your Ride</strong>
                <div style={{ display: 'flex', gap: '0.4rem', margin: '0.5rem 0' }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`btn ${rating >= n ? '' : 'btn-secondary'}`}
                      onClick={() => setRating(n)}
                      style={{ padding: '0.35rem 0.65rem' }}
                    >
                      {n} ⭐
                    </button>
                  ))}
                </div>
                <textarea
                  className="input"
                  placeholder="Share your experience (optional)"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  style={{ minHeight: 80 }}
                />
                {feedbackMsg && <div style={{ marginTop: '0.5rem', color: 'var(--success-color)' }}>{feedbackMsg}</div>}
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                  <button className="btn" onClick={handleSubmitFeedback}>
                    Submit Rating
                  </button>
                </div>
              </div>
            )}

            {isCancelled && (
              <div
                role="dialog"
                aria-modal="true"
                style={{
                  position: 'fixed',
                  inset: 0,
                  background: 'rgba(0,0,0,0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 9999,
                }}
              >
                <div className="card" style={{ padding: '1.25rem', maxWidth: 420, width: '90%' }}>
                  <h3 style={{ marginTop: 0 }}>{t('booking.cancelled.title')}</h3>
                  <p style={{ color: 'var(--text-secondary)' }}>{t('booking.cancelled.msg')}</p>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    <button className="btn" onClick={() => navigate('/user')}>
                      {t('common.ok')}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center">
            <p>{t('booking.missing')}</p>
            <button className="btn" onClick={() => navigate('/user')}>
              {t('common.go_home')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingConfirmationPage;
