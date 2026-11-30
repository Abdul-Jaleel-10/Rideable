import React from 'react';
import { Users, MapPin, Clock, Navigation } from 'lucide-react';
import api from '../services/api';

export interface SharedRide {
  rideId: string;
  vehicleType: string;
  pickupLocation: { address: string; coordinates: { lat: number; lng: number } };
  dropoffLocation: { address: string; coordinates: { lat: number; lng: number } };
  seatsAvailable: number;
  maxPassengers: number;
  occupiedSeats: number;
  status: string;
  detourKm?: number;
  passengers?: number;
  estimatedFare?: number;
}

interface SharedRideCardProps {
  ride: SharedRide;
  estimatedFare: number;
  onJoin: (rideId: string) => void;
  pickupLocation: { address: string; coordinates: { lat: number; lng: number } };
  dropoffLocation: { address: string; coordinates: { lat: number; lng: number } };
  paymentMethod: string;
  disabled?: boolean;
}

const SharedRideCard: React.FC<SharedRideCardProps> = ({
  ride,
  estimatedFare,
  onJoin,
  pickupLocation,
  dropoffLocation,
  paymentMethod,
  disabled,
}) => {
  const [joining, setJoining] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const vehicleIcons: Record<string, string> = {
    shared_car: '👥🚗',
    shared_auto: '🚐',
  };

  const statusColors: Record<string, string> = {
    searching: '#6366f1',
    driver_assigned: '#10b981',
    driver_accepted: '#10b981',
    driver_arriving: '#f59e0b',
  };

  const handleJoin = async () => {
    setJoining(true);
    setError(null);
    try {
      await api.post(`/rides/${ride.rideId}/join`, {
        pickupLocation,
        dropoffLocation,
        paymentMethod,
      });
      onJoin(ride.rideId);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to join ride');
    } finally {
      setJoining(false);
    }
  };

  const occupancyPercent = ride.maxPassengers > 0 ? ((ride.occupiedSeats) / ride.maxPassengers) * 100 : 0;

  return (
    <div
      style={{
        border: '2px solid var(--border-color)',
        borderRadius: 'var(--border-radius-lg)',
        padding: '1.25rem',
        background: 'var(--bg-secondary)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '1.4rem' }}>{vehicleIcons[ride.vehicleType] || '🚐'}</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-color)' }}>
              {ride.vehicleType === 'shared_car' ? 'Shared Car' : 'Shared Auto'}
            </div>
            <div
              style={{
                fontSize: '0.75rem',
                color: statusColors[ride.status] || 'var(--text-secondary)',
                fontWeight: 600,
                textTransform: 'uppercase',
              }}
            >
              {ride.status.replace(/_/g, ' ')}
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--success-color)' }}>
            ₹{estimatedFare}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>your fare</div>
        </div>
      </div>

      {/* Seat occupancy bar */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem', fontSize: '0.82rem' }}>
          <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Users size={14} /> {ride.occupiedSeats}/{ride.maxPassengers} seats taken
          </span>
          <span style={{ color: 'var(--success-color)', fontWeight: 600 }}>
            {ride.seatsAvailable} available
          </span>
        </div>
        <div
          style={{
            height: '6px',
            borderRadius: '999px',
            background: 'var(--border-color)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${occupancyPercent}%`,
              background: 'linear-gradient(90deg, var(--primary-color), var(--accent-color))',
              borderRadius: '999px',
              transition: 'width 0.3s',
            }}
          />
        </div>
      </div>

      {/* Route info */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <MapPin size={13} style={{ color: 'var(--success-color)', flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {ride.pickupLocation?.address || 'Pickup point'}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Navigation size={13} style={{ color: 'var(--error-color)', flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {ride.dropoffLocation?.address || 'Destination'}
          </span>
        </div>
        {ride.detourKm !== undefined && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Clock size={13} style={{ flexShrink: 0 }} />
            <span>
              Route detour: <strong>{ride.detourKm.toFixed(1)} km</strong>
            </span>
          </div>
        )}
      </div>

      {error && (
        <div
          style={{
            background: 'var(--error-color)15',
            border: '1px solid var(--error-color)',
            borderRadius: 'var(--border-radius)',
            padding: '0.5rem 0.75rem',
            color: 'var(--error-color)',
            fontSize: '0.82rem',
          }}
        >
          {error}
        </div>
      )}

      <button
        onClick={handleJoin}
        disabled={joining || disabled || ride.seatsAvailable === 0}
        style={{
          padding: '0.75rem',
          borderRadius: 'var(--border-radius)',
          border: 'none',
          background:
            ride.seatsAvailable === 0
              ? 'var(--text-muted)'
              : 'linear-gradient(135deg, var(--primary-color), var(--accent-color))',
          color: 'white',
          fontWeight: 700,
          fontSize: '0.9rem',
          cursor: ride.seatsAvailable === 0 || joining ? 'not-allowed' : 'pointer',
          opacity: joining ? 0.8 : 1,
          transition: 'all 0.2s',
        }}
      >
        {joining ? 'Joining...' : ride.seatsAvailable === 0 ? 'Full' : '➕ Join This Ride'}
      </button>
    </div>
  );
};

export default SharedRideCard;
