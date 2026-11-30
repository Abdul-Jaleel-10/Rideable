import React, { useEffect, useState } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAuth } from '../contexts/AuthContext';
import { Car, MapPin, DollarSign, TrendingUp, Users, Navigation, Phone, ShieldCheck, CheckCircle } from 'lucide-react';
import api from '../services/api';
import { getSocket, joinDriverRoom, joinRideRoom } from '../services/socket';
import DriverLocationModal from './DriverLocationModal';
import DriverRequestsPanel, { RideRequest } from './DriverRequestsPanel';
import GoogleMap from './GoogleMap';

const DRIVER_VEHICLES = [
  { id: 'standard_car', category: 'car' as const, label: 'Standard Car', icon: '🚗', desc: 'Sedan / 4 seats' },
  { id: 'premium_car', category: 'car' as const, label: 'Premium Car', icon: '✨', desc: 'SUV / Luxury / 4 seats' },
  { id: 'shared_car', category: 'car' as const, label: 'Shared Car', icon: '👥', desc: 'Shared carpool / 4 seats' },
  { id: 'standard_auto', category: 'auto' as const, label: 'Standard Auto', icon: '🛺', desc: 'Auto Rickshaw / 3 seats' },
  { id: 'shared_auto', category: 'auto' as const, label: 'Shared Auto', icon: '🚐', desc: 'Shared Auto / 4 seats' },
  { id: 'bike_taxi', category: 'bike' as const, label: 'Bike Taxi', icon: '🏍️', desc: 'Two-wheeler / 1 seat' },
];

const DriverDashboard: React.FC = () => {
  const { settings, triggerHaptic, speak } = useAccessibility();
  const { user } = useAuth();

  const [driverProfile, setDriverProfile] = useState<any>(null);
  const [selectedVehicleType, setSelectedVehicleType] = useState<string>('');
  const [vehicleModel, setVehicleModel] = useState<string>('');
  const [plateNumber, setPlateNumber] = useState<string>('');
  const [savingVehicle, setSavingVehicle] = useState(false);
  const [vehicleMsg, setVehicleMsg] = useState<string | null>(null);

  const [isOnline, setIsOnline] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showRequests, setShowRequests] = useState(true);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [activeRide, setActiveRide] = useState<any>(null);
  const [recentRides, setRecentRides] = useState<any[]>([]);
  const [earnings, setEarnings] = useState({ today: 0, todayRides: 0, rating: 0, totalRides: 0, weekly: 0 });
  const [statusUpdating, setStatusUpdating] = useState(false);

  const loadDriverState = async () => {
    try {
      const [profRes, earnRes, activeRes, ridesRes] = await Promise.allSettled([
        api.get('/drivers/profile'),
        api.get('/drivers/earnings'),
        api.get('/drivers/active-ride'),
        api.get('/drivers/rides'),
      ]);

      if (profRes.status === 'fulfilled' && profRes.value.data?.data) {
        const dp = profRes.value.data.data;
        setDriverProfile(dp);
        setSelectedVehicleType(dp.vehicleType || '');
        setVehicleModel(dp.vehicleDetails?.model || '');
        setPlateNumber(dp.vehicleDetails?.plateNumber || '');
        setIsOnline(Boolean(dp.isOnline));
        if (dp.currentLocation?.lat && dp.currentLocation?.lng) {
          setCoords({ lat: dp.currentLocation.lat, lng: dp.currentLocation.lng });
        }
        joinDriverRoom(dp.id);
      }
      if (earnRes.status === 'fulfilled' && earnRes.value.data?.data) {
        const e = earnRes.value.data.data;
        setEarnings({
          today: e.today || 0,
          todayRides: e.todayRides || 0,
          rating: e.averageRating || 0,
          totalRides: e.totalRides || 0,
          weekly: e.weekly || 0,
        });
      }
      if (activeRes.status === 'fulfilled') {
        const ar = activeRes.value.data?.data || null;
        setActiveRide(ar);
        if (ar?.id) joinRideRoom(ar.id);
      }
      if (ridesRes.status === 'fulfilled' && Array.isArray(ridesRes.value.data?.data)) {
        setRecentRides(ridesRes.value.data.data.slice(0, 5));
      }
    } catch {}
  };

  useEffect(() => {
    loadDriverState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Listen for real-time passenger joins / cancellations / incoming requests
  useEffect(() => {
    const socket = getSocket();
    const refresh = () => loadDriverState();
    socket.on('passenger-joined', refresh);
    socket.on('passenger-cancelled', refresh);
    socket.on('ride-cancelled', refresh);
    socket.on('incoming-ride-request', refresh);
    return () => {
      socket.off('passenger-joined', refresh);
      socket.off('passenger-cancelled', refresh);
      socket.off('ride-cancelled', refresh);
      socket.off('incoming-ride-request', refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driverProfile?.id]);

  // Real GPS live location sharing while online
  useEffect(() => {
    if (!isOnline || !driverProfile) return;

    const pushLocation = (lat: number, lng: number) => {
      setCoords({ lat, lng });
      api.put('/drivers/update-location', { lat, lng }).catch(() => {});
      if (activeRide?.id) {
        getSocket().emit('location-update', { rideId: activeRide.id, location: { lat, lng } });
      }
    };

    let watchId: number | null = null;
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => pushLocation(pos.coords.latitude, pos.coords.longitude),
        () => {},
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
      );
    }

    const heartbeat = setInterval(() => {
      if (coords) {
        api.put('/drivers/update-location', { lat: coords.lat, lng: coords.lng }).catch(() => {});
      }
    }, 10000);

    return () => {
      if (watchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
      clearInterval(heartbeat);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline, driverProfile?.id, activeRide?.id]);

  const hasVehicleConfigured = Boolean(driverProfile?.vehicleCategory && driverProfile?.vehicleType);
  const canGoOnline = hasVehicleConfigured;

  const handleSaveVehicle = async (vehicleIdOverride?: string) => {
    const targetId = vehicleIdOverride || selectedVehicleType;
    const chosen = DRIVER_VEHICLES.find((v) => v.id === targetId);
    if (!chosen) {
      setStatusError('Please select a vehicle type first.');
      return;
    }

    setSavingVehicle(true);
    setVehicleMsg(null);
    setStatusError(null);
    try {
      const res = await api.put('/drivers/vehicle', {
        vehicleCategory: chosen.category,
        vehicleType: chosen.id,
        vehicleDetails: {
          model: vehicleModel || chosen.label,
          plateNumber: plateNumber || undefined,
        },
      });
      const updated = res.data?.data;
      setDriverProfile(updated);
      setSelectedVehicleType(updated.vehicleType);
      setVehicleModel(updated.vehicleDetails?.model || chosen.label);
      setPlateNumber(updated.vehicleDetails?.plateNumber || '');
      setVehicleMsg(`✅ Vehicle set to ${chosen.label}. You can now click Go Online!`);
      triggerHaptic('medium');
      if (settings.voiceCommands) speak(`Vehicle set to ${chosen.label}`);
      await loadDriverState();
    } catch (err: any) {
      setStatusError(err?.response?.data?.message || 'Failed to save vehicle selection.');
    } finally {
      setSavingVehicle(false);
    }
  };

  const handleToggleOnline = async () => {
    if (!hasVehicleConfigured) {
      setStatusError('Please choose and save your vehicle above before going online.');
      return;
    }
    const next = !isOnline;
    setStatusSaving(true);
    setStatusError(null);
    try {
      const res = await api.put('/drivers/status', { isOnline: next, currentLocation: coords });
      setDriverProfile(res.data?.data || driverProfile);
      setIsOnline(next);
      setShowRequests(next);
      triggerHaptic('medium');
      if (settings.voiceCommands) speak(`Driver status changed to ${next ? 'online' : 'offline'}`);
    } catch (err: any) {
      setStatusError(err?.response?.data?.message || 'Failed to update driver status.');
    } finally {
      setStatusSaving(false);
    }
  };

  const handleAdvanceStatus = async (nextStatus: string) => {
    if (!activeRide?.id) return;
    setStatusUpdating(true);
    try {
      if (nextStatus === 'driver_accepted') {
        await api.put(`/rides/${activeRide.id}/accept`);
      } else {
        await api.put(`/rides/${activeRide.id}/status`, { status: nextStatus });
      }
      await loadDriverState();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to update ride status');
    } finally {
      setStatusUpdating(false);
    }
  };

  const nextStatusActions: Record<string, { label: string; next: string }> = {
    driver_assigned: { label: '✅ Accept Ride Request', next: 'driver_accepted' },
    driver_accepted: { label: 'Mark Arriving', next: 'driver_arriving' },
    accepted: { label: 'Mark Arriving', next: 'driver_arriving' },
    driver_arriving: { label: 'Mark Arrived at Pickup', next: 'driver_arrived' },
    driver_arrived: { label: 'Start Ride', next: 'in_progress' },
    arrived: { label: 'Start Ride', next: 'in_progress' },
    in_progress: { label: 'Complete Ride', next: 'completed' },
    started: { label: 'Complete Ride', next: 'completed' },
  };

  const handleRejectAssignedRide = async () => {
    if (!activeRide?.id) return;
    setStatusUpdating(true);
    try {
      await api.post(`/rides/${activeRide.id}/reject`);
      await loadDriverState();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to decline ride');
    } finally {
      setStatusUpdating(false);
    }
  };

  const nextAction = activeRide ? nextStatusActions[activeRide.status] : null;
  const activePassengers = (activeRide?.passengers || []).filter((p: any) => p.status !== 'cancelled');
  const isSharedRide = activeRide && ['shared_car', 'shared_auto'].includes(activeRide.vehicleType);

  return (
    <div className="driver-dashboard">
      <div className="dashboard-header mb-4" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>Driver Dashboard</h2>
          <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)' }}>
            {hasVehicleConfigured
              ? `${driverProfile.vehicleCategory?.toUpperCase()} · ${driverProfile.vehicleType?.replace(/_/g, ' ')} · ${driverProfile.vehicleDetails?.model || ''} (${driverProfile.vehicleDetails?.plateNumber || ''})`
              : 'Choose your vehicle below to go online and accept rides'}
          </p>
        </div>
        {driverProfile && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.4rem 0.85rem',
              borderRadius: '999px',
              background: driverProfile.isVerified ? 'rgba(34, 197, 94, 0.15)' : 'rgba(245, 158, 11, 0.15)',
              color: driverProfile.isVerified ? 'var(--success-color)' : 'var(--warning-color)',
              fontWeight: 700,
              fontSize: '0.85rem',
              alignSelf: 'center',
            }}
          >
            <ShieldCheck size={16} />
            {driverProfile.isVerified ? 'Active & Verified Driver' : 'Pending Verification'}
          </div>
        )}
      </div>

      {statusError && (
        <div className="card" style={{ marginBottom: '1rem', borderLeft: '4px solid var(--error-color)', color: 'var(--error-color)' }}>
          {statusError}
        </div>
      )}

      {vehicleMsg && (
        <div className="card" style={{ marginBottom: '1rem', borderLeft: '4px solid var(--success-color)', color: 'var(--success-color)', fontWeight: 600 }}>
          {vehicleMsg}
        </div>
      )}

      {/* Step 1: Vehicle Selection Card */}
      <div className="card mb-4" style={{ border: !hasVehicleConfigured ? '2px solid var(--primary-color)' : undefined }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 style={{ margin: 0 }}>1. Select Your Vehicle</h3>
            <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Choose the vehicle you drive so passengers see accurate availability and you receive matching requests.
            </p>
          </div>
          {hasVehicleConfigured && (
            <span style={{ fontSize: '0.82rem', color: 'var(--success-color)', fontWeight: 700 }}>
              Current: {driverProfile.vehicleType?.replace(/_/g, ' ').toUpperCase()}
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '0.65rem', marginBottom: '1rem' }}>
          {DRIVER_VEHICLES.map((v) => {
            const active = selectedVehicleType === v.id;
            return (
              <button
                key={v.id}
                type="button"
                disabled={isOnline}
                onClick={() => setSelectedVehicleType(v.id)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: '0.25rem',
                  padding: '0.75rem',
                  borderRadius: 'var(--border-radius)',
                  border: active ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                  background: active ? 'rgba(99, 102, 241, 0.12)' : 'var(--bg-secondary)',
                  cursor: isOnline ? 'not-allowed' : 'pointer',
                  textAlign: 'left',
                  opacity: isOnline && !active ? 0.6 : 1,
                  position: 'relative',
                }}
              >
                {active && <CheckCircle size={15} style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', color: 'var(--primary-color)' }} />}
                <span style={{ fontSize: '1.4rem' }}>{v.icon}</span>
                <strong style={{ fontSize: '0.92rem' }}>{v.label}</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{v.desc}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 200px', minWidth: 0 }}>
            <label className="input-label">Vehicle Model (optional)</label>
            <input
              className="input"
              placeholder="e.g., Maruti Dzire / Bajaj RE / Activa"
              value={vehicleModel}
              disabled={isOnline}
              onChange={(e) => setVehicleModel(e.target.value)}
            />
          </div>
          <div style={{ flex: '1 1 180px', minWidth: 0 }}>
            <label className="input-label">Plate Number (optional)</label>
            <input
              className="input"
              placeholder="e.g., KA-01-AB-1234"
              value={plateNumber}
              disabled={isOnline}
              onChange={(e) => setPlateNumber(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn"
            style={{ flexShrink: 0 }}
            disabled={!selectedVehicleType || savingVehicle || isOnline}
            onClick={() => handleSaveVehicle()}
          >
            {savingVehicle ? 'Saving...' : isOnline ? 'Go Offline to Change Vehicle' : 'Save Vehicle'}
          </button>
        </div>
      </div>

      {/* Step 2: Online/Offline Card */}
      <div className="status-toggle card mb-4">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ margin: '0 0 0.35rem 0' }}>2. Availability Status</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {!hasVehicleConfigured
                ? 'Select and save your vehicle above to enable Go Online.'
                : isOnline
                  ? `Online (${driverProfile.vehicleType?.replace(/_/g, ' ')}) · Visible to passengers and receiving ${driverProfile.vehicleCategory} requests`
                  : 'Offline · Click Go Online to appear available to passengers'}
            </p>
          </div>
          <button
            className={`btn ${isOnline ? 'btn-success' : hasVehicleConfigured ? 'btn-primary' : 'btn-secondary'}`}
            onClick={handleToggleOnline}
            disabled={!canGoOnline || statusSaving}
            style={{ padding: '0.9rem 1.75rem', fontWeight: 700 }}
          >
            {statusSaving ? 'Updating...' : isOnline ? '🟢 Online (Go Offline)' : 'Go Online'}
          </button>
        </div>
      </div>

      {/* Active Ride Panel */}
      {activeRide && (
        <div className="card mb-4" style={{ border: '2px solid var(--primary-color)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ margin: 0 }}>
              🚕 Active Ride ({activeRide.vehicleType?.replace(/_/g, ' ')}) —{' '}
              <span style={{ color: 'var(--primary-color)', textTransform: 'uppercase' }}>
                {activeRide.status?.replace(/_/g, ' ')}
              </span>
            </h3>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {activeRide.dropoffLocation?.coordinates?.lat && (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${activeRide.dropoffLocation.coordinates.lat},${activeRide.dropoffLocation.coordinates.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}
                >
                  <Navigation size={16} /> Navigate in Google Maps
                </a>
              )}
              {nextAction && (
                <button className="btn" disabled={statusUpdating} onClick={() => handleAdvanceStatus(nextAction.next)}>
                  {statusUpdating ? 'Updating...' : nextAction.label}
                </button>
              )}
              {activeRide.status === 'driver_assigned' && (
                <button className="btn btn-secondary" disabled={statusUpdating} onClick={handleRejectAssignedRide}>
                  Decline
                </button>
              )}
            </div>
          </div>

          {isSharedRide ? (
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>
                Shared Ride Passengers ({activePassengers.length}/{activeRide.maxPassengers} seats occupied):
              </div>
              <div style={{ display: 'grid', gap: '0.6rem' }}>
                {activePassengers.map((p: any, idx: number) => (
                  <div
                    key={p.userId || idx}
                    style={{
                      padding: '0.75rem',
                      borderRadius: 'var(--border-radius)',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                    }}
                  >
                    <div>
                      <strong>Passenger {idx + 1}: {p.passengerName || p.userId}</strong>{' '}
                      {p.passengerPhone && (
                        <a href={`tel:${p.passengerPhone}`} style={{ marginLeft: '0.5rem', fontSize: '0.85rem' }}>
                          <Phone size={12} /> {p.passengerPhone}
                        </a>
                      )}
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                        Pickup: {p.pickupLocation?.address || '-'} → Drop: {p.dropoffLocation?.address || '-'}
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, color: 'var(--success-color)' }}>₹{p.fare}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ padding: '0.75rem', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius)', marginBottom: '1rem' }}>
              <strong>Passenger: {activeRide.passengerName || 'Passenger'}</strong>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Pickup: {activeRide.pickupLocation?.address} → Dropoff: {activeRide.dropoffLocation?.address}
              </div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--success-color)', marginTop: '0.25rem' }}>
                Fare: ₹{activeRide.fare?.total || 0} ({activeRide.paymentMethod})
              </div>
            </div>
          )}

          {activeRide.pickupLocation?.coordinates?.lat && (
            <GoogleMap
              apiKey={process.env.REACT_APP_GOOGLE_MAPS_API_KEY || ''}
              center={coords || activeRide.pickupLocation.coordinates}
              zoom={13}
              markers={[
                { position: activeRide.pickupLocation.coordinates, title: 'Pickup', icon: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png' },
                ...(activeRide.dropoffLocation?.coordinates?.lat
                  ? [{ position: activeRide.dropoffLocation.coordinates, title: 'Destination', icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png' }]
                  : []),
                ...(coords ? [{ position: coords, title: 'Your Location', icon: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png' }] : []),
              ]}
              directions={
                activeRide.dropoffLocation?.coordinates?.lat
                  ? { origin: activeRide.pickupLocation.coordinates, destination: activeRide.dropoffLocation.coordinates }
                  : undefined
              }
              style={{ height: '240px', width: '100%', borderRadius: '10px' }}
            />
          )}
        </div>
      )}

      {/* Incoming Requests Panel */}
      {isOnline && showRequests && (
        <div className="card mb-4">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0 }}>Incoming Ride Requests ({driverProfile?.vehicleCategory?.toUpperCase()})</h3>
            <button className="btn btn-secondary" onClick={() => setShowRequests(false)} style={{ padding: '0.4rem 0.75rem' }}>
              Hide
            </button>
          </div>
          <DriverRequestsPanel
            isOnline={isOnline}
            driverId={driverProfile?.id}
            onAccept={(ride: RideRequest) => {
              triggerHaptic('medium');
              if (settings.voiceCommands) speak('Accepted ride request');
              loadDriverState();
            }}
          />
        </div>
      )}

      <DriverLocationModal
        open={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        onSave={async (c) => {
          setCoords(c);
          setShowLocationModal(false);
          try {
            await api.put('/drivers/update-location', c);
            setStatusError(null);
          } catch {
            setStatusError('Failed to sync location with server.');
          }
        }}
        defaultLat={coords?.lat}
        defaultLng={coords?.lng}
      />

      {/* Stats Grid */}
      <div className="stats-grid grid grid-4 mb-4">
        <div className="stat-card card" style={{ textAlign: 'center' }}>
          <DollarSign size={28} style={{ color: 'var(--success-color)', margin: '0 auto 0.4rem' }} />
          <h3 style={{ margin: '0 0 0.25rem 0' }}>₹{earnings.today}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Today's Earnings</p>
        </div>
        <div className="stat-card card" style={{ textAlign: 'center' }}>
          <Car size={28} style={{ color: 'var(--primary-color)', margin: '0 auto 0.4rem' }} />
          <h3 style={{ margin: '0 0 0.25rem 0' }}>{earnings.todayRides}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Today's Rides</p>
        </div>
        <div className="stat-card card" style={{ textAlign: 'center' }}>
          <TrendingUp size={28} style={{ color: 'var(--warning-color)', margin: '0 auto 0.4rem' }} />
          <h3 style={{ margin: '0 0 0.25rem 0' }}>{earnings.rating ? earnings.rating.toFixed(1) : 'New'}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Rating</p>
        </div>
        <div className="stat-card card" style={{ textAlign: 'center' }}>
          <Users size={28} style={{ color: 'var(--info-color)', margin: '0 auto 0.4rem' }} />
          <h3 style={{ margin: '0 0 0.25rem 0' }}>{earnings.totalRides}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Completed Rides</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions grid grid-2 mb-4">
        <div
          className="action-card card"
          role="button"
          onClick={() => isOnline && setShowLocationModal(true)}
          style={{ textAlign: 'center', cursor: isOnline ? 'pointer' : 'not-allowed', opacity: isOnline ? 1 : 0.55 }}
        >
          <MapPin size={40} style={{ color: 'var(--primary-color)', margin: '0 auto 0.75rem' }} />
          <h3 style={{ margin: '0 0 0.35rem 0' }}>Update GPS Location</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {coords ? `Current: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}` : 'Set your current GPS coordinates'}
          </p>
        </div>

        <div
          className="action-card card"
          role="button"
          onClick={() => isOnline && setShowRequests(true)}
          style={{ textAlign: 'center', cursor: isOnline ? 'pointer' : 'not-allowed', opacity: isOnline ? 1 : 0.55 }}
        >
          <Users size={40} style={{ color: 'var(--success-color)', margin: '0 auto 0.75rem' }} />
          <h3 style={{ margin: '0 0 0.35rem 0' }}>View Incoming Requests</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Matched to your registered vehicle category
          </p>
        </div>
      </div>

      {/* Recent Rides */}
      <div className="recent-rides card">
        <h3 style={{ marginBottom: '1rem' }}>Recent Rides</h3>
        {recentRides.length === 0 ? (
          <div className="text-center" style={{ padding: '1.5rem', color: 'var(--text-secondary)' }}>
            No rides recorded yet.
          </div>
        ) : (
          <div className="rides-list">
            {recentRides.map((ride) => (
              <div
                key={ride.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.9rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--border-radius)',
                  marginBottom: '0.5rem',
                  background: 'var(--bg-secondary)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {ride.passengerName || 'Passenger'} ·{' '}
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                      {ride.vehicleType?.replace(/_/g, ' ')} ({ride.status?.replace(/_/g, ' ')})
                    </span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {ride.pickupLocation?.address} → {ride.dropoffLocation?.address}
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontWeight: 700, color: 'var(--success-color)' }}>
                  ₹{ride.fare?.total || 0}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DriverDashboard;
