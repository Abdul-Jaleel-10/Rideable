import React, { useState } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { MapPin, Clock, CreditCard, Car, Keyboard, Map } from 'lucide-react';
import RideMapBooking from './RideMapBooking';

interface RideBookingProps {
  apiKey?: string;
}

const RideBooking: React.FC<RideBookingProps> = ({ apiKey = '' }) => {
  const { settings, triggerHaptic, speak } = useAccessibility();
  const [useMapBooking, setUseMapBooking] = useState(true);
  const [pickupLocation, setPickupLocation] = useState('');
  const [dropoffLocation, setDropoffLocation] = useState('');
  const [selectedRideType, setSelectedRideType] = useState('normal');
  const [paymentMethod, setPaymentMethod] = useState('wallet');
  const [accessibilityFeatures, setAccessibilityFeatures] = useState({
    wheelchairAccessible: false,
    womenOnly: false,
    largeText: false,
    voiceAssistance: false
  });

  const rideTypes = [
    { id: 'normal', name: 'Normal Ride', icon: Car, price: '₹50 + ₹8/km' },
    { id: 'carpool', name: 'Carpool', icon: Car, price: '₹30 + ₹5/km' },
    { id: 'ride_sharing', name: 'Ride Sharing', icon: Car, price: '₹40 + ₹6/km' }
  ];

  const paymentMethods = [
    { id: 'wallet', name: 'Wallet', icon: CreditCard },
    { id: 'upi', name: 'UPI', icon: CreditCard },
    { id: 'card', name: 'Card', icon: CreditCard }
  ];

  const handleLocationChange = (type: 'pickup' | 'dropoff', value: string) => {
    triggerHaptic('light');
    if (type === 'pickup') {
      setPickupLocation(value);
    } else {
      setDropoffLocation(value);
    }
  };

  const handleRideTypeChange = (rideType: string) => {
    triggerHaptic('medium');
    setSelectedRideType(rideType);
    if (settings.voiceCommands) {
      const selected = rideTypes.find(rt => rt.id === rideType);
      speak(`Selected ${selected?.name}`);
    }
  };

  const handlePaymentMethodChange = (method: string) => {
    triggerHaptic('light');
    setPaymentMethod(method);
  };

  const handleAccessibilityToggle = (feature: string) => {
    triggerHaptic('light');
    setAccessibilityFeatures(prev => ({
      ...prev,
      [feature]: !prev[feature as keyof typeof prev]
    }));
  };

  const handleMapBookRide = (rideData: any) => {
    triggerHaptic('heavy');
    if (settings.voiceCommands) {
      speak('Booking your ride. Please wait while we find a driver.');
    }
    console.log('Booking ride with map data:', rideData);
    // Handle ride booking logic here
  };

  const handleBookRide = () => {
    triggerHaptic('heavy');
    if (settings.voiceCommands) {
      speak('Booking your ride. Please wait while we find a driver.');
    }
    // Handle ride booking logic here
    console.log('Booking ride with:', {
      pickupLocation,
      dropoffLocation,
      selectedRideType,
      paymentMethod,
      accessibilityFeatures
    });
  };

  // If API key is provided and user wants map booking, show map interface
  if (apiKey && useMapBooking) {
    return <RideMapBooking apiKey={apiKey} onBookRide={handleMapBookRide} />;
  }

  return (
    <div className="ride-booking card">
      <div className="booking-header" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <MapPin size={24} />
          Book Your Ride
        </h2>
        
        {apiKey && (
          <div className="booking-mode-toggle" style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => setUseMapBooking(false)}
              className={`btn ${!useMapBooking ? 'btn-primary' : 'btn-secondary'}`}
              style={{ fontSize: '0.9rem', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Keyboard size={16} />
              <span>Text Input</span>
            </button>
            <button
              onClick={() => setUseMapBooking(true)}
              className={`btn ${useMapBooking ? 'btn-primary' : 'btn-secondary'}`}
              style={{ fontSize: '0.9rem', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Map size={16} />
              <span>Map View</span>
            </button>
          </div>
        )}
      </div>

      <div className="booking-form">
        {/* Location Inputs */}
        <div className="form-group">
          <label className="input-label">Pickup Location</label>
          <input
            type="text"
            className="input"
            placeholder="Enter pickup location"
            value={pickupLocation}
            onChange={(e) => handleLocationChange('pickup', e.target.value)}
            style={{ fontSize: settings.largeText ? '1.1em' : '1em' }}
          />
        </div>

        <div className="form-group">
          <label className="input-label">Drop-off Location</label>
          <input
            type="text"
            className="input"
            placeholder="Enter drop-off location"
            value={dropoffLocation}
            onChange={(e) => handleLocationChange('dropoff', e.target.value)}
            style={{ fontSize: settings.largeText ? '1.1em' : '1em' }}
          />
        </div>

        {/* Ride Type Selection */}
        <div className="form-group">
          <label className="input-label">Ride Type</label>
          <div className="grid grid-3" style={{ gap: '1rem' }}>
            {rideTypes.map((rideType) => {
              const Icon = rideType.icon;
              return (
                <div
                  key={rideType.id}
                  className={`ride-type-option ${selectedRideType === rideType.id ? 'selected' : ''}`}
                  onClick={() => handleRideTypeChange(rideType.id)}
                  style={{
                    padding: '1rem',
                    border: selectedRideType === rideType.id ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                    borderRadius: 'var(--border-radius)',
                    cursor: 'pointer',
                    transition: 'var(--transition)',
                    background: selectedRideType === rideType.id ? 'var(--bg-secondary)' : 'var(--bg-color)',
                    textAlign: 'center'
                  }}
                >
                  <Icon size={24} style={{ marginBottom: '0.5rem', color: 'var(--primary-color)' }} />
                  <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>{rideType.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{rideType.price}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Payment Method */}
        <div className="form-group">
          <label className="input-label">Payment Method</label>
          <div className="grid grid-3" style={{ gap: '1rem' }}>
            {paymentMethods.map((method) => {
              const Icon = method.icon;
              return (
                <div
                  key={method.id}
                  className={`payment-option ${paymentMethod === method.id ? 'selected' : ''}`}
                  onClick={() => handlePaymentMethodChange(method.id)}
                  style={{
                    padding: '1rem',
                    border: paymentMethod === method.id ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                    borderRadius: 'var(--border-radius)',
                    cursor: 'pointer',
                    transition: 'var(--transition)',
                    background: paymentMethod === method.id ? 'var(--bg-secondary)' : 'var(--bg-color)',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <Icon size={20} style={{ color: 'var(--primary-color)' }} />
                  <span style={{ fontWeight: '600' }}>{method.name}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Accessibility Features */}
        <div className="form-group">
          <label className="input-label">Accessibility Features</label>
          <div className="accessibility-options" style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
            {Object.entries(accessibilityFeatures).map(([feature, enabled]) => (
              <label
                key={feature}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  cursor: 'pointer',
                  padding: '0.5rem 1rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--border-radius)',
                  background: enabled ? 'var(--primary-color)' : 'var(--bg-color)',
                  color: enabled ? 'white' : 'var(--text-color)',
                  transition: 'var(--transition)'
                }}
              >
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={() => handleAccessibilityToggle(feature)}
                  style={{ margin: 0 }}
                />
                <span style={{ textTransform: 'capitalize', fontSize: '0.9rem' }}>
                  {feature.replace(/([A-Z])/g, ' $1').trim()}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Book Ride Button */}
        <button
          className="btn btn-large"
          onClick={handleBookRide}
          disabled={!pickupLocation || !dropoffLocation}
          style={{
            width: '100%',
            marginTop: '1rem',
            fontSize: settings.largeText ? '1.2em' : '1em',
            padding: settings.largeText ? '1.2rem 2rem' : '1rem 1.5rem'
          }}
        >
          <Car size={20} />
          Book Ride Now
        </button>
      </div>
    </div>
  );
};

export default RideBooking;
