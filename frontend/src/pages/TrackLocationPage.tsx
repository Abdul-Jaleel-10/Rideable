import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { getSocket, joinRideRoom } from '../services/socket';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useVoice } from '../contexts/VoiceContext';
import GoogleMap from '../components/GoogleMap';
import VoiceControl from '../components/VoiceControl';
import {
  Navigation,
  MapPin,
  Clock,
  Phone,
  Star,
  DollarSign,
  ArrowLeft,
  Share2,
  Users,
} from 'lucide-react';

interface Location {
  address: string;
  coordinates: google.maps.LatLngLiteral;
  placeId?: string;
}

interface TrackLocationPageProps {
  rideData: any;
  onBack: () => void;
}

const TrackLocationPage: React.FC<TrackLocationPageProps> = ({ rideData, onBack }) => {
  const { user } = useAuth();
  const { settings, triggerHaptic } = useAccessibility();
  const { speak } = useVoice();

  const initialRideId = rideData?.rideId || rideData?.id;
  const [currentRideId, setCurrentRideId] = useState<string | undefined>(initialRideId);
  const [ride, setRide] = useState<any>(rideData?.ride || rideData);
  const [driverLocation, setDriverLocation] = useState<google.maps.LatLngLiteral | null>(
    rideData?.driverLocation?.lat
      ? { lat: rideData.driverLocation.lat, lng: rideData.driverLocation.lng }
      : rideData?.driver?.currentLocation?.lat
        ? { lat: rideData.driver.currentLocation.lat, lng: rideData.driver.currentLocation.lng }
        : null
  );
  const [noActiveRide, setNoActiveRide] = useState(false);

  // Resolve active ride from backend if rideId missing
  useEffect(() => {
    const ensureRide = async () => {
      if (!currentRideId) {
        try {
          const res = await api.get('/rides/current');
          const active = res.data?.data;
          if (active?.id) {
            setCurrentRideId(active.id);
            setRide(active);
          } else {
            setNoActiveRide(true);
          }
        } catch {
          setNoActiveRide(true);
        }
      } else {
        try {
          const res = await api.get(`/rides/${currentRideId}`);
          if (res.data?.data) setRide(res.data.data);
        } catch {}
      }
    };
    ensureRide();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real-time Socket.IO events + periodic sync
  useEffect(() => {
    if (!currentRideId) return;
    const socket = getSocket();
    joinRideRoom(currentRideId);

    const fetchRide = async () => {
      try {
        const res = await api.get(`/rides/${currentRideId}`);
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

    const onDriverLoc = (data: any) => {
      if (data.rideId === currentRideId && typeof data.lat === 'number' && typeof data.lng === 'number') {
        setDriverLocation({ lat: data.lat, lng: data.lng });
      }
    };

    socket.on('driver-location', onDriverLoc);
    socket.on('driver-assigned', fetchRide);
    socket.on('driver-accepted', fetchRide);
    socket.on('ride-status-update', fetchRide);
    socket.on('passenger-joined', fetchRide);
    socket.on('passenger-cancelled', fetchRide);
    socket.on('ride-cancelled', fetchRide);

    const timer = setInterval(fetchRide, 10000);
    return () => {
      clearInterval(timer);
      socket.off('driver-location', onDriverLoc);
      socket.off('driver-assigned', fetchRide);
      socket.off('driver-accepted', fetchRide);
      socket.off('ride-status-update', fetchRide);
      socket.off('passenger-joined', fetchRide);
      socket.off('passenger-cancelled', fetchRide);
      socket.off('ride-cancelled', fetchRide);
    };
  }, [currentRideId]);

  const rideStatus = ride?.status || 'searching';

  useEffect(() => {
    const statusMessages: Record<string, string> = {
      searching: 'Searching for a driver near you',
      driver_assigned: 'A driver has been assigned to your ride',
      driver_accepted: 'Your driver has accepted the ride',
      driver_arriving: 'Your driver is arriving',
      driver_arrived: 'Your driver has arrived at the pickup location',
      in_progress: 'Your ride is now in progress',
      completed: 'Your ride is complete',
    };
    const msg = statusMessages[rideStatus];
    if (msg && settings.voiceCommands) speak(msg);
  }, [rideStatus, settings.voiceCommands, speak]);

  const getStatusInfo = () => {
    const map: Record<string, { message: string; color: string; icon: string }> = {
      searching: { message: 'Waiting for driver to accept...', color: 'var(--warning-color)', icon: '⏳' },
      requested: { message: 'Waiting for driver to accept...', color: 'var(--warning-color)', icon: '⏳' },
      driver_assigned: { message: 'Request sent — waiting for driver to accept...', color: 'var(--warning-color)', icon: '⏳' },
      driver_accepted: { message: 'Driver accepted! Heading to pickup.', color: 'var(--success-color)', icon: '✅' },
      driver_arriving: { message: 'Driver is arriving', color: 'var(--info-color)', icon: '🏃‍♂️' },
      driver_arrived: { message: 'Your driver has arrived!', color: 'var(--success-color)', icon: '✅' },
      in_progress: { message: 'Ride in progress', color: '#0ea5e9', icon: '🛣️' },
      completed: { message: 'Ride Completed', color: 'var(--success-color)', icon: '🎉' },
      cancelled: { message: 'Ride cancelled', color: 'var(--error-color)', icon: '🛑' },
    };
    return map[rideStatus] || map.searching;
  };

  const handleCancelRide = async () => {
    try {
      triggerHaptic('medium');
      if (!currentRideId) {
        setNoActiveRide(true);
        return;
      }
      if (!window.confirm('Are you sure you want to cancel this ride?')) return;
      const response = await api.put(`/rides/${currentRideId}/passenger/cancel`);
      if (response.data?.success) {
        if (settings.voiceCommands) speak('Your ride has been cancelled.');
        alert(response.data.message || 'Ride cancelled successfully');
        onBack();
      } else {
        throw new Error(response.data?.message || 'Failed to cancel ride');
      }
    } catch (error: any) {
      alert(error.response?.data?.message || error.message || 'Failed to cancel ride');
    }
  };

  const handleEmergency = async () => {
    triggerHaptic('heavy');
    if (settings.voiceCommands) speak('Emergency SOS activated. Emergency services notified.');
    try {
      if (currentRideId) await api.post(`/rides/${currentRideId}/sos`);
      await api.post('/disability/sos', { message: `SOS triggered on ride ${currentRideId}` });
      alert('Emergency SOS sent! Emergency contacts and services have been alerted.');
    } catch {
      alert('Emergency SOS triggered!');
    }
  };

  const handleShareTrip = async () => {
    const pickupAddr = ride?.pickupLocation?.address || rideData?.pickup?.address || 'Pickup';
    const destAddr = ride?.dropoffLocation?.address || rideData?.destination?.address || 'Destination';
    const text = `Tracking my Rideable trip from ${pickupAddr} to ${destAddr} (Ride ID: ${currentRideId || 'N/A'})`;
    try {
      if ((navigator as any).share) {
        await (navigator as any).share({ title: 'Rideable Live Trip', text });
      } else {
        await navigator.clipboard.writeText(text);
        alert('Trip details copied to clipboard!');
      }
    } catch {}
  };

  if (noActiveRide && !currentRideId) {
    return (
      <div className="card text-center" style={{ padding: '2rem', maxWidth: '640px', margin: '2rem auto' }}>
        <h2 style={{ marginTop: 0 }}>No Active Ride</h2>
        <p>You don't have any active rides to track or cancel. Please book a ride first.</p>
        <button className="btn" onClick={onBack}>
          Go Back
        </button>
      </div>
    );
  }

  const pickupAddr = ride?.pickupLocation?.address || rideData?.pickup?.address || 'Pickup';
  const pickupCoords: google.maps.LatLngLiteral =
    ride?.pickupLocation?.coordinates || rideData?.pickup?.coordinates || { lat: 28.6139, lng: 77.209 };
  const destAddr = ride?.dropoffLocation?.address || rideData?.destination?.address || 'Destination';
  const destCoords: google.maps.LatLngLiteral =
    ride?.dropoffLocation?.coordinates || rideData?.destination?.coordinates || { lat: 28.6239, lng: 77.219 };

  const distanceVal = ride?.distance ?? rideData?.estimatedDistance ?? 0;
  const durationVal = ride?.estimatedDuration ?? rideData?.estimatedDuration ?? 0;
  const myPassenger = ride?.passengers?.find((p: any) => p.userId === user?.id && p.status !== 'cancelled');
  const fareVal = myPassenger?.fare ?? ride?.fare?.total ?? rideData?.estimatedFare ?? 0;
  const isShared = ['shared_car', 'shared_auto'].includes(ride?.vehicleType || rideData?.rideType);
  const activePassengers = (ride?.passengers || []).filter((p: any) => p.status !== 'cancelled');

  const markers: Array<{ position: google.maps.LatLngLiteral; title?: string; icon?: string }> = [
    { position: pickupCoords, title: 'Pickup Location', icon: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png' },
    { position: destCoords, title: 'Destination', icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png' },
  ];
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

  const statusInfo = getStatusInfo();

  return (
    <div className="track-location-page" style={{ padding: '1rem', maxWidth: '1200px', margin: '0 auto' }}>
      <VoiceControl />

      <div className="page-header" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
          <button
            onClick={onBack}
            className="btn btn-secondary"
            style={{ width: '50px', height: '50px', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            title="Go Back"
          >
            <ArrowLeft size={22} />
          </button>
          <h1 style={{ fontSize: settings.largeText ? '2.2rem' : '1.8rem', fontWeight: 800, margin: 0 }}>
            Track Your Ride
          </h1>
        </div>

        <div
          className="status-banner card"
          style={{
            background: statusInfo.color,
            color: 'white',
            padding: '1.25rem',
            textAlign: 'center',
            borderRadius: 'var(--border-radius-lg)',
          }}
        >
          <div style={{ fontSize: '1.8rem', marginBottom: '0.25rem' }}>{statusInfo.icon}</div>
          <h2 style={{ margin: '0 0 0.25rem 0', fontSize: '1.4rem' }}>{statusInfo.message}</h2>
          {ride?.driverEtaMinutes && !['in_progress', 'completed', 'cancelled'].includes(rideStatus) && (
            <p style={{ margin: 0, opacity: 0.9 }}>Driver ETA: {ride.driverEtaMinutes} minutes</p>
          )}
        </div>
      </div>

      {/* Shared Ride Banner */}
      {isShared && (
        <div className="card" style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={20} style={{ color: 'var(--primary-color)' }} />
            <strong>
              Shared {ride?.vehicleCategory === 'auto' ? 'Auto' : 'Car'}: {ride.maxPassengers - ride.seatsAvailable}/
              {ride.maxPassengers} seats occupied ({ride.seatsAvailable} available)
            </strong>
          </div>
          <div>Your Individual Fare: <strong>₹{fareVal}</strong></div>
        </div>
      )}

      {/* Trip Details */}
      <div className="trip-details grid grid-2" style={{ gap: '1rem', marginBottom: '1.25rem' }}>
        <div className="location-card card glass-effect" style={{ padding: '1.25rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', color: 'var(--success-color)' }}>
            <MapPin size={20} /> Pickup Location
          </h3>
          <p style={{ margin: 0 }}>{pickupAddr}</p>
        </div>

        <div className="location-card card glass-effect" style={{ padding: '1.25rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', color: 'var(--error-color)' }}>
            <Navigation size={20} /> Destination
          </h3>
          <p style={{ margin: 0 }}>{destAddr}</p>
        </div>
      </div>

      {/* Map */}
      <div className="map-section card glass-effect" style={{ padding: '1rem', marginBottom: '1.25rem' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: '0.75rem', textAlign: 'center' }}>🗺️ Live Tracking</h3>
        <div style={{ borderRadius: 'var(--border-radius-lg)', overflow: 'hidden' }}>
          <GoogleMap
            apiKey={process.env.REACT_APP_GOOGLE_MAPS_API_KEY || ''}
            center={driverLocation || pickupCoords}
            zoom={14}
            markers={markers}
            directions={{ origin: pickupCoords, destination: destCoords, waypoints }}
            style={{ height: '380px', width: '100%' }}
          />
        </div>
      </div>

      {/* Real Driver Card */}
      {ride?.driver && (
        <div className="driver-info card glass-effect" style={{ padding: '1.25rem', marginBottom: '1.25rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Your Driver</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                background: 'var(--gradient-primary)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: 700,
                fontSize: '1.5rem',
              }}
            >
              {ride.driver.name?.[0] || 'D'}
            </div>
            <div style={{ flex: 1 }}>
              <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1.2rem' }}>{ride.driver.name}</h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                <Star size={16} style={{ color: 'var(--warning-color)' }} />
                <span>{ride.driver.rating || 4.8} ({ride.driver.totalRides || 0} rides)</span>
              </div>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                {ride.driver.vehicleDetails?.make} {ride.driver.vehicleDetails?.model} •{' '}
                {ride.driver.vehicleDetails?.plateNumber}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Trip Stats */}
      <div className="trip-stats grid grid-3" style={{ gap: '1rem', marginBottom: '1.25rem' }}>
        <div className="stat-card card" style={{ padding: '1.25rem', textAlign: 'center' }}>
          <Clock size={28} style={{ color: 'var(--primary-color)', marginBottom: '0.5rem' }} />
          <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>{Math.round(durationVal)} min</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Duration</div>
        </div>
        <div className="stat-card card" style={{ padding: '1.25rem', textAlign: 'center' }}>
          <Navigation size={28} style={{ color: 'var(--success-color)', marginBottom: '0.5rem' }} />
          <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>{Number(distanceVal).toFixed(1)} km</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Distance</div>
        </div>
        <div className="stat-card card" style={{ padding: '1.25rem', textAlign: 'center' }}>
          <DollarSign size={28} style={{ color: 'var(--accent-color)', marginBottom: '0.5rem' }} />
          <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>₹{fareVal}</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Fare</div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="action-buttons grid grid-2" style={{ gap: '1rem' }}>
        {ride?.driver?.phone ? (
          <a
            href={`tel:${ride.driver.phone}`}
            className="btn btn-secondary"
            style={{ padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', textDecoration: 'none' }}
          >
            <Phone size={18} /> Call Driver
          </a>
        ) : (
          <button className="btn btn-secondary" disabled style={{ padding: '1rem' }}>
            <Phone size={18} /> Call Driver (Awaiting driver)
          </button>
        )}

        <button
          className="btn btn-primary"
          style={{ padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          onClick={handleShareTrip}
        >
          <Share2 size={18} /> Share Trip
        </button>

        <button
          className="btn btn-warning"
          style={{ padding: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          onClick={handleEmergency}
        >
          🆘 Emergency
        </button>

        <button
          className="btn btn-outline"
          style={{ padding: '1rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          onClick={handleCancelRide}
          disabled={['completed', 'cancelled', 'in_progress', 'started'].includes(rideStatus)}
        >
          {rideStatus === 'cancelled' ? 'Cancelled' : 'Cancel Ride'}
        </button>
      </div>
    </div>
  );
};

export default TrackLocationPage;
