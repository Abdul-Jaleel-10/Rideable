import React, { useState, useEffect } from 'react';
import { useAccessibilityEnhanced } from '../contexts/AccessibilityEnhancedContext';
import { useVoice } from '../contexts/VoiceContext';
import { Phone, MessageSquare, Mic, Wifi, WifiOff, Clock, MapPin, Trash2, PhoneCall } from 'lucide-react';

interface OfflineBookingProps {
  onBookingComplete: (bookingId: string) => void;
}

const OfflineBookingSystem: React.FC<OfflineBookingProps> = ({ onBookingComplete }) => {
  const { bookOffline, getBestBookingTime } = useAccessibilityEnhanced();
  const { speak, currentLanguage } = useVoice();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [selectedMethod, setSelectedMethod] = useState<'sms' | 'call' | 'ivr' | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [pickupLocation, setPickupLocation] = useState('');
  const [destination, setDestination] = useState('');
  const [bestBookingTime, setBestBookingTime] = useState<string>('');
  const [isBooking, setIsBooking] = useState(false);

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
    const loadBestTime = async () => {
      try {
        const time = await getBestBookingTime();
        setBestBookingTime(time);
      } catch (error) {
        console.error('Error getting best booking time:', error);
      }
    };
    loadBestTime();
  }, [getBestBookingTime]);

  const handleOfflineBooking = async () => {
    if (!selectedMethod || !phoneNumber || !pickupLocation || !destination) {
      speak('Please fill in all required fields');
      return;
    }

    setIsBooking(true);
    
    try {
      const bookingDetails = {
        phoneNumber,
        pickupLocation,
        destination,
        language: currentLanguage,
        timestamp: new Date().toISOString(),
        preferredTime: bestBookingTime
      };

      const bookingId = await bookOffline(selectedMethod, bookingDetails);
      
      speak(`Booking confirmed via ${selectedMethod}. Your booking ID is ${bookingId}`);
      onBookingComplete(bookingId);
    } catch (error) {
      speak('Booking failed. Please try again.');
      console.error('Offline booking error:', error);
    } finally {
      setIsBooking(false);
    }
  };

  const getMethodInstructions = (method: string) => {
    const instructions = {
      sms: {
        title: 'SMS Booking',
        description: 'Send a text message with your ride details',
        steps: [
          'We will send you an SMS with booking confirmation',
          'Reply with your pickup location',
          'Reply with your destination',
          'Receive driver details via SMS'
        ],
        number: '+91-80-RIDEABLE (743-3225)'
      },
      call: {
        title: 'Missed Call Booking',
        description: 'Give a missed call to book instantly',
        steps: [
          'Give a missed call to our booking number',
          'We will call you back within 2 minutes',
          'Provide your pickup and destination',
          'Receive booking confirmation'
        ],
        number: '+91-80-RIDEABLE (743-3225)'
      },
      ivr: {
        title: 'IVR Voice System',
        description: 'Interactive voice response system',
        steps: [
          'Call our IVR system',
          'Follow voice prompts in your language',
          'Speak your pickup and destination',
          'Confirm booking with voice commands'
        ],
        number: '+91-80-RIDEABLE (743-3225)'
      }
    };
    return instructions[method as keyof typeof instructions];
  };

  return (
    <div className="offline-booking-system card glass-effect" style={{ padding: '2rem' }}>
      <div className="header" style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginBottom: '1rem' }}>
          {isOnline ? (
            <Wifi size={24} style={{ color: 'var(--success-color)' }} />
          ) : (
            <WifiOff size={24} style={{ color: 'var(--error-color)' }} />
          )}
          <h2 style={{ margin: 0 }}>
            {isOnline ? 'Smart Booking Options' : 'Offline Booking Available'}
          </h2>
        </div>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
          Book rides even without internet or smartphone
        </p>
      </div>

      {/* Best Booking Time Recommendation */}
      {bestBookingTime && (
        <div className="recommendation-banner" style={{
          background: 'var(--gradient-success)',
          color: 'white',
          padding: '1rem',
          borderRadius: 'var(--border-radius)',
          marginBottom: '2rem',
          textAlign: 'center'
        }}>
          <Clock size={20} style={{ marginRight: '0.5rem' }} />
          <strong>Best time to book: {bestBookingTime}</strong>
          <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem', opacity: 0.9 }}>
            Based on traffic and weather predictions
          </p>
        </div>
      )}

      {/* Booking Method Selection */}
      <div className="booking-methods" style={{ marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Choose Booking Method</h3>
        <div className="method-grid grid grid-3" style={{ gap: '1rem' }}>
          <button
            onClick={() => setSelectedMethod('sms')}
            className={`method-card btn ${selectedMethod === 'sms' ? 'btn-primary' : 'btn-secondary'}`}
            style={{
              padding: '1.5rem',
              flexDirection: 'column',
              gap: '0.75rem',
              minHeight: '120px',
              textAlign: 'center'
            }}
          >
            <MessageSquare size={32} />
            <div>
              <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>SMS</div>
              <div style={{ fontSize: '0.8rem', opacity: 0.8 }}>Text Message</div>
            </div>
          </button>

          <button
            onClick={() => setSelectedMethod('call')}
            className={`method-card btn ${selectedMethod === 'call' ? 'btn-primary' : 'btn-secondary'}`}
            style={{
              padding: '1.5rem',
              flexDirection: 'column',
              gap: '0.75rem',
              minHeight: '120px',
              textAlign: 'center'
            }}
          >
            <Phone size={32} />
            <div>
              <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>Missed Call</div>
              <div style={{ fontSize: '0.8rem', opacity: 0.8 }}>Call Back</div>
            </div>
          </button>

          <button
            onClick={() => setSelectedMethod('ivr')}
            className={`method-card btn ${selectedMethod === 'ivr' ? 'btn-primary' : 'btn-secondary'}`}
            style={{
              padding: '1.5rem',
              flexDirection: 'column',
              gap: '0.75rem',
              minHeight: '120px',
              textAlign: 'center'
            }}
          >
            <Mic size={32} />
            <div>
              <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>IVR</div>
              <div style={{ fontSize: '0.8rem', opacity: 0.8 }}>Voice System</div>
            </div>
          </button>
        </div>
      </div>

      {/* Method Instructions */}
      {selectedMethod && (
        <div className="method-instructions card" style={{ 
          background: 'var(--bg-secondary)', 
          padding: '1.5rem', 
          marginBottom: '2rem',
          border: '1px solid var(--border-color)'
        }}>
          {(() => {
            const instructions = getMethodInstructions(selectedMethod);
            return (
              <div>
                <h4 style={{ marginBottom: '1rem', color: 'var(--primary-color)' }}>
                  {instructions.title}
                </h4>
                <p style={{ marginBottom: '1rem' }}>{instructions.description}</p>
                
                <div style={{ 
                  background: 'var(--primary-color)', 
                  color: 'white', 
                  padding: '1rem', 
                  borderRadius: 'var(--border-radius)',
                  textAlign: 'center',
                  marginBottom: '1rem',
                  fontSize: '1.2rem',
                  fontWeight: '600'
                }}>
                  📞 {instructions.number}
                </div>

                <div>
                  <strong>How it works:</strong>
                  <ol style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                    {instructions.steps.map((step, index) => (
                      <li key={index} style={{ marginBottom: '0.5rem' }}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Booking Form */}
      <div className="booking-form" style={{ marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Ride Details</h3>
        
        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
            Phone Number *
          </label>
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="+91 98765 43210"
            className="form-control"
            style={{ width: '100%' }}
          />
        </div>

        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
            <MapPin size={16} style={{ marginRight: '0.5rem' }} />
            Pickup Location *
          </label>
          <input
            type="text"
            value={pickupLocation}
            onChange={(e) => setPickupLocation(e.target.value)}
            placeholder="Enter pickup address or landmark"
            className="form-control"
            style={{ width: '100%' }}
          />
        </div>

        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
            <MapPin size={16} style={{ marginRight: '0.5rem' }} />
            Destination *
          </label>
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Enter destination address or landmark"
            className="form-control"
            style={{ width: '100%' }}
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="action-buttons" style={{ display: 'flex', gap: '1rem' }}>
        <button
          onClick={() => {
            setSelectedMethod(null);
            setPhoneNumber('');
            setPickupLocation('');
            setDestination('');
          }}
          className="btn btn-secondary"
          style={{ flex: 1, padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
        >
          <Trash2 size={16} />
          <span>Clear All</span>
        </button>

        <button
          onClick={handleOfflineBooking}
          disabled={!selectedMethod || !phoneNumber || !pickupLocation || !destination || isBooking}
          className="btn btn-primary"
          style={{ 
            flex: 2, 
            padding: '1rem',
            background: (!selectedMethod || !phoneNumber || !pickupLocation || !destination) 
              ? 'var(--text-muted)' 
              : 'var(--gradient-primary)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
          }}
        >
          {isBooking ? (
            <>
              <div className="loading" style={{ marginRight: '0.5rem' }}></div>
              Booking...
            </>
          ) : (
            <>
              <PhoneCall size={16} />
              <span>{`Book via ${selectedMethod?.toUpperCase() || 'Selected Method'}`}</span>
            </>
          )}
        </button>
      </div>

      {/* Emergency Contact */}
      <div className="emergency-contact" style={{
        marginTop: '2rem',
        padding: '1rem',
        background: 'var(--warning-color)',
        color: 'white',
        borderRadius: 'var(--border-radius)',
        textAlign: 'center'
      }}>
        <strong>Emergency Booking: 108</strong>
        <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem' }}>
          For urgent accessibility needs or emergencies
        </p>
      </div>
    </div>
  );
};

export default OfflineBookingSystem;
