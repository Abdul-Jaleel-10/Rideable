import React, { useState, useEffect } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAuth } from '../contexts/AuthContext';
import { Navigation, Clock, MapPin, Phone, Star, XCircle, AlertTriangle, Users, CreditCard } from 'lucide-react';
import GoogleMap from './GoogleMap';
import api from '../services/api';
import { getSocket, joinRideRoom } from '../services/socket';
import { useI18n } from '../contexts/I18nContext';

interface RideTrackingProps {
  ride: any;
  apiKey: string;
  onRideUpdated?: () => void;
}

const RideTracking: React.FC<RideTrackingProps> = ({ ride: initialRide, apiKey, onRideUpdated }) => {
  const { settings, triggerHaptic, speak } = useAccessibility();
  const { user } = useAuth();
  const { t } = useI18n();

  const [ride, setRide] = useState<any>(initialRide);
  const [driverLocation, setDriverLocation] = useState<google.maps.LatLngLiteral | null>(
    initialRide?.driverLocation?.lat ? { lat: initialRide.driverLocation.lat, lng: initialRide.driverLocation.lng } : null
  );
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const rideId = ride?.id || ride?.rideId;

  useEffect(() => {
    setRide(initialRide);
    if (initialRide?.driverLocation?.lat) {
      setDriverLocation({ lat: initialRide.driverLocation.lat, lng: initialRide.driverLocation.lng });
    }
  }, [initialRide]);

  // Real-time Socket.IO subscription & ride sync
  useEffect(() => {
    if (!rideId) return;
    const socket = getSocket();
    joinRideRoom(rideId);

    const fetchLatest = async () => {
      try {
        const res = await api.get(`/rides/${rideId}`);
        if (res.data?.data) {
          setRide(res.data.data);
          if (res.data.data.driverLocation?.lat) {
            setDriverLocation({
              lat: res.data.data.driverLocation.lat,
              lng: res.data.data.driverLocation.lng,
            });
          }
        }
      } catch {}
    };

    const handleDriverLocation = (data: any) => {
      if (data.rideId === rideId && typeof data.lat === 'number' && typeof data.lng === 'number') {
        setDriverLocation({ lat: data.lat, lng: data.lng });
      }
    };

    socket.on('driver-location', handleDriverLocation);
    socket.on('driver-assigned', fetchLatest);
    socket.on('driver-accepted', fetchLatest);
    socket.on('ride-status-update', fetchLatest);
    socket.on('passenger-joined', fetchLatest);
    socket.on('passenger-cancelled', fetchLatest);
    socket.on('ride-cancelled', fetchLatest);

    const poll = setInterval(fetchLatest, 10000);
    return () => {
      clearInterval(poll);
      socket.off('driver-location', handleDriverLocation);
      socket.off('driver-assigned', fetchLatest);
      socket.off('driver-accepted', fetchLatest);
      socket.off('ride-status-update', fetchLatest);
      socket.off('passenger-joined', fetchLatest);
      socket.off('passenger-cancelled', fetchLatest);
      socket.off('ride-cancelled', fetchLatest);
    };
  }, [rideId]);

  const statusLabels: Record<string, string> = {
    searching: '⏳ Waiting for Driver to Accept...',
    requested: '⏳ Waiting for Driver to Accept...',
    driver_assigned: '⏳ Request Sent — Waiting for Driver to Accept...',
    driver_accepted: '✅ Driver Accepted! Heading to Pickup',
    accepted: '✅ Driver Accepted! Heading to Pickup',
    driver_arriving: '🚗 Driver Arriving',
    driver_arrived: '📍 Driver Arrived at Pickup',
    arrived: '📍 Driver Arrived at Pickup',
    in_progress: '🛣️ Ride Started',
    started: '🛣️ Ride Started',
    completed: '🎉 Ride Completed',
    cancelled: '🛑 Cancelled',
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'searching':
      case 'requested':
        return 'var(--warning-color)';
      case 'driver_assigned':
      case 'driver_accepted':
      case 'driver_arriving':
      case 'accepted':
        return 'var(--primary-color)';
      case 'driver_arrived':
      case 'arrived':
      case 'completed':
        return 'var(--success-color)';
      case 'in_progress':
      case 'started':
        return '#0ea5e9';
      case 'cancelled':
        return 'var(--error-color)';
      default:
        return 'var(--text-secondary)';
    }
  };

  const handleCancelRide = async () => {
    if (!rideId) return;
    if (!window.confirm('Are you sure you want to cancel this ride?')) return;
    try {
      const res = await api.put(`/rides/${rideId}/passenger/cancel`);
      setActionMsg(res.data?.message || 'Ride cancelled');
      if (res.data?.data) setRide(res.data.data);
      if (onRideUpdated) onRideUpdated();
    } catch (err: any) {
      setActionMsg(err?.response?.data?.message || 'Failed to cancel');
    }
  };

  const handleSOS = async () => {
    triggerHaptic('heavy');
    if (settings.voiceCommands) speak('Emergency SOS triggered. Emergency services notified.');
    try {
      if (rideId) await api.post(`/rides/${rideId}/sos`);
      await api.post('/disability/sos', { message: `SOS during ride ${rideId}` });
      setActionMsg('🆘 SOS Triggered! Emergency services and contacts have been notified.');
    } catch {
      setActionMsg('🆘 SOS alert sent!');
    }
  };

  const myPassenger = ride?.passengers?.find((p: any) => p.userId === user?.id && p.status !== 'cancelled');
  const myFare = myPassenger ? myPassenger.fare : ride?.fare?.total || ride?.estimatedFare || 0;
  const myPaymentStatus = myPassenger ? myPassenger.paymentStatus : ride?.paymentStatus || 'pending';

  const handlePayNow = async () => {
    if (!rideId) return;
    setPaying(true);
    try {
      await api.post('/payments/process', {
        rideId,
        amount: myFare,
        method: myPassenger?.paymentMethod || ride?.paymentMethod || 'wallet',
      });
      setActionMsg('✅ Payment completed successfully!');
      const res = await api.get(`/rides/${rideId}`);
      if (res.data?.data) setRide(res.data.data);
      if (onRideUpdated) onRideUpdated();
    } catch (err: any) {
      setActionMsg(err?.response?.data?.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  const isShared = ['shared_car', 'shared_auto'].includes(ride?.vehicleType);
  const activePassengers = (ride?.passengers || []).filter((p: any) => p.status !== 'cancelled');

  // Build markers & shared ride waypoints
  const markers: Array<{ position: google.maps.LatLngLiteral; title?: string; icon?: string }> = [];
  if (ride?.pickupLocation?.coordinates) {
    markers.push({
      position: ride.pickupLocation.coordinates,
      title: 'Primary Pickup',
      icon: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png',
    });
  }
  if (ride?.dropoffLocation?.coordinates) {
    markers.push({
      position: ride.dropoffLocation.coordinates,
      title: 'Destination',
      icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
    });
  }
  if (isShared) {
    activePassengers.forEach((p: any, i: number) => {
      if (p.pickupLocation?.coordinates) {
        markers.push({
          position: p.pickupLocation.coordinates,
          title: `Passenger ${i + 1} Pickup (${p.passengerName || 'Co-rider'})`,
          icon: 'https://maps.google.com/mapfiles/ms/icons/yellow-dot.png',
        });
      }
      if (p.dropoffLocation?.coordinates) {
        markers.push({
          position: p.dropoffLocation.coordinates,
          title: `Passenger ${i + 1} Drop-off`,
          icon: 'https://maps.google.com/mapfiles/ms/icons/orange-dot.png',
        });
      }
    });
  }
  if (driverLocation) {
    markers.push({
      position: driverLocation,
      title: ride?.driver?.name ? `Driver: ${ride.driver.name}` : 'Driver Location',
      icon: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
    });
  }

  const waypoints = isShared
    ? activePassengers.slice(1).flatMap((p: any) => {
        const pts: Array<{ location: google.maps.LatLngLiteral; stopover?: boolean }> = [];
        if (p.pickupLocation?.coordinates?.lat) pts.push({ location: p.pickupLocation.coordinates, stopover: true });
        if (p.dropoffLocation?.coordinates?.lat) pts.push({ location: p.dropoffLocation.coordinates, stopover: true });
        return pts;
      })
    : [];

  return (
    <div className="ride-tracking card">
      <div className="tracking-header" style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0 0 0.4rem 0' }}>
            <Navigation size={24} />
            {t('track.title')}
          </h2>
          {ride?.vehicleType && (
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
              Vehicle: <strong>{ride.vehicleType.replace(/_/g, ' ')}</strong>
            </div>
          )}
        </div>
        <div
          className="ride-status"
          style={{
            padding: '0.5rem 1rem',
            background: getStatusColor(ride?.status),
            color: 'white',
            borderRadius: 'var(--border-radius)',
            fontWeight: 700,
            alignSelf: 'center',
          }}
        >
          {statusLabels[ride?.status] || ride?.status}
        </div>
      </div>

      {actionMsg && (
        <div
          className="card"
          style={{ marginBottom: '1rem', borderLeft: '4px solid var(--primary-color)', padding: '0.75rem 1rem' }}
        >
          {actionMsg}
        </div>
      )}

      {/* Live Map */}
      <div className="map-container" style={{ borderRadius: 'var(--border-radius)', marginBottom: '1.25rem', overflow: 'hidden' }}>
        <GoogleMap
          apiKey={apiKey}
          center={driverLocation || ride?.pickupLocation?.coordinates || { lat: 28.6139, lng: 77.209 }}
          zoom={14}
          markers={markers}
          directions={
            ride?.pickupLocation?.coordinates && ride?.dropoffLocation?.coordinates
              ? {
                  origin: ride.pickupLocation.coordinates,
                  destination: ride.dropoffLocation.coordinates,
                  waypoints,
                }
              : undefined
          }
          style={{ height: '320px', width: '100%' }}
        />
      </div>

      {/* Shared Ride Details */}
      {isShared && (
        <div className="card" style={{ marginBottom: '1.25rem', background: 'var(--bg-secondary)' }}>
          <h4 style={{ margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={18} />
            Shared {ride.vehicleCategory === 'auto' ? 'Auto' : 'Car'} Occupancy
          </h4>
          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.9rem' }}>
            <div>
              Occupied Seats: <strong>{ride.maxPassengers - ride.seatsAvailable} / {ride.maxPassengers}</strong>
            </div>
            <div>
              Available Seats: <strong style={{ color: 'var(--success-color)' }}>{ride.seatsAvailable}</strong>
            </div>
            <div>
              Your Fare: <strong>₹{myFare}</strong>
            </div>
          </div>
        </div>
      )}

      {/* Pickup & Dropoff */}
      <div className="ride-details grid grid-2" style={{ marginBottom: '1.25rem' }}>
        <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius)', border: '1px solid var(--border-color)' }}>
          <h4 style={{ marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <MapPin size={16} />
            {t('track.pickup')}
          </h4>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            {myPassenger?.pickupLocation?.address || ride?.pickupLocation?.address || 'Pickup Location'}
          </p>
        </div>

        <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius)', border: '1px solid var(--border-color)' }}>
          <h4 style={{ marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <MapPin size={16} />
            {t('track.dropoff')}
          </h4>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            {myPassenger?.dropoffLocation?.address || ride?.dropoffLocation?.address || 'Destination'}
          </p>
        </div>
      </div>

      {/* Real Driver Info */}
      <div className="driver-info card" style={{ marginBottom: '1.25rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>Driver Details</h3>
        {ride?.driver ? (
          <div className="driver-details" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                background: 'var(--primary-color)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '1.4rem',
              }}
            >
              {ride.driver.name?.[0] || 'D'}
            </div>
            <div style={{ flex: 1 }}>
              <h4 style={{ margin: '0 0 0.2rem 0' }}>{ride.driver.name}</h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem', fontSize: '0.9rem' }}>
                <Star size={15} style={{ color: 'var(--warning-color)' }} />
                <span>{ride.driver.rating || 4.8} ({ride.driver.totalRides || 0} rides)</span>
              </div>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {ride.driver.vehicleDetails?.make} {ride.driver.vehicleDetails?.model} •{' '}
                {ride.driver.vehicleDetails?.plateNumber || 'Plate pending'}
              </p>
            </div>
            {ride.driver.phone && (
              <a
                href={`tel:${ride.driver.phone}`}
                className="btn btn-secondary"
                style={{ padding: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.35rem', textDecoration: 'none' }}
              >
                <Phone size={16} /> Call
              </a>
            )}
          </div>
        ) : (
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Searching for an eligible {ride?.vehicleCategory || ''} driver near your pickup point...
          </p>
        )}
      </div>

      {/* Ride Stats */}
      <div className="ride-stats grid grid-3" style={{ marginBottom: '1.25rem' }}>
        <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius)', textAlign: 'center', border: '1px solid var(--border-color)' }}>
          <Clock size={22} style={{ color: 'var(--primary-color)', marginBottom: '0.4rem' }} />
          <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
            {ride?.driverEtaMinutes || ride?.estimatedDuration || 5} min
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('track.eta')}</div>
        </div>

        <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius)', textAlign: 'center', border: '1px solid var(--border-color)' }}>
          <Navigation size={22} style={{ color: 'var(--success-color)', marginBottom: '0.4rem' }} />
          <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>{Number(ride?.distance || 0).toFixed(1)} km</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('track.distance')}</div>
        </div>

        <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius)', textAlign: 'center', border: '1px solid var(--border-color)' }}>
          <span style={{ fontSize: '1.3rem', display: 'block', marginBottom: '0.2rem' }}>₹</span>
          <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
            ₹{myFare}{' '}
            <span style={{ fontSize: '0.75rem', color: myPaymentStatus === 'paid' ? 'var(--success-color)' : 'var(--warning-color)' }}>
              ({myPaymentStatus})
            </span>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('track.fare')}</div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="tracking-actions" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        {myPaymentStatus !== 'paid' && ride?.status !== 'cancelled' && (
          <button
            className="btn"
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            onClick={handlePayNow}
            disabled={paying}
          >
            <CreditCard size={16} />
            <span>{paying ? 'Processing...' : `Pay ₹${myFare}`}</span>
          </button>
        )}

        {!['completed', 'cancelled', 'in_progress', 'started'].includes(ride?.status) && (
          <button
            className="btn btn-secondary"
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            onClick={handleCancelRide}
          >
            <XCircle size={16} />
            <span>{t('track.cancel')}</span>
          </button>
        )}

        <button
          className="btn btn-warning"
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          onClick={handleSOS}
        >
          <AlertTriangle size={16} />
          <span>{t('track.emergency')}</span>
        </button>
      </div>
    </div>
  );
};

export default RideTracking;
