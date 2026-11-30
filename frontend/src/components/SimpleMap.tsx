import React, { useEffect, useRef, useState } from 'react';

interface SimpleMapProps {
  center: { lat: number; lng: number };
  zoom: number;
  markers?: Array<{
    position: { lat: number; lng: number };
    title?: string;
  }>;
  style?: React.CSSProperties;
}

const SimpleMap: React.FC<SimpleMapProps> = ({ 
  center, 
  zoom, 
  markers = [], 
  style = { height: '400px', width: '100%' }
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
    
    console.log('SimpleMap - API Key:', apiKey ? 'Present' : 'Missing');
    console.log('SimpleMap - Center:', center);
    
    if (!apiKey) {
      setError('Google Maps API key is missing');
      setLoading(false);
      return;
    }

    const initMap = () => {
      console.log('Initializing map...');
      try {
        if (mapRef.current && window.google) {
          mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
            center,
            zoom,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
          });

          // Add markers
          markers.forEach((marker) => {
            new window.google.maps.Marker({
              position: marker.position,
              map: mapInstanceRef.current,
              title: marker.title,
            });
          });
          
          setLoading(false);
          console.log('Map initialized successfully');
        }
      } catch (err) {
        console.error('Error initializing map:', err);
        setError('Failed to initialize map');
        setLoading(false);
      }
    };

    if (window.google) {
      initMap();
    } else {
      console.log('Loading Google Maps script...');
      // Check if script already exists
      const existingScript = document.querySelector(`script[src*="maps.googleapis.com"]`);
      if (existingScript) {
        existingScript.addEventListener('load', initMap);
        return;
      }

      // Load Google Maps script
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=initGoogleMaps`;
      script.async = true;
      script.defer = true;
      
      // Global callback
      (window as any).initGoogleMaps = () => {
        console.log('Google Maps script loaded');
        initMap();
      };
      
      script.onerror = () => {
        console.error('Failed to load Google Maps script');
        setError('Failed to load Google Maps');
        setLoading(false);
      };
      
      document.head.appendChild(script);
    }
  }, [center, zoom, markers]);

  if (error) {
    return (
      <div style={{
        ...style,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f8f9fa',
        border: '1px solid #dee2e6',
        borderRadius: '8px',
        color: '#dc3545',
        textAlign: 'center',
        padding: '2rem'
      }}>
        <div>
          <h4>Map Error</h4>
          <p>{error}</p>
          <small>Check console for details</small>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{
        ...style,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f8f9fa',
        border: '1px solid #dee2e6',
        borderRadius: '8px'
      }}>
        <div>Loading map...</div>
      </div>
    );
  }

  return <div ref={mapRef} style={style} />;
};

export default SimpleMap;
