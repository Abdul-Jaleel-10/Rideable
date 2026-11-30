import React from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useI18n } from '../contexts/I18nContext';

interface RideType {
  id: string;
  name: string;
  icon: React.ComponentType<any>;
  description: string;
  price: string;
  estimatedTime: string;
  features: string[];
}

interface RideCardProps {
  rideType: RideType;
  onSelect: () => void;
}

const RideCard: React.FC<RideCardProps> = ({ rideType, onSelect }) => {
  const { settings, triggerHaptic, speak } = useAccessibility();
  const { t } = useI18n();
  const Icon = rideType.icon;

  const handleClick = () => {
    triggerHaptic('medium');
    if (settings.voiceCommands) {
      speak(`Selected ${rideType.name}. ${rideType.description}. Price: ${rideType.price}`);
    }
    onSelect();
  };

  return (
    <div 
      className="card ride-card"
      style={{
        cursor: 'pointer',
        transition: 'var(--transition)',
        border: '2px solid var(--border-color)'
      }}
      onClick={handleClick}
      onMouseEnter={() => triggerHaptic('light')}
    >
      <div className="ride-header" style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
        <div className="ride-icon" style={{
          background: 'var(--primary-color)',
          color: 'white',
          padding: '1rem',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Icon size={24} />
        </div>
        <div>
          <h3 style={{ margin: 0, color: 'var(--text-color)' }}>{rideType.name}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {rideType.description}
          </p>
        </div>
      </div>

      <div className="ride-details" style={{ marginBottom: '1rem' }}>
        <div className="detail-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <span style={{ color: 'var(--text-secondary)' }}>{t('ride.price')}:</span>
          <span style={{ fontWeight: '600', color: 'var(--success-color)' }}>{rideType.price}</span>
        </div>
        <div className="detail-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <span style={{ color: 'var(--text-secondary)' }}>{t('ride.eta')}:</span>
          <span style={{ fontWeight: '600' }}>{rideType.estimatedTime}</span>
        </div>
      </div>

      <div className="ride-features">
        <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--text-color)' }}>
          {t('ride.features')}:
        </h4>
        <ul style={{ 
          listStyle: 'none', 
          padding: 0, 
          margin: 0,
          fontSize: '0.8rem',
          color: 'var(--text-secondary)'
        }}>
          {rideType.features.map((feature, index) => (
            <li key={index} style={{ 
              marginBottom: '0.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <span style={{ color: 'var(--success-color)' }}>✓</span>
              {feature}
            </li>
          ))}
        </ul>
      </div>

      <button 
        className="btn"
        style={{ 
          width: '100%', 
          marginTop: '1rem',
          background: 'var(--primary-color)',
          color: 'white'
        }}
        onClick={(e) => {
          e.stopPropagation();
          handleClick();
        }}
      >
        {t('ride.select').replace('{name}', rideType.name)}
      </button>
    </div>
  );
};

export default RideCard;
