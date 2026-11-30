import React, { useEffect, useState } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import api from '../services/api';
import { Users, Shield, Star, Car } from 'lucide-react';

const WomenOnlyRides: React.FC = () => {
  const { settings, updateSettings, triggerHaptic, speak } = useAccessibility();
  const [isEnabled, setIsEnabled] = useState(settings.womenOnlyRides);
  const [womenDrivers, setWomenDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/disability/women-drivers')
      .then((res) => setWomenDrivers(Array.isArray(res.data?.data) ? res.data.data : []))
      .catch(() => setWomenDrivers([]))
      .finally(() => setLoading(false));
  }, []);

  const handleToggle = async () => {
    const next = !isEnabled;
    setIsEnabled(next);
    updateSettings({ womenOnlyRides: next });
    triggerHaptic('medium');
    if (settings.voiceCommands) speak(`Women only rides ${next ? 'enabled' : 'disabled'}`);
    try {
      await api.put('/disability/preferences', { womenOnlyRides: next });
    } catch {}
  };

  return (
    <div className="women-only-rides">
      <div className="women-rides-header mb-4">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Users size={24} /> Women Only Rides
        </h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          Request rides with verified female drivers for added safety and comfort
        </p>
      </div>

      <div className="toggle-section card mb-4">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem' }}>
          <div>
            <h3 style={{ margin: '0 0 0.5rem 0' }}>Enable Women Only Rides</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Saved to your accessibility profile in MongoDB
            </p>
          </div>
          <div
            style={{
              width: '60px',
              height: '30px',
              background: isEnabled ? 'var(--primary-color)' : 'var(--border-color)',
              borderRadius: '30px',
              position: 'relative',
              cursor: 'pointer',
            }}
            onClick={handleToggle}
          >
            <div
              style={{
                width: '26px',
                height: '26px',
                background: 'white',
                borderRadius: '50%',
                position: 'absolute',
                top: '2px',
                left: isEnabled ? '32px' : '2px',
                transition: 'var(--transition)',
              }}
            />
          </div>
        </div>
      </div>

      <div className="available-drivers card">
        <h3 style={{ marginBottom: '1rem' }}>Verified Female Drivers</h3>
        {loading ? (
          <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading drivers...</div>
        ) : womenDrivers.length === 0 ? (
          <div className="text-center" style={{ padding: '2rem', color: 'var(--text-secondary)' }}>
            <Users size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
            <p>No verified female drivers registered/online right now.</p>
          </div>
        ) : (
          <div className="drivers-list">
            {womenDrivers.map((driver) => (
              <div
                key={driver.id}
                className="driver-card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  padding: '1rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--border-radius)',
                  marginBottom: '0.75rem',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    background: 'var(--primary-color)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '1.2rem',
                  }}
                >
                  👩
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <h4 style={{ margin: 0 }}>{driver.name || 'Driver'}</h4>
                    <Star size={14} style={{ color: 'var(--warning-color)' }} />
                    <span style={{ fontSize: '0.9rem' }}>{driver.rating || 'New'}</span>
                  </div>
                  <p style={{ margin: '0.2rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {driver.vehicleCategory?.toUpperCase()} • {driver.vehicleDetails?.make} {driver.vehicleDetails?.model} •{' '}
                    {driver.vehicleDetails?.plateNumber}
                  </p>
                </div>
                <span
                  style={{
                    padding: '0.3rem 0.7rem',
                    borderRadius: '999px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    background: driver.isOnline ? 'rgba(34, 197, 94, 0.15)' : 'var(--bg-secondary)',
                    color: driver.isOnline ? 'var(--success-color)' : 'var(--text-secondary)',
                  }}
                >
                  {driver.isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="safety-tips card mt-4">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Shield size={18} /> Safety Commitment
        </h3>
        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}><Car size={15} /> Verified Identity</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}><Shield size={15} /> Live Trip Sharing & SOS</span>
        </div>
      </div>
    </div>
  );
};

export default WomenOnlyRides;
