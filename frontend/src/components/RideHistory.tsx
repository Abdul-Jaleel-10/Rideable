import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { History, MapPin, Star, Repeat, Navigation } from 'lucide-react';

const RideHistory: React.FC = () => {
  const { settings, triggerHaptic, speak } = useAccessibility();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [rides, setRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [ratingMap, setRatingMap] = useState<Record<string, number>>({});

  const fetchHistory = () => {
    setLoading(true);
    api
      .get('/rides/history')
      .then((res) => {
        setRides(Array.isArray(res.data?.data) ? res.data.data : []);
      })
      .catch(() => setRides([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'var(--success-color)';
      case 'cancelled':
        return 'var(--error-color)';
      default:
        return 'var(--primary-color)';
    }
  };

  const getRideTypeIcon = (type: string) => {
    switch (type) {
      case 'standard_car':
        return '🚗';
      case 'premium_car':
        return '✨';
      case 'shared_car':
      case 'carpool':
        return '👥';
      case 'standard_auto':
        return '🛺';
      case 'shared_auto':
      case 'ride_sharing':
        return '🚐';
      case 'bike_taxi':
        return '🏍️';
      default:
        return '🚗';
    }
  };

  const handleRepeatRide = async (ride: any) => {
    triggerHaptic('medium');
    if (settings.voiceCommands) {
      speak(`Repeating ride from ${ride.pickupLocation?.address} to ${ride.dropoffLocation?.address}`);
    }
    try {
      const vType = ['standard_car', 'premium_car', 'shared_car', 'standard_auto', 'shared_auto', 'bike_taxi'].includes(ride.vehicleType)
        ? ride.vehicleType
        : 'standard_car';
      const res = await api.post('/rides/book', {
        pickupLocation: ride.pickupLocation,
        dropoffLocation: ride.dropoffLocation,
        vehicleType: vType,
        distance: ride.distance || 5,
        estimatedDuration: ride.estimatedDuration || 15,
        paymentMethod: ride.paymentMethod || 'wallet',
        forceNew: true,
      });
      const booked = res.data?.data?.ride;
      navigate('/confirm', {
        state: {
          ride: {
            rideId: booked?.id,
            pickup: ride.pickupLocation,
            destination: ride.dropoffLocation,
            estimatedDistance: booked?.distance || ride.distance,
            estimatedDuration: booked?.estimatedDuration || ride.estimatedDuration,
            estimatedFare: booked?.fare?.total || ride.fare?.total,
            rideType: vType,
            ride: booked,
          },
        },
      });
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Could not repeat ride');
    }
  };

  const handleRate = async (rideId: string, stars: number) => {
    try {
      await api.post(`/rides/${rideId}/rate`, { rating: stars, feedback: '' });
      setRatingMap((prev) => ({ ...prev, [rideId]: stars }));
      fetchHistory();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Rating failed');
    }
  };

  if (loading) {
    return (
      <div className="card text-center">
        <div className="loading" style={{ margin: '2rem auto' }} />
        <p>Loading ride history...</p>
      </div>
    );
  }

  return (
    <div className="ride-history">
      <div className="history-header" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <History size={24} />
          Ride History
        </h2>
        <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0 0 0' }}>
          Your previous rides, shared trips, and ratings
        </p>
      </div>

      {rides.length === 0 ? (
        <div className="card text-center">
          <History size={48} style={{ color: 'var(--text-secondary)', margin: '0 auto 1rem' }} />
          <h3>No ride history</h3>
          <p>You haven't taken any rides yet. Book your first ride to get started!</p>
        </div>
      ) : (
        <div className="rides-list">
          {rides.map((ride) => {
            const labelType = (ride.vehicleType || ride.type || 'standard_car').replace(/_/g, ' ');
            const myPass = ride.passengers?.find((p: any) => p.userId === user?.id);
            const fare = myPass ? myPass.fare : ride.fare?.total || 0;
            const currentRating = ratingMap[ride.id] ?? ride.rating?.userRating ?? 0;

            return (
              <div
                key={ride.id}
                className="ride-item card"
                style={{ marginBottom: '1rem', padding: '1.25rem', border: '1px solid var(--border-color)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '1.2rem' }}>{getRideTypeIcon(ride.vehicleType || ride.type)}</span>
                      <h3 style={{ margin: 0, textTransform: 'capitalize' }}>{labelType}</h3>
                      <span
                        style={{
                          padding: '0.2rem 0.55rem',
                          background: getStatusColor(ride.status),
                          color: 'white',
                          borderRadius: 'var(--border-radius)',
                          fontSize: '0.78rem',
                          textTransform: 'capitalize',
                        }}
                      >
                        {(ride.status || '').replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {new Date(ride.createdAt || Date.now()).toLocaleString()}
                    </p>
                  </div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--success-color)' }}>₹{fare}</div>
                </div>

                <div style={{ marginBottom: '0.75rem', fontSize: '0.92rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
                    <MapPin size={15} style={{ color: 'var(--success-color)' }} />
                    <strong>From:</strong> <span>{ride.pickupLocation?.address || '-'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <MapPin size={15} style={{ color: 'var(--error-color)' }} />
                    <strong>To:</strong> <span>{ride.dropoffLocation?.address || '-'}</span>
                  </div>
                </div>

                {ride.driver && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.75rem',
                      background: 'var(--bg-secondary)',
                      borderRadius: 'var(--border-radius)',
                      marginBottom: '0.75rem',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{ride.driver.name}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {ride.driver.vehicleDetails?.make} {ride.driver.vehicleDetails?.model} •{' '}
                        {ride.driver.vehicleDetails?.plateNumber}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Star size={16} style={{ color: 'var(--warning-color)' }} />
                      <span style={{ fontWeight: 600 }}>{currentRating || ride.driver.rating || 'New'}</span>
                    </div>
                  </div>
                )}

                {ride.status === 'completed' && currentRating === 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Rate ride:</span>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}
                        onClick={() => handleRate(ride.id, n)}
                      >
                        {n} ⭐
                      </button>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    className="btn btn-secondary"
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
                    onClick={() => handleRepeatRide(ride)}
                  >
                    <Repeat size={16} /> Repeat Ride
                  </button>
                  <button
                    className="btn"
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
                    onClick={() => navigate('/track', { state: { rideData: { rideId: ride.id, ride } } })}
                  >
                    <Navigation size={16} /> View / Track
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RideHistory;
