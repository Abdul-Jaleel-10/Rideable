import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { getSocket, joinRideRoom } from '../services/socket';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import RideMapBooking, { BookedRidePayload } from '../components/RideMapBooking';
import RideTracking from '../components/RideTracking';
import RideHistory from '../components/RideHistory';
import PaymentOptions from '../components/PaymentOptions';
import TrackLocationPage from './TrackLocationPage';
import VoiceControl from '../components/VoiceControl';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  CreditCard,
  History,
  Navigation,
  Car,
  Users,
  Zap,
  User as UserIcon,
  Save,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';

const UserPage: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const { settings, triggerHaptic, speak } = useAccessibility();
  const navigate = useNavigate();
  const { t } = useI18n();

  const [activeTab, setActiveTab] = useState('book');
  const [currentRide, setCurrentRide] = useState<any>(null);
  const [showTrackingPage, setShowTrackingPage] = useState(false);
  const [activeRideId, setActiveRideId] = useState<string | null>(null);
  const [sosAlert, setSosAlert] = useState<string | null>(null);

  // Profile form state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileGender, setProfileGender] = useState((user as any)?.gender || 'prefer_not_to_say');
  const [profileSaved, setProfileSaved] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setProfileName(user.name || '');
      setProfilePhone(user.phone || '');
      setProfileGender((user as any)?.gender || 'prefer_not_to_say');
    }
  }, [user]);

  useEffect(() => {
    if (settings.voiceCommands) {
      speak('Welcome to Rideable. You can book rides, track your journey, and manage your account.');
    }
  }, [settings.voiceCommands, speak]);

  const fetchActiveRide = async () => {
    if (!user) return;
    try {
      const res = await api.get('/rides/current');
      const active = res.data?.data;
      setCurrentRide(active || null);
      setActiveRideId(active?.id || null);
      if (active?.id) {
        joinRideRoom(active.id);
      }
    } catch {
      setCurrentRide(null);
      setActiveRideId(null);
    }
  };

  useEffect(() => {
    fetchActiveRide();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Listen for real-time updates on active ride
  useEffect(() => {
    if (!activeRideId) return;
    const socket = getSocket();
    joinRideRoom(activeRideId);

    const refresh = () => fetchActiveRide();
    socket.on('driver-assigned', refresh);
    socket.on('driver-accepted', refresh);
    socket.on('ride-status-update', refresh);
    socket.on('passenger-joined', refresh);
    socket.on('passenger-cancelled', refresh);
    socket.on('ride-cancelled', refresh);

    return () => {
      socket.off('driver-assigned', refresh);
      socket.off('driver-accepted', refresh);
      socket.off('ride-status-update', refresh);
      socket.off('passenger-joined', refresh);
      socket.off('passenger-cancelled', refresh);
      socket.off('ride-cancelled', refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRideId]);

  // Voice commands
  useEffect(() => {
    const handleVoiceCommand = (event: CustomEvent) => {
      const { action } = event.detail;
      switch (action) {
        case 'bookRide':
          setActiveTab('book');
          setShowTrackingPage(false);
          break;
        case 'trackRide':
          setActiveTab('track');
          setShowTrackingPage(false);
          break;
        case 'rideHistory':
          setActiveTab('history');
          setShowTrackingPage(false);
          break;
        case 'payments':
          setActiveTab('payments');
          setShowTrackingPage(false);
          break;
        case 'emergency':
          handleEmergency();
          break;
      }
    };

    window.addEventListener('voiceCommand', handleVoiceCommand as EventListener);
    return () => window.removeEventListener('voiceCommand', handleVoiceCommand as EventListener);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRideId]);

  const handleTabChange = (tab: string) => {
    triggerHaptic('light');
    setActiveTab(tab);
    setShowTrackingPage(false);
    if (settings.voiceCommands) {
      speak(`Switched to ${tab} tab`);
    }
    fetchActiveRide();
  };

  const handleEmergency = async () => {
    triggerHaptic('heavy');
    if (settings.voiceCommands) {
      speak('Emergency SOS activated. Emergency services have been notified.');
    }
    try {
      if (activeRideId) {
        await api.post(`/rides/${activeRideId}/sos`);
      }
      const res = await api.post('/disability/sos', { message: 'Passenger triggered SOS from dashboard' });
      setSosAlert(res.data?.message || 'Emergency SOS triggered. Contacts & services notified.');
      setTimeout(() => setSosAlert(null), 6000);
    } catch {
      setSosAlert('SOS alert triggered!');
      setTimeout(() => setSosAlert(null), 5000);
    }
  };

  const handleQuickCancel = async () => {
    try {
      if (!activeRideId) return;
      const confirmed = window.confirm('Cancel your active ride?');
      if (!confirmed) return;
      const res = await api.put(`/rides/${activeRideId}/passenger/cancel`);
      if (res.data?.success) {
        triggerHaptic('medium');
        if (settings.voiceCommands) speak('Your ride has been cancelled.');
        setShowTrackingPage(false);
        await fetchActiveRide();
        alert(res.data.message || 'Ride cancelled successfully');
        setActiveTab('book');
      } else {
        alert(res.data?.message || 'Failed to cancel ride');
      }
    } catch (error: any) {
      alert(error.response?.data?.message || error.message || 'Failed to cancel ride');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaved(null);
    try {
      await updateProfile({ name: profileName, phone: profilePhone, gender: profileGender });
      setProfileSaved('Profile updated successfully!');
    } catch (err: any) {
      setProfileSaved(err.message || 'Failed to update profile');
    }
  };

  const tabs = [
    { id: 'book', label: t('tabs.book'), icon: MapPin },
    { id: 'track', label: t('tabs.track'), icon: Navigation },
    { id: 'history', label: t('tabs.history'), icon: History },
    { id: 'payments', label: t('tabs.payments'), icon: CreditCard },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  if (!user) {
    return (
      <div className="flex-center" style={{ minHeight: '60vh' }}>
        <div className="card text-center" style={{ padding: '2rem' }}>
          <h2>Please login to access user features</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
            You need to be logged in to book rides and access your passenger dashboard.
          </p>
          <button className="btn" onClick={() => navigate('/login')}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (showTrackingPage && currentRide) {
    return (
      <TrackLocationPage
        rideData={currentRide}
        onBack={() => {
          setShowTrackingPage(false);
          fetchActiveRide();
          setActiveTab('book');
        }}
      />
    );
  }

  return (
    <div className="user-page">
      <VoiceControl />
      <div className="page-header mb-4">
        <h1>{t('user.welcome').replace('{name}', user.name)}</h1>
        <p>{t('user.choose_ride')}</p>
      </div>

      {sosAlert && (
        <div
          className="card"
          style={{
            marginBottom: '1rem',
            borderLeft: '4px solid var(--error-color)',
            background: 'rgba(239, 68, 68, 0.12)',
            color: 'var(--error-color)',
            fontWeight: 600,
          }}
        >
          🆘 {sosAlert}
        </div>
      )}

      {/* Tab Navigation */}
      <div
        className="tab-navigation mb-4"
        style={{
          display: 'flex',
          gap: '0.75rem',
          borderBottom: '1px solid var(--border-color)',
          marginBottom: '2rem',
          flexWrap: 'wrap',
        }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.9rem 1.25rem',
                border: 'none',
                background: activeTab === tab.id ? 'var(--primary-color)' : 'transparent',
                color: activeTab === tab.id ? 'white' : 'var(--text-color)',
                borderRadius: 'var(--border-radius) var(--border-radius) 0 0',
                cursor: 'pointer',
                transition: 'var(--transition)',
                borderBottom: activeTab === tab.id ? '3px solid var(--primary-color)' : '3px solid transparent',
              }}
            >
              <Icon size={18} />
              <span>{tab.label}</span>
              {tab.id === 'track' && activeRideId && (
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: 'var(--success-color)',
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'book' && (
          <div className="book-ride-section">
            {/* Category Highlights */}
            <div className="grid grid-3" style={{ marginBottom: '1.5rem' }}>
              <div className="card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Car size={28} style={{ color: 'var(--primary-color)' }} />
                <div>
                  <strong>Cars</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Standard · Premium · Shared</div>
                </div>
              </div>
              <div className="card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Users size={28} style={{ color: 'var(--info-color)' }} />
                <div>
                  <strong>Auto Rickshaws</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Standard Auto · Shared Auto (Save 30%)</div>
                </div>
              </div>
              <div className="card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Zap size={28} style={{ color: 'var(--warning-color)' }} />
                <div>
                  <strong>Bike Taxi</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Quick solo rides · ₹8/km</div>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <RideMapBooking
                apiKey={process.env.REACT_APP_GOOGLE_MAPS_API_KEY || ''}
                onBookRide={(rideData: BookedRidePayload) => {
                  // RideMapBooking already persists the ride via /rides/book or /rides/:id/join
                  setCurrentRide(rideData.ride || rideData);
                  if (rideData.rideId) {
                    setActiveRideId(rideData.rideId);
                    joinRideRoom(rideData.rideId);
                  }
                  triggerHaptic('medium');
                  if (settings.voiceCommands) {
                    speak('Ride booked successfully! Opening confirmation page.');
                  }
                  navigate('/confirm', { state: { ride: rideData } });
                }}
              />
            </div>

            {/* Accessibility Booking CTA */}
            <div
              className="accessibility-booking-cta"
              style={{
                marginTop: '2rem',
                padding: '1.5rem',
                background: 'var(--gradient-success)',
                borderRadius: 'var(--border-radius-lg)',
                textAlign: 'center',
                color: 'white',
              }}
            >
              <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '1.25rem' }}>♿ {t('cta.accessible.title')}</h3>
              <p style={{ margin: '0 0 1.25rem 0', opacity: 0.9 }}>{t('cta.accessible.desc')}</p>
              <button
                onClick={() => navigate('/accessibility-booking')}
                className="btn"
                style={{
                  background: 'var(--bg-color)',
                  color: 'var(--success-color)',
                  padding: '0.85rem 1.75rem',
                  fontSize: '1rem',
                  fontWeight: '600',
                  border: '1px solid var(--success-color)',
                  borderRadius: 'var(--border-radius)',
                }}
              >
                🚗 {t('cta.accessible.button')}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'track' && (
          <div className="track-ride-section">
            {currentRide ? (
              <RideTracking
                ride={currentRide}
                apiKey={process.env.REACT_APP_GOOGLE_MAPS_API_KEY || ''}
                onRideUpdated={fetchActiveRide}
              />
            ) : (
              <div className="card text-center">
                <Navigation size={48} style={{ color: 'var(--text-secondary)', margin: '0 auto 1rem' }} />
                <h3>{t('user.no_active_ride_title')}</h3>
                <p>{t('user.no_active_ride_text')}</p>
                <button className="btn mt-2" onClick={() => handleTabChange('book')}>
                  {t('user.book_ride_btn')}
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="ride-history-section">
            <RideHistory />
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="payments-section">
            <PaymentOptions />
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="card" style={{ maxWidth: '640px' }}>
            <h2 style={{ marginTop: 0 }}>Passenger Profile</h2>
            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="input-label">Full Name</label>
                <input
                  className="input"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="input-label">Email</label>
                <input className="input" value={user.email} disabled />
              </div>
              <div className="form-group">
                <label className="input-label">Phone</label>
                <input
                  className="input"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="input-label">Gender (used for Women-Only ride preferences)</label>
                <select
                  className="input"
                  value={profileGender}
                  onChange={(e) => setProfileGender(e.target.value)}
                >
                  <option value="prefer_not_to_say">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </div>
              {profileSaved && (
                <div style={{ color: 'var(--success-color)', fontWeight: 600 }}>{profileSaved}</div>
              )}
              <button type="submit" className="btn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', alignSelf: 'flex-start' }}>
                <Save size={16} />
                Save Profile
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div
        className="quick-actions mt-4"
        style={{
          position: 'fixed',
          bottom: '100px',
          right: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          zIndex: 1000,
        }}
      >
        {activeRideId && (
          <button
            className="btn btn-outline"
            style={{ borderRadius: '12px', padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            title={t('quick.cancel_active_ride')}
            onClick={handleQuickCancel}
          >
            🛑 {t('quick.cancel_active_ride')}
          </button>
        )}
        <button
          className="btn btn-warning"
          style={{
            borderRadius: '50%',
            width: '60px',
            height: '60px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          title={t('sos.title')}
          onClick={handleEmergency}
        >
          🆘
        </button>
      </div>
    </div>
  );
};

export default UserPage;
