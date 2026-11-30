import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibilityEnhanced } from '../contexts/AccessibilityEnhancedContext';
import { useVoice } from '../contexts/VoiceContext';
import { useI18n } from '../contexts/I18nContext';
import AccessibilityRideFilter from '../components/AccessibilityRideFilter';
import OfflineBookingSystem from '../components/OfflineBookingSystem';
import AIVoiceGuidance from '../components/AIVoiceGuidance';
import TrackLocationPage from './TrackLocationPage';
import VoiceControl from '../components/VoiceControl';
import { ArrowLeft, Wifi, WifiOff, Settings, Accessibility } from 'lucide-react';

interface AccessibilityBookingPageProps {
  onBack: () => void;
}

const AccessibilityBookingPage: React.FC<AccessibilityBookingPageProps> = ({ onBack }) => {
  const { user } = useAuth();
  const { userAccessibilityNeeds } = useAccessibilityEnhanced();
  const { speak } = useVoice();
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<'smart' | 'offline'>('smart');
  const [selectedDriver, setSelectedDriver] = useState<any>(null);
  const [currentRide, setCurrentRide] = useState<any>(null);
  const [showTracking, setShowTracking] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOnlineStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', handleOnlineStatus);
    window.addEventListener('offline', handleOnlineStatus);
    
    return () => {
      window.removeEventListener('online', handleOnlineStatus);
      window.removeEventListener('offline', handleOnlineStatus);
    };
  }, []);

  useEffect(() => {
    speak('Welcome to accessible ride booking. Choose between smart booking or offline options.');
  }, [speak]);

  const handleDriverSelect = async (driver: any) => {
    try {
      setSelectedDriver(driver);

      // Prepare mock pickup/dropoff for demo; replace with real selections if available
      const pickup = { address: 'Current Location', coordinates: { lat: 28.6139, lng: 77.2090 } };
      const destination = { address: 'Destination', coordinates: { lat: 28.6239, lng: 77.2190 } };

      // Create a real ride on backend so cancel works end-to-end
      const requestPayload = {
        pickupLocation: {
          address: pickup.address,
          coordinates: pickup.coordinates
        },
        dropoffLocation: {
          address: destination.address,
          coordinates: destination.coordinates
        },
        type: 'normal',
        accessibilityFeatures: userAccessibilityNeeds || {},
        paymentMethod: 'wallet'
      };

      let rideId: string | undefined = undefined;
      try {
        const res = await api.post('/rides/request', requestPayload);
        rideId = res.data?.data?.id;
      } catch (err: any) {
        console.error('Ride creation failed:', err);
        // Proceed without rideId; cancel will behave as demo
      }

      const rideData = {
        pickup,
        destination,
        estimatedDistance: 5.2,
        estimatedDuration: 15,
        estimatedFare: 180,
        rideType: 'accessible',
        driver: driver,
        accessibilityFeatures: userAccessibilityNeeds,
        rideId
      } as any;

      setCurrentRide(rideData);
      // Navigate to booking confirmation instead of immediately showing tracking
      navigate('/confirm', { state: { ride: rideData } });
      speak(`Selected ${driver.name} as your accessible driver. ${rideId ? 'Ride created. ' : ''} Opening confirmation page.`);
    } catch (e) {
      console.error(e);
      speak('Failed to start the ride. Please try again.');
    }
  };

  const handleOfflineBooking = (bookingId: string) => {
    speak(`Offline booking confirmed with ID ${bookingId}. You will receive updates via SMS.`);
  };

  const mockRideProgress = {
    currentLocation: { lat: 28.6139, lng: 77.2090 },
    destination: { lat: 28.6239, lng: 77.2190 },
    distanceRemaining: 800,
    timeRemaining: 3,
    nextTurn: {
      direction: 'left' as const,
      distance: 200,
      streetName: 'MG Road'
    },
    landmarks: ['Coffee Day', 'Metro Station'],
    accessibilityInfo: {
      rampSide: 'left' as const,
      entranceType: 'side' as const,
      obstacles: [],
      assistance: ['Audio guidance available', 'Driver trained for accessibility support']
    }
  };

  if (showTracking && currentRide) {
    return (
      <div>
        <TrackLocationPage 
          rideData={currentRide}
          onBack={() => {
            setShowTracking(false);
            setCurrentRide(null);
            setSelectedDriver(null);
          }}
        />
        <AIVoiceGuidance
          rideProgress={mockRideProgress}
          userNeeds={userAccessibilityNeeds}
          isActive={true}
        />
      </div>
    );
  }

  return (
    <div className="accessibility-booking-page" style={{ padding: '1rem', maxWidth: '1200px', margin: '0 auto' }}>
      <VoiceControl />
      
      {/* Header */}
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
          <button
            onClick={onBack}
            className="btn btn-secondary"
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(10px)',
              border: '2px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
              color: 'var(--primary-color)',
              transition: 'all 0.3s ease'
            }}
            title="Go Back"
          >
            <ArrowLeft size={22} />
          </button>
          <h1 style={{ 
            fontSize: '2rem',
            fontWeight: '800',
            margin: 0,
            background: 'var(--gradient-primary)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            <Accessibility size={32} style={{ marginRight: '0.5rem', color: 'var(--primary-color)' }} />
            {t('ab.header')}
          </h1>
        </div>
        
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', margin: 0 }}>
          {t('ab.find_rides')}
        </p>
      </div>

      {/* Connection Status */}
      <div className="connection-status" style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.75rem 1rem',
        background: isOnline ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
        borderRadius: 'var(--border-radius)',
        marginBottom: '1.5rem',
        border: `1px solid ${isOnline ? 'var(--success-color)' : 'var(--error-color)'}`
      }}>
        {isOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
        <span style={{ 
          color: isOnline ? 'var(--success-color)' : 'var(--error-color)',
          fontWeight: '600'
        }}>
          {isOnline ? t('ab.online') : t('ab.offline')}
        </span>
      </div>

      {/* Tab Navigation */}
      <div className="tab-navigation" style={{ 
        display: 'flex', 
        gap: '1rem', 
        marginBottom: '2rem',
        borderBottom: '1px solid var(--border-color)'
      }}>
        <button
          onClick={() => setActiveTab('smart')}
          className={`tab-button ${activeTab === 'smart' ? 'active' : ''}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '1rem 1.5rem',
            border: 'none',
            background: activeTab === 'smart' ? 'var(--primary-color)' : 'transparent',
            color: activeTab === 'smart' ? 'white' : 'var(--text-color)',
            borderRadius: 'var(--border-radius) var(--border-radius) 0 0',
            cursor: 'pointer',
            transition: 'var(--transition)',
            borderBottom: activeTab === 'smart' ? '3px solid var(--primary-color)' : '3px solid transparent'
          }}
        >
          <Settings size={18} />
          <span>{t('ab.tab.smart')}</span>
        </button>

        <button
          onClick={() => setActiveTab('offline')}
          className={`tab-button ${activeTab === 'offline' ? 'active' : ''}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '1rem 1.5rem',
            border: 'none',
            background: activeTab === 'offline' ? 'var(--primary-color)' : 'transparent',
            color: activeTab === 'offline' ? 'white' : 'var(--text-color)',
            borderRadius: 'var(--border-radius) var(--border-radius) 0 0',
            cursor: 'pointer',
            transition: 'var(--transition)',
            borderBottom: activeTab === 'offline' ? '3px solid var(--primary-color)' : '3px solid transparent'
          }}
        >
          <WifiOff size={18} />
          <span>{t('ab.tab.offline')}</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'smart' && (
          <div className="smart-booking-section">
            <AccessibilityRideFilter
              onDriverSelect={handleDriverSelect}
              pickupLocation={{ address: 'Current Location', coordinates: { lat: 28.6139, lng: 77.2090 } }}
              destination={{ address: 'Destination', coordinates: { lat: 28.6239, lng: 77.2190 } }}
            />
          </div>
        )}

        {activeTab === 'offline' && (
          <div className="offline-booking-section">
            <OfflineBookingSystem
              onBookingComplete={handleOfflineBooking}
            />
          </div>
        )}
      </div>

      {/* Accessibility Tips */}
      <div className="accessibility-tips card glass-effect" style={{ 
        padding: '1.5rem', 
        marginTop: '2rem',
        background: 'var(--gradient-success)',
        color: 'white'
      }}>
        <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          💡 Accessibility Tips
        </h3>
        <div className="tips-grid" style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
          gap: '1rem' 
        }}>
          <div>
            <strong>Before Your Ride:</strong>
            <ul style={{ margin: '0.5rem 0', paddingLeft: '1.5rem' }}>
              <li>Review vehicle interior photos</li>
              <li>Confirm accessibility features</li>
              <li>Share special requirements</li>
            </ul>
          </div>
          <div>
            <strong>During Your Ride:</strong>
            <ul style={{ margin: '0.5rem 0', paddingLeft: '1.5rem' }}>
              <li>Use AI voice guidance</li>
              <li>Communicate with driver</li>
              <li>Emergency button available</li>
            </ul>
          </div>
          <div>
            <strong>Offline Options:</strong>
            <ul style={{ margin: '0.5rem 0', paddingLeft: '1.5rem' }}>
              <li>SMS booking available</li>
              <li>Missed call service</li>
              <li>IVR voice system</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccessibilityBookingPage;
