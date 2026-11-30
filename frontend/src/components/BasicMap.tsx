import React, { useEffect, useRef, useState } from 'react';

interface BasicMapProps {
  center?: { lat: number; lng: number };
  zoom?: number;
  style?: React.CSSProperties;
}

const BasicMap: React.FC<BasicMapProps> = ({ 
  center = { lat: 28.6139, lng: 77.2090 }, 
  zoom = 10,
  style = { height: '400px', width: '100%' }
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<string>('Initializing...');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
    
    if (!apiKey) {
      setStatus('❌ API Key Missing');
      setError('Google Maps API key not found in environment variables');
      return;
    }

    setStatus('🔄 Loading Google Maps...');

    const initializeMap = () => {
      if (mapRef.current && window.google && window.google.maps) {
        try {
          new window.google.maps.Map(mapRef.current, {
            center,
            zoom,
            disableDefaultUI: false,
            zoomControl: true,
            mapTypeControl: true,
            scaleControl: true,
            streetViewControl: true,
            rotateControl: true,
            fullscreenControl: true
          });
          setStatus('✅ Map Loaded Successfully');
          setError('');
        } catch (err) {
          console.error('Map initialization error:', err);
          setStatus('❌ Map Initialization Failed');
          setError(err instanceof Error ? err.message : 'Unknown error');
        }
      } else {
        setStatus('❌ Google Maps Not Available');
        setError('Google Maps API not loaded or not available');
      }
    };

    // Check if Google Maps is already loaded
    if (window.google && window.google.maps) {
      initializeMap();
      return;
    }

    // Load Google Maps script
    const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
    if (existingScript) {
      // Script already exists, wait for it to load
      if (window.google && window.google.maps) {
        initializeMap();
      } else {
        existingScript.addEventListener('load', initializeMap);
      }
      return;
    }

    // Create and load new script
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&v=weekly`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      console.log('Google Maps script loaded');
      initializeMap();
    };

    script.onerror = (error) => {
      console.error('Failed to load Google Maps script:', error);
      setStatus('❌ Script Load Failed');
      setError('Failed to load Google Maps JavaScript API');
    };

    document.head.appendChild(script);

    // Cleanup function
    return () => {
      // Don't remove script on cleanup as it might be used by other components
    };
  }, [center.lat, center.lng, zoom]);

  return (
    <div style={{ position: 'relative', ...style }}>
      <div 
        ref={mapRef} 
        style={{ 
          width: '100%', 
          height: '100%',
          backgroundColor: '#f0f0f0',
          borderRadius: '8px'
        }} 
      />
      
      {/* Status overlay */}
      <div style={{
        position: 'absolute',
        top: '10px',
        left: '10px',
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        padding: '0.5rem',
        borderRadius: '4px',
        fontSize: '0.8rem',
        fontWeight: 'bold',
        color: status.includes('✅') ? 'green' : status.includes('❌') ? 'red' : 'orange',
        zIndex: 1000
      }}>
        {status}
      </div>

      {/* Error message */}
      {error && (
        <div style={{
          position: 'absolute',
          bottom: '10px',
          left: '10px',
          right: '10px',
          backgroundColor: 'rgba(255, 0, 0, 0.1)',
          border: '1px solid red',
          padding: '0.5rem',
          borderRadius: '4px',
          fontSize: '0.8rem',
          color: 'red',
          zIndex: 1000
        }}>
          <strong>Error:</strong> {error}
        </div>
      )}
    </div>
  );
};

export default BasicMap;
