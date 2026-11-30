import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';

interface LocationSearchProps {
  placeholder?: string;
  onLocationSelect: (location: {
    address: string;
    coordinates: google.maps.LatLngLiteral;
    placeId?: string;
  }) => void;
  value?: string;
  className?: string;
  disabled?: boolean;
}

const LocationSearch: React.FC<LocationSearchProps> = ({
  placeholder = 'Enter location',
  onLocationSelect,
  value = '',
  className = '',
  disabled = false,
}) => {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputValue, setInputValue] = useState(value);
  const [isLoading, setIsLoading] = useState(false);
  const [geoWarning, setGeoWarning] = useState<string | null>(null);

  useEffect(() => {
    if (inputRef.current && window.google && window.google.maps && window.google.maps.places) {
      const autocompleteService = new google.maps.places.Autocomplete(inputRef.current, {
        types: ['establishment', 'geocode'],
        componentRestrictions: { country: 'in' },
        fields: ['place_id', 'geometry', 'name', 'formatted_address'],
      });

      const handlePlaceChanged = () => {
        const place = autocompleteService.getPlace();
        if (place.geometry && place.geometry.location) {
          const location = {
            address: place.formatted_address || place.name || '',
            coordinates: {
              lat: place.geometry.location.lat(),
              lng: place.geometry.location.lng(),
            },
            placeId: place.place_id,
          };
          setInputValue(location.address);
          setGeoWarning(null);
          setTimeout(() => {
            onLocationSelect(location);
          }, 50);
        }
      };

      autocompleteService.addListener('place_changed', handlePlaceChanged);
      return () => {
        google.maps.event.clearInstanceListeners(autocompleteService);
      };
    }
  }, [onLocationSelect]);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  const handleCurrentLocation = () => {
    setGeoWarning(null);
    if (!navigator.geolocation) {
      setGeoWarning('Geolocation is not supported. Click the map or search an address.');
      return;
    }

    setIsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };

        if (window.google?.maps?.Geocoder) {
          const geocoder = new google.maps.Geocoder();
          geocoder.geocode({ location: coords }, (results, status) => {
            setIsLoading(false);
            const address =
              status === 'OK' && results && results[0]
                ? results[0].formatted_address
                : `Current Location (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`;
            const location = {
              address,
              coordinates: coords,
              placeId: results?.[0]?.place_id,
            };
            setInputValue(location.address);
            onLocationSelect(location);
          });
        } else {
          setIsLoading(false);
          const address = `Current Location (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`;
          setInputValue(address);
          onLocationSelect({ address, coordinates: coords });
        }
      },
      (error) => {
        setIsLoading(false);
        const reason =
          error.code === error.PERMISSION_DENIED
            ? 'Location permission denied. Type an address or click on the map to pick.'
            : 'Could not detect GPS location. Type an address or click on the map.';
        setGeoWarning(reason);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    );
  };

  const clearInput = () => {
    setInputValue('');
    setGeoWarning(null);
    if (inputRef.current) inputRef.current.focus();
  };

  return (
    <div className={`location-search ${className}`} style={{ position: 'relative' }}>
      <div className="input-wrapper" style={{ position: 'relative' }}>
        <Search
          size={20}
          className="text-secondary"
          style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', zIndex: 1 }}
        />
        <input
          ref={inputRef}
          type="text"
          className="input"
          placeholder={placeholder || t('loc_search.placeholder')}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={disabled}
          style={{ paddingLeft: '45px', paddingRight: inputValue ? '80px' : '45px' }}
        />
        {inputValue && (
          <button
            type="button"
            onClick={clearInput}
            className="text-secondary"
            aria-label="Clear location"
            style={{
              position: 'absolute',
              right: '45px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            <X size={16} />
          </button>
        )}
        <button
          type="button"
          onClick={handleCurrentLocation}
          disabled={isLoading || disabled}
          className="text-primary"
          style={{
            position: 'absolute',
            right: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '4px',
          }}
          title={t('loc_search.use_current')}
        >
          {isLoading ? <div className="loading" style={{ width: '16px', height: '16px' }} /> : <MapPin size={16} />}
        </button>
      </div>
      {geoWarning && (
        <div style={{ marginTop: '0.35rem', fontSize: '0.8rem', color: 'var(--warning-color)' }}>{geoWarning}</div>
      )}
    </div>
  );
};

export default LocationSearch;
