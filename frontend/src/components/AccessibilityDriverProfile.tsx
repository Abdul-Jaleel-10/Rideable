import React, { useState } from 'react';
import { useAccessibilityEnhanced } from '../contexts/AccessibilityEnhancedContext';
import { Star, Check, X, Eye, Camera, Maximize } from 'lucide-react';

interface AccessibilityDriverProfileProps {
  driver: any;
  onSelect: (driver: any) => void;
  userNeeds: string[];
}

const AccessibilityDriverProfile: React.FC<AccessibilityDriverProfileProps> = ({ 
  driver, 
  onSelect, 
  userNeeds 
}) => {
  const [showInteriorView, setShowInteriorView] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const getFeatureIcon = (featureId: string) => {
    const icons: { [key: string]: string } = {
      wheelchair_ramp: '♿',
      extra_space: '📏',
      swivel_seat: '🔄',
      guide_dog_access: '🐕‍🦺',
      hearing_loop: '🔊',
      braille_signage: '⠃',
      low_floor_entry: '📐',
      hand_controls: '✋',
      visual_alerts: '💡',
      audio_announcements: '📢'
    };
    return icons[featureId] || '✓';
  };

  const getFeatureName = (featureId: string) => {
    const names: { [key: string]: string } = {
      wheelchair_ramp: 'Wheelchair Ramp',
      extra_space: 'Extra Space',
      swivel_seat: 'Swivel Seat',
      guide_dog_access: 'Guide Dog Access',
      hearing_loop: 'Hearing Loop',
      braille_signage: 'Braille Signage',
      low_floor_entry: 'Low Floor Entry',
      hand_controls: 'Hand Controls',
      visual_alerts: 'Visual Alerts',
      audio_announcements: 'Audio Announcements'
    };
    return names[featureId] || featureId;
  };

  const checkFeatureCompatibility = (featureId: string): boolean => {
    const vehicle = driver.vehicle.accessibility;
    switch (featureId) {
      case 'wheelchair_ramp': return vehicle.wheelchairRamp;
      case 'extra_space': return vehicle.extraSpace;
      case 'swivel_seat': return vehicle.swivelSeat;
      case 'guide_dog_access': return vehicle.guideDogAccess;
      case 'hearing_loop': return vehicle.hearingLoop;
      case 'braille_signage': return vehicle.brailleSignage;
      case 'low_floor_entry': return vehicle.lowFloorEntry;
      case 'hand_controls': return vehicle.handControls;
      case 'visual_alerts': return vehicle.visualAlerts;
      case 'audio_announcements': return vehicle.audioAnnouncements;
      default: return false;
    }
  };

  const compatibilityScore = userNeeds.reduce((score, need) => {
    return score + (checkFeatureCompatibility(need) ? 1 : 0);
  }, 0);

  const compatibilityPercentage = userNeeds.length > 0 ? (compatibilityScore / userNeeds.length) * 100 : 100;

  const getVehicleInteriorImages = (vehicleType: string) => {
    const imageData = [
      {
        title: 'Main Cabin',
        icon: '🚗',
        gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        description: 'Spacious interior with accessibility features'
      },
      {
        title: 'Wheelchair Area',
        icon: '♿',
        gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        description: 'Dedicated wheelchair accessible space'
      },
      {
        title: 'Safety Features',
        icon: '🛡️',
        gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        description: 'Safety equipment and emergency features'
      },
      {
        title: 'Seating Layout',
        icon: '💺',
        gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
        description: 'Flexible seating configuration'
      },
      {
        title: 'Entry/Exit',
        icon: '🚪',
        gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
        description: 'Low-floor entry and ramp system'
      },
      {
        title: 'Controls & Tech',
        icon: '📱',
        gradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
        description: 'Accessibility controls and communication'
      }
    ];

    return imageData;
  };

  return (
    <div className="accessibility-driver-profile card glass-effect" style={{ 
      padding: '1.5rem',
      border: compatibilityPercentage === 100 ? '2px solid var(--success-color)' : '1px solid var(--border-color)',
      position: 'relative'
    }}>
      {/* Compatibility Badge */}
      <div style={{
        position: 'absolute',
        top: '1rem',
        right: '1rem',
        background: compatibilityPercentage === 100 ? 'var(--success-color)' : 
                   compatibilityPercentage >= 70 ? 'var(--warning-color)' : 'var(--error-color)',
        color: 'white',
        padding: '0.25rem 0.75rem',
        borderRadius: '20px',
        fontSize: '0.8rem',
        fontWeight: '600'
      }}>
        {Math.round(compatibilityPercentage)}% Match
      </div>

      {/* Driver Info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{
          width: '60px',
          height: '60px',
          background: 'var(--gradient-primary)',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.5rem'
        }}>
          👨‍💼
        </div>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: '0 0 0.25rem 0' }}>{driver.name}</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            <Star size={16} style={{ color: 'var(--warning-color)' }} />
            <span>{driver.rating} ({Math.floor(Math.random() * 200 + 50)} rides)</span>
            {driver.accessibilityTraining && (
              <span style={{
                background: 'var(--success-color)',
                color: 'white',
                padding: '0.125rem 0.5rem',
                borderRadius: '12px',
                fontSize: '0.7rem',
                marginLeft: '0.5rem'
              }}>
                ♿ Certified
              </span>
            )}
          </div>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {driver.vehicle.make} {driver.vehicle.model} • {driver.vehicle.licensePlate}
          </p>
        </div>
      </div>

      {/* Accessibility Features Grid */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h4 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Accessibility Features</h4>
        <div className="features-grid" style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
          gap: '0.5rem' 
        }}>
          {Object.entries(driver.vehicle.accessibility).map(([feature, available]) => (
            <div
              key={feature}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem',
                background: available ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                borderRadius: '6px',
                fontSize: '0.85rem'
              }}
            >
              {available ? (
                <Check size={16} style={{ color: 'var(--success-color)' }} />
              ) : (
                <X size={16} style={{ color: 'var(--error-color)' }} />
              )}
              <span style={{ color: available ? 'var(--success-color)' : 'var(--error-color)' }}>
                {getFeatureIcon(feature)} {getFeatureName(feature)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Vehicle Interior Preview */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h4 style={{ margin: 0, fontSize: '1rem' }}>Vehicle Interior</h4>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => setShowInteriorView(true)}
              className="btn btn-secondary"
              style={{ 
                padding: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '0.8rem'
              }}
            >
              <Eye size={14} />
              View Interior
            </button>
            {driver.vehicle.ar360View && (
              <button
                className="btn btn-primary"
                style={{ 
                  padding: '0.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontSize: '0.8rem'
                }}
              >
                <Maximize size={14} />
                360° AR View
              </button>
            )}
          </div>
        </div>

        {/* Image Preview */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', 
          gap: '0.5rem' 
        }}>
          {getVehicleInteriorImages(driver.vehicle.type).slice(0, 3).map((imageData, index: number) => (
            <div
              key={index}
              onClick={() => {
                setCurrentImageIndex(index);
                setShowInteriorView(true);
              }}
              style={{
                aspectRatio: '16/9',
                background: imageData.gradient,
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                border: '2px solid var(--border-color)',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
              }}
            >
              <div style={{
                fontSize: '2rem',
                marginBottom: '0.5rem'
              }}>
                {imageData.icon}
              </div>
              <div style={{
                position: 'absolute',
                bottom: '4px',
                left: '4px',
                right: '4px',
                background: 'rgba(0, 0, 0, 0.8)',
                color: 'white',
                padding: '4px 8px',
                borderRadius: '4px',
                fontSize: '0.7rem',
                textAlign: 'center',
                fontWeight: '600'
              }}>
                {imageData.title}
              </div>
              <div style={{
                position: 'absolute',
                top: '4px',
                right: '4px',
                background: 'rgba(255, 255, 255, 0.9)',
                borderRadius: '50%',
                width: '24px',
                height: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Eye size={12} style={{ color: 'var(--primary-color)' }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Languages */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h4 style={{ marginBottom: '0.5rem', fontSize: '1rem' }}>Languages</h4>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {driver.languages.map((lang: string) => (
            <span
              key={lang}
              style={{
                background: 'var(--bg-secondary)',
                padding: '0.25rem 0.75rem',
                borderRadius: '12px',
                fontSize: '0.8rem',
                border: '1px solid var(--border-color)'
              }}
            >
              {lang}
            </span>
          ))}
        </div>
      </div>

      {/* Action Button */}
      <button
        onClick={() => onSelect(driver)}
        className={`btn ${compatibilityPercentage === 100 ? 'btn-success' : 'btn-primary'}`}
        style={{
          width: '100%',
          padding: '1rem',
          fontSize: '1rem',
          fontWeight: '600',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem'
        }}
      >
        {compatibilityPercentage === 100 ? '✓ Perfect Match' : 'Select Driver'}
        <span style={{ fontSize: '0.9rem', opacity: 0.8 }}>
          ({Math.round(compatibilityPercentage)}% compatible)
        </span>
      </button>

      {/* Interior View Modal */}
      {showInteriorView && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.9)',
          zIndex: 2000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem'
        }}>
          <div style={{
            background: 'white',
            borderRadius: 'var(--border-radius-lg)',
            padding: '2rem',
            maxWidth: '800px',
            maxHeight: '80vh',
            overflow: 'auto',
            position: 'relative'
          }}>
            <button
              onClick={() => setShowInteriorView(false)}
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                background: 'none',
                border: 'none',
                fontSize: '1.5rem',
                cursor: 'pointer',
                color: 'var(--text-secondary)'
              }}
            >
              ×
            </button>

            <h3 style={{ marginBottom: '1.5rem' }}>
              {driver.vehicle.make} {driver.vehicle.model} - Interior View
            </h3>

            <div style={{
              aspectRatio: '16/9',
              background: getVehicleInteriorImages(driver.vehicle.type)[currentImageIndex]?.gradient || 'linear-gradient(45deg, #f0f0f0, #e0e0e0)',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div style={{ textAlign: 'center', color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>
                  {getVehicleInteriorImages(driver.vehicle.type)[currentImageIndex]?.icon || '🚗'}
                </div>
                <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1.5rem' }}>
                  {getVehicleInteriorImages(driver.vehicle.type)[currentImageIndex]?.title || '360° Interior View'}
                </h4>
                <p style={{ fontSize: '1rem', margin: 0, opacity: 0.9 }}>
                  {getVehicleInteriorImages(driver.vehicle.type)[currentImageIndex]?.description || 'Interactive view showing accessibility features'}
                </p>
              </div>
              
              {/* Accessibility Feature Indicators */}
              <div style={{
                position: 'absolute',
                top: '1rem',
                left: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem'
              }}>
                {Object.entries(driver.vehicle.accessibility)
                  .filter(([_, available]) => available)
                  .slice(0, 3)
                  .map(([feature, _]) => (
                    <div
                      key={feature}
                      style={{
                        background: 'rgba(255, 255, 255, 0.9)',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '12px',
                        fontSize: '0.7rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        color: 'var(--text-color)'
                      }}
                    >
                      <span>{getFeatureIcon(feature)}</span>
                      <span>{getFeatureName(feature)}</span>
                    </div>
                  ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
              {getVehicleInteriorImages(driver.vehicle.type).map((imageData, index: number) => (
                <button
                  key={index}
                  onClick={() => setCurrentImageIndex(index)}
                  className={`btn ${currentImageIndex === index ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ 
                    padding: '0.5rem 1rem', 
                    fontSize: '0.8rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <span>{imageData.icon}</span>
                  {imageData.title}
                </button>
              ))}
            </div>

            <div style={{
              background: 'var(--bg-secondary)',
              padding: '1rem',
              borderRadius: '6px'
            }}>
              <h4 style={{ marginBottom: '0.5rem' }}>Accessibility Features in This View:</h4>
              <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
                <li>Wheelchair ramp location and operation</li>
                <li>Extra space dimensions and layout</li>
                <li>Seat configuration and swivel mechanism</li>
                <li>Safety equipment and grab bars</li>
                <li>Communication devices and alerts</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccessibilityDriverProfile;
