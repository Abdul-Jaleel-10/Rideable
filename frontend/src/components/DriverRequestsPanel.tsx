import React, { useEffect, useState } from 'react';
import { MapPin, User, Clock, CheckCircle, XCircle, RefreshCw, Users } from 'lucide-react';
import api from '../services/api';
import { getSocket, joinDriverRoom } from '../services/socket';

export interface RideRequest {
  id: string;
  vehicleCategory: string;
  vehicleType: string;
  passengerName?: string;
  passengerPhone?: string;
  pickupLocation: { address: string; coordinates: { lat: number; lng: number } };
  dropoffLocation: { address: string; coordinates: { lat: number; lng: number } };
  distance: number;
  estimatedDuration: number;
  fare: { total: number };
  status: string;
  passengers?: any[];
  maxPassengers?: number;
  seatsAvailable?: number;
  accessibilityFeatures?: { womenOnly?: boolean; wheelchairAccessible?: boolean };
}

interface DriverRequestsPanelProps {
  isOnline: boolean;
  driverId?: string;
  onAccept: (ride: RideRequest) => void;
}

const DriverRequestsPanel: React.FC<DriverRequestsPanelProps> = ({ isOnline, driverId, onAccept }) => {
  const [requests, setRequests] = useState<RideRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [eligibleMsg, setEligibleMsg] = useState<string | null>(null);
  const [onlyWomen, setOnlyWomen] = useState(false);
  const [onlyWheelchair, setOnlyWheelchair] = useState(false);
  const [busyRideId, setBusyRideId] = useState<string | null>(null);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/drivers/available-requests');
      setRequests(res.data?.data || []);
      setEligibleMsg(res.data?.eligible === false ? res.data?.message : null);
    } catch (err: any) {
      setEligibleMsg(err?.response?.data?.message || 'Unable to load ride requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOnline) {
      setRequests([]);
      return;
    }
    fetchRequests();

    const socket = getSocket();
    if (driverId) joinDriverRoom(driverId);

    const onIncoming = () => fetchRequests();
    socket.on('incoming-ride-request', onIncoming);
    const poll = setInterval(fetchRequests, 8000);

    return () => {
      clearInterval(poll);
      socket.off('incoming-ride-request', onIncoming);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline, driverId]);

  const handleAccept = async (ride: RideRequest) => {
    setBusyRideId(ride.id);
    try {
      const res = await api.put(`/rides/${ride.id}/accept`);
      onAccept(res.data?.data || ride);
      fetchRequests();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Could not accept ride');
    } finally {
      setBusyRideId(null);
    }
  };

  const handleReject = async (ride: RideRequest) => {
    setBusyRideId(ride.id);
    try {
      await api.post(`/rides/${ride.id}/reject`);
      setRequests((prev) => prev.filter((r) => r.id !== ride.id));
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Could not decline ride');
    } finally {
      setBusyRideId(null);
    }
  };

  const filtered = requests.filter((r) => {
    if (onlyWomen && !r.accessibilityFeatures?.womenOnly) return false;
    if (onlyWheelchair && !r.accessibilityFeatures?.wheelchairAccessible) return false;
    return true;
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem' }}>
            <input type="checkbox" checked={onlyWomen} onChange={(e) => setOnlyWomen(e.target.checked)} />
            Women Only
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem' }}>
            <input type="checkbox" checked={onlyWheelchair} onChange={(e) => setOnlyWheelchair(e.target.checked)} />
            Wheelchair Accessible
          </label>
        </div>
        <button className="btn btn-secondary" onClick={fetchRequests} disabled={loading} style={{ padding: '0.4rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {eligibleMsg && (
        <div className="card" style={{ marginBottom: '0.75rem', borderLeft: '4px solid var(--warning-color)', fontSize: '0.9rem' }}>
          {eligibleMsg}
        </div>
      )}

      {loading && filtered.length === 0 ? (
        <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading matching requests...</div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '1.5rem' }}>
          No matching ride requests for your vehicle category right now.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filtered.map((r) => {
            const isShared = ['shared_car', 'shared_auto'].includes(r.vehicleType);
            const isBusy = busyRideId === r.id;
            return (
              <div
                key={r.id}
                className="card"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                  flexWrap: 'wrap',
                  borderLeft: r.status === 'driver_assigned' ? '4px solid var(--primary-color)' : undefined,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', flex: 1 }}>
                  <User size={24} style={{ marginTop: '0.2rem' }} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <strong>{r.passengerName || 'Passenger'}</strong>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '999px',
                          background: 'var(--bg-secondary)',
                          border: '1px solid var(--border-color)',
                          textTransform: 'capitalize',
                        }}
                      >
                        {r.vehicleType?.replace(/_/g, ' ')}
                      </span>
                      {isShared && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--info-color)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Users size={12} /> {(r.maxPassengers || 4) - (r.seatsAvailable || 0)}/{r.maxPassengers || 4} seats
                        </span>
                      )}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                      <MapPin size={14} style={{ marginRight: 4 }} />
                      {r.pickupLocation?.address} → {r.dropoffLocation?.address}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.2rem' }}>
                      {Number(r.distance || 0).toFixed(1)} km • <Clock size={12} /> {Math.round(r.estimatedDuration || 0)} min •{' '}
                      <strong style={{ color: 'var(--success-color)' }}>₹{r.fare?.total || 0}</strong>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    className="btn"
                    disabled={!isOnline || isBusy}
                    onClick={() => handleAccept(r)}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    <CheckCircle size={16} />
                    {isBusy ? 'Working...' : 'Accept'}
                  </button>
                  <button
                    className="btn btn-secondary"
                    disabled={!isOnline || isBusy}
                    onClick={() => handleReject(r)}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    <XCircle size={16} />
                    Reject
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

export default DriverRequestsPanel;
