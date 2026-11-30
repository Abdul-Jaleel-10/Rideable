import React, { useState, useEffect } from 'react';
import { useAccessibilityEnhanced } from '../contexts/AccessibilityEnhancedContext';
import { useVoice } from '../contexts/VoiceContext';
import AccessibilityDriverProfile from './AccessibilityDriverProfile';
import { Filter, Settings, Users, MapPin, Clock, TrendingUp } from 'lucide-react';

interface AccessibilityRideFilterProps {
  onDriverSelect: (driver: any) => void;
  pickupLocation?: any;
  destination?: any;
}

const AccessibilityRideFilter: React.FC<AccessibilityRideFilterProps> = ({ 
  onDriverSelect,
  pickupLocation,
  destination 
}) => {
  const { 
    userAccessibilityNeeds, 
    availableFeatures, 
    compatibleDrivers,
    setUserAccessibilityNeeds,
    findCompatibleDrivers,
    getWeatherForecast,
    getTrafficPrediction,
    getBestBookingTime
  } = useAccessibilityEnhanced();
  
  const { speak } = useVoice();
  const [selectedNeeds, setSelectedNeeds] = useState<string[]>(userAccessibilityNeeds);
  const [filteredDrivers, setFilteredDrivers] = useState(compatibleDrivers);
  const [showFilters, setShowFilters] = useState(false);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [trafficData, setTrafficData] = useState<any>(null);
  const [bestTime, setBestTime] = useState<string>('');
  const [sortBy, setSortBy] = useState<'compatibility' | 'rating' | 'eta'>('compatibility');

  useEffect(() => {
    const drivers = findCompatibleDrivers(selectedNeeds);
    setFilteredDrivers(sortDrivers(drivers, sortBy));
  }, [selectedNeeds, findCompatibleDrivers, sortBy]);

  useEffect(() => {
    loadForecastData();
  }, []);

  const loadForecastData = async () => {
    try {
      const [weather, traffic, time] = await Promise.all([
        getWeatherForecast(),
        getTrafficPrediction(),
        getBestBookingTime()
      ]);
      setWeatherData(weather);
      setTrafficData(traffic);
      setBestTime(time);
    } catch (error) {
      console.error('Error loading forecast data:', error);
    }
  };

  const handleNeedToggle = (needId: string) => {
    const updatedNeeds = selectedNeeds.includes(needId)
      ? selectedNeeds.filter(id => id !== needId)
      : [...selectedNeeds, needId];
    
    setSelectedNeeds(updatedNeeds);
    setUserAccessibilityNeeds(updatedNeeds);
    
    speak(`${selectedNeeds.includes(needId) ? 'Removed' : 'Added'} ${getFeatureName(needId)} filter`);
  };

  const getFeatureName = (featureId: string) => {
    const feature = availableFeatures.find(f => f.id === featureId);
    return feature?.name || featureId;
  };

  const sortDrivers = (drivers: any[], sortType: string) => {
    return [...drivers].sort((a, b) => {
      switch (sortType) {
        case 'compatibility':
          const aScore = calculateCompatibilityScore(a, selectedNeeds);
          const bScore = calculateCompatibilityScore(b, selectedNeeds);
          return bScore - aScore;
        case 'rating':
          return b.rating - a.rating;
        case 'eta':
          // Mock ETA calculation
          return Math.random() - 0.5;
        default:
          return 0;
      }
    });
  };

  const calculateCompatibilityScore = (driver: any, needs: string[]) => {
    if (needs.length === 0) return 100;
    
    const compatibleFeatures = needs.filter(need => {
      const vehicle = driver.vehicle.accessibility;
      switch (need) {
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
    });
    
    return (compatibleFeatures.length / needs.length) * 100;
  };

  const getWeatherIcon = (condition: string) => {
    const icons: { [key: string]: string } = {
      sunny: '☀️',
      partly_cloudy: '⛅',
      cloudy: '☁️',
      light_rain: '🌦️',
      heavy_rain: '🌧️'
    };
    return icons[condition] || '🌤️';
  };

  const getTrafficIcon = (condition: string) => {
    const icons: { [key: string]: string } = {
      light: '🟢',
      moderate: '🟡',
      heavy: '🟠',
      very_heavy: '🔴'
    };
    return icons[condition] || '🟡';
  };

  return (
    <div className="accessibility-ride-filter">
      {/* Forecast Banner */}
      {(weatherData || trafficData || bestTime) && (
        <div className="forecast-banner card glass-effect" style={{ 
          padding: '1rem', 
          marginBottom: '1.5rem',
          background: 'var(--gradient-primary)',
          color: 'white'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
            <TrendingUp size={20} />
            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Smart Booking Insights</h3>
          </div>
          
          <div className="forecast-grid" style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
            gap: '1rem',
            fontSize: '0.9rem'
          }}>
            {weatherData && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.2rem' }}>
                  {getWeatherIcon(weatherData.current.condition)}
                </span>
                <div>
                  <div style={{ fontWeight: '600' }}>Weather</div>
                  <div style={{ opacity: 0.9 }}>{weatherData.current.temperature}°C</div>
                </div>
              </div>
            )}
            
            {trafficData && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.2rem' }}>
                  {getTrafficIcon(trafficData.current_conditions)}
                </span>
                <div>
                  <div style={{ fontWeight: '600' }}>Traffic</div>
                  <div style={{ opacity: 0.9 }}>{trafficData.current_conditions}</div>
                </div>
              </div>
            )}
            
            {bestTime && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Clock size={16} />
                <div>
                  <div style={{ fontWeight: '600' }}>Best Time</div>
                  <div style={{ opacity: 0.9 }}>{bestTime}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Filter Controls */}
      <div className="filter-controls card glass-effect" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={20} />
            Accessibility Filters
          </h3>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="btn btn-secondary"
            style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
          >
            <Settings size={16} style={{ marginRight: '0.5rem' }} />
            {showFilters ? 'Hide' : 'Show'} Filters
          </button>
        </div>

        {showFilters && (
          <div className="filter-options" style={{ marginBottom: '1rem' }}>
            <div className="features-grid" style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
              gap: '0.75rem' 
            }}>
              {availableFeatures.map((feature) => (
                <label
                  key={feature.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.75rem',
                    background: selectedNeeds.includes(feature.id) 
                      ? 'rgba(34, 197, 94, 0.1)' 
                      : 'var(--bg-secondary)',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    border: selectedNeeds.includes(feature.id) 
                      ? '2px solid var(--success-color)' 
                      : '1px solid var(--border-color)',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedNeeds.includes(feature.id)}
                    onChange={() => handleNeedToggle(feature.id)}
                    style={{ margin: 0 }}
                  />
                  <div>
                    <div style={{ 
                      fontWeight: '600', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.5rem',
                      marginBottom: '0.25rem'
                    }}>
                      <span style={{ fontSize: '1.2rem' }}>{feature.icon}</span>
                      {feature.name}
                    </div>
                    <div style={{ 
                      fontSize: '0.8rem', 
                      color: 'var(--text-secondary)',
                      lineHeight: '1.3'
                    }}>
                      {feature.description}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Sort Options */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontWeight: '600' }}>Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="form-control"
            style={{ maxWidth: '200px' }}
          >
            <option value="compatibility">Best Match</option>
            <option value="rating">Highest Rating</option>
            <option value="eta">Fastest ETA</option>
          </select>
        </div>
      </div>

      {/* Results Summary */}
      <div className="results-summary" style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '1rem', 
        marginBottom: '1.5rem',
        padding: '1rem',
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--border-radius)'
      }}>
        <Users size={20} style={{ color: 'var(--primary-color)' }} />
        <div>
          <strong>{filteredDrivers.length} compatible drivers found</strong>
          {selectedNeeds.length > 0 && (
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Filtered by: {selectedNeeds.map(getFeatureName).join(', ')}
            </div>
          )}
        </div>
      </div>

      {/* Driver List */}
      <div className="drivers-list" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {filteredDrivers.length > 0 ? (
          filteredDrivers.map((driver) => (
            <AccessibilityDriverProfile
              key={driver.id}
              driver={driver}
              userNeeds={selectedNeeds}
              onSelect={onDriverSelect}
            />
          ))
        ) : (
          <div className="no-drivers card" style={{ 
            padding: '3rem', 
            textAlign: 'center',
            background: 'var(--bg-secondary)'
          }}>
            <Users size={48} style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }} />
            <h3 style={{ color: 'var(--text-secondary)' }}>No Compatible Drivers Found</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              Try adjusting your accessibility requirements or check back later.
            </p>
            <button
              onClick={() => {
                setSelectedNeeds([]);
                setUserAccessibilityNeeds([]);
              }}
              className="btn btn-primary"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AccessibilityRideFilter;
