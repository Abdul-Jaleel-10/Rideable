import React, { useEffect, useRef, useState } from 'react';
import { Wrapper, Status } from '@googlemaps/react-wrapper';

interface MapProps {
  center: google.maps.LatLngLiteral;
  zoom: number;
  onMapClick?: (location: google.maps.LatLngLiteral) => void;
  markers?: Array<{
    position: google.maps.LatLngLiteral;
    title?: string;
    icon?: string;
  }>;
  directions?: {
    origin: google.maps.LatLngLiteral;
    destination: google.maps.LatLngLiteral;
    waypoints?: Array<{ location: google.maps.LatLngLiteral; stopover?: boolean }>;
  };
  style?: React.CSSProperties;
}

const Map: React.FC<MapProps> = ({
  center,
  zoom,
  onMapClick,
  markers = [],
  directions,
  style = { height: '400px', width: '100%' },
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const [map, setMap] = useState<google.maps.Map>();
  const [directionsService, setDirectionsService] = useState<google.maps.DirectionsService>();
  const [directionsRenderer, setDirectionsRenderer] = useState<google.maps.DirectionsRenderer>();

  const lightStyles: google.maps.MapTypeStyle[] = [
    { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  ];

  const darkStyles: google.maps.MapTypeStyle[] = [
    { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
    { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
    { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
    { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#263c3f' }] },
    { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#6b9a76' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#38414e' }] },
    { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#212a37' }] },
    { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9ca5b3' }] },
    { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#746855' }] },
    { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#1f2835' }] },
    { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#f3d19c' }] },
    { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#2f3948' }] },
    { featureType: 'transit.station', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17263c' }] },
    { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#515c6d' }] },
    { featureType: 'water', elementType: 'labels.text.stroke', stylers: [{ color: '#17263c' }] },
  ];

  const getTheme = () => document.documentElement.getAttribute('data-theme');
  const getStylesForTheme = (): google.maps.MapTypeStyle[] => {
    const theme = getTheme();
    if (theme === 'dark') return darkStyles;
    return lightStyles;
  };

  useEffect(() => {
    if (ref.current && !map) {
      const newMap = new window.google.maps.Map(ref.current, {
        center,
        zoom,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        styles: getStylesForTheme(),
      });

      setMap(newMap);
      setDirectionsService(new google.maps.DirectionsService());
      setDirectionsRenderer(
        new google.maps.DirectionsRenderer({
          suppressMarkers: true,
          polylineOptions: {
            strokeColor: '#00d4ff',
            strokeWeight: 7,
            strokeOpacity: 0.95,
            geodesic: true,
            icons: [
              {
                icon: {
                  path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                  scale: 3,
                  fillColor: '#00d4ff',
                  fillOpacity: 1,
                  strokeColor: '#ffffff',
                  strokeWeight: 1,
                },
                offset: '50%',
                repeat: '180px',
              },
            ],
          },
        })
      );

      if (onMapClick) {
        newMap.addListener('click', (e: google.maps.MapMouseEvent) => {
          if (e.latLng) {
            onMapClick({
              lat: e.latLng.lat(),
              lng: e.latLng.lng(),
            });
          }
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, map]);

  // React to theme changes dynamically
  useEffect(() => {
    if (!map) return;
    const observer = new MutationObserver(() => {
      map.setOptions({ styles: getStylesForTheme() });
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  // Update map center
  useEffect(() => {
    if (map && center) {
      map.panTo(center);
    }
  }, [map, center]);

  // Update markers cleanly without leaking old markers
  useEffect(() => {
    if (!map) return;

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    markers.forEach((markerData) => {
      if (!markerData.position?.lat || !markerData.position?.lng) return;
      const m = new google.maps.Marker({
        position: markerData.position,
        map,
        title: markerData.title,
        icon: markerData.icon
          ? {
              url: markerData.icon,
              scaledSize: new google.maps.Size(34, 34),
            }
          : undefined,
      });
      markersRef.current.push(m);
    });
  }, [map, markers]);

  // Handle directions (with optional shared ride waypoints)
  useEffect(() => {
    if (map && directionsService && directionsRenderer && directions) {
      directionsRenderer.setMap(map);

      const request: google.maps.DirectionsRequest = {
        origin: directions.origin,
        destination: directions.destination,
        travelMode: google.maps.TravelMode.DRIVING,
        avoidHighways: false,
        avoidTolls: false,
      };

      if (directions.waypoints && directions.waypoints.length > 0) {
        request.waypoints = directions.waypoints.map((wp) => ({
          location: wp.location,
          stopover: wp.stopover ?? true,
        }));
        request.optimizeWaypoints = false;
      }

      directionsService.route(request, (result, status) => {
        if (status === 'OK' && result) {
          directionsRenderer.setDirections(result);
        } else {
          console.error('GoogleMap - Directions failed:', status);
        }
      });
    } else if (map && directionsRenderer && !directions) {
      directionsRenderer.setMap(null);
    }
  }, [map, directionsService, directionsRenderer, directions]);

  return <div ref={ref} style={style} />;
};

const render = (status: Status): React.ReactElement => {
  switch (status) {
    case Status.LOADING:
      return (
        <div
          style={{
            height: '400px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--border-radius)',
          }}
        >
          <div>Loading Google Maps...</div>
        </div>
      );
    case Status.FAILURE:
      return (
        <div
          style={{
            height: '400px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--border-radius)',
            color: 'var(--error-color)',
            flexDirection: 'column',
            textAlign: 'center',
            padding: '2rem',
          }}
        >
          <div>Google Maps unavailable — manual coordinates/route calculation active.</div>
        </div>
      );
    default:
      return (
        <div
          style={{
            height: '400px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--border-radius)',
          }}
        >
          <div>Initializing Maps...</div>
        </div>
      );
  }
};

interface GoogleMapProps extends MapProps {
  apiKey: string;
}

const GoogleMap: React.FC<GoogleMapProps> = ({ apiKey, ...mapProps }) => {
  if (!apiKey) {
    return (
      <div
        style={{
          height: '400px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-secondary)',
          borderRadius: 'var(--border-radius)',
          color: 'var(--error-color)',
        }}
      >
        Google Maps API Key Required
      </div>
    );
  }

  return (
    <Wrapper apiKey={apiKey} render={render} libraries={['places']} version="weekly">
      <Map {...mapProps} />
    </Wrapper>
  );
};

export default GoogleMap;
