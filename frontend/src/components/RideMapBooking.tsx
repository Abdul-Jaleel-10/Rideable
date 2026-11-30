import React, { useState, useEffect } from 'react';
import GoogleMap from './GoogleMap';
import LocationSearch from './LocationSearch';
import VehicleSelector, { FareBreakdown, VehicleOption } from './VehicleSelector';
import SharedRideCard, { SharedRide } from './SharedRideCard';
import {
  MapPin,
  Navigation,
  Clock,
  DollarSign,
  Users,
  Trash2,
  CheckCircle,
  Wallet,
  CreditCard,
  Smartphone,
  Banknote,
  AlertCircle,
} from 'lucide-react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import api from '../services/api';

interface Location {
  address: string;
  coordinates: google.maps.LatLngLiteral;
  placeId?: string;
}

export interface BookedRidePayload {
  rideId?: string;
  pickup: Location;
  destination: Location;
  estimatedDistance: number;
  estimatedDuration: number;
  estimatedFare: number;
  rideType: string;
  vehicleCategory?: string;
  paymentMethod?: string;
  fareBreakdown?: FareBreakdown | null;
  driver?: any;
  ride?: any;
  joinedShared?: boolean;
}

interface RideMapBookingProps {
  onBookRide: (rideData: BookedRidePayload) => void;
  apiKey: string;
}

function haversineKm(a: google.maps.LatLngLiteral, b: google.maps.LatLngLiteral) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

const RideMapBooking: React.FC<RideMapBookingProps> = ({ onBookRide, apiKey }) => {
  const { settings } = useAccessibility();
  const { user } = useAuth();
  const { t } = useI18n();

  const [pickup, setPickup] = useState<Location | null>(null);
  const [destination, setDestination] = useState<Location | null>(null);
  const [mapCenter, setMapCenter] = useState<google.maps.LatLngLiteral>({ lat: 28.6139, lng: 77.209 });
  const [estimatedDistance, setEstimatedDistance] = useState<number>(0);
  const [estimatedDuration, setEstimatedDuration] = useState<number>(0);
  const [estimatedFare, setEstimatedFare] = useState<number>(0);
  const [fareBreakdown, setFareBreakdown] = useState<FareBreakdown | null>(null);

  const [selectedVehicle, setSelectedVehicle] = useState<string>('standard_car');
  const [selectedOption, setSelectedOption] = useState<VehicleOption | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'upi' | 'card' | 'cash'>('wallet');

  const [nearbyDrivers, setNearbyDrivers] = useState<any[]>([]);
  const [compatibleSharedRides, setCompatibleSharedRides] = useState<SharedRide[]>([]);
  const [loadingShared, setLoadingShared] = useState(false);

  const [isCalculating, setIsCalculating] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  // Detect user's current location gracefully on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setMapCenter({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        () => {
          setGeoNotice('Location access declined or unavailable. Search an address or click on the map.');
        },
        { timeout: 8000 }
      );
    }
  }, []);

  // Calculate route distance and duration whenever pickup + destination change
  useEffect(() => {
    if (!pickup || !destination) return;

    const fallbackRoute = () => {
      const dist = Math.max(0.5, haversineKm(pickup.coordinates, destination.coordinates));
      setEstimatedDistance(dist);
      setEstimatedDuration(Math.max(5, Math.round(dist * 2.6)));
    };

    if (window.google?.maps?.DirectionsService) {
      setIsCalculating(true);
      const directionsService = new google.maps.DirectionsService();
      directionsService.route(
        {
          origin: pickup.coordinates,
          destination: destination.coordinates,
          travelMode: google.maps.TravelMode.DRIVING,
          unitSystem: google.maps.UnitSystem.METRIC,
        },
        (result, status) => {
          setIsCalculating(false);
          if (status === 'OK' && result && result.routes[0]?.legs[0]) {
            const leg = result.routes[0].legs[0];
            setEstimatedDistance((leg.distance?.value || 0) / 1000);
            setEstimatedDuration((leg.duration?.value || 0) / 60);
          } else {
            fallbackRoute();
          }
        }
      );
    } else {
      fallbackRoute();
    }
  }, [pickup, destination]);

  // Fetch real nearby available drivers for the selected vehicle category
  useEffect(() => {
    const category = selectedVehicle.includes('auto')
      ? 'auto'
      : selectedVehicle === 'bike_taxi'
        ? 'bike'
        : 'car';
    const baseCoords = pickup?.coordinates || mapCenter;
    api
      .get('/vehicles/available', {
        params: { lat: baseCoords.lat, lng: baseCoords.lng, vehicleCategory: category },
      })
      .then((res) => {
        setNearbyDrivers(res.data?.data || []);
      })
      .catch(() => setNearbyDrivers([]));
  }, [selectedVehicle, pickup, mapCenter]);

  // Query compatible shared rides whenever Shared Car or Shared Auto is chosen with pickup & destination
  const isSharedType = selectedVehicle === 'shared_car' || selectedVehicle === 'shared_auto';
  useEffect(() => {
    if (!isSharedType || !pickup || !destination || !user) {
      setCompatibleSharedRides([]);
      return;
    }

    setLoadingShared(true);
    api
      .get('/rides/shared/available', {
        params: {
          vehicleType: selectedVehicle,
          pickupLat: pickup.coordinates.lat,
          pickupLng: pickup.coordinates.lng,
          destLat: destination.coordinates.lat,
          destLng: destination.coordinates.lng,
        },
      })
      .then((res) => {
        setCompatibleSharedRides(res.data?.data || []);
      })
      .catch(() => setCompatibleSharedRides([]))
      .finally(() => setLoadingShared(false));
  }, [isSharedType, selectedVehicle, pickup, destination, user]);

  const handleMapClick = (location: google.maps.LatLngLiteral) => {
    const applyClick = (address: string, placeId?: string) => {
      const newLoc: Location = { address, coordinates: location, placeId };
      if (!pickup) {
        setPickup(newLoc);
        setMapCenter(location);
      } else {
        setDestination(newLoc);
      }
    };

    if (window.google?.maps?.Geocoder) {
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ location }, (results, status) => {
        if (status === 'OK' && results && results[0]) {
          applyClick(results[0].formatted_address, results[0].place_id);
        } else {
          applyClick(`${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`);
        }
      });
    } else {
      applyClick(`${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`);
    }
  };

  const handleConfirmBooking = async (forceNewShared = false) => {
    if (!pickup || !destination) return;
    setErrorMsg(null);
    setIsBooking(true);

    try {
      const res = await api.post('/rides/book', {
        pickupLocation: { address: pickup.address, coordinates: pickup.coordinates },
        dropoffLocation: { address: destination.address, coordinates: destination.coordinates },
        vehicleType: selectedVehicle,
        distance: estimatedDistance,
        estimatedDuration,
        paymentMethod,
        accessibilityFeatures: {
          wheelchairAccessible: settings.wheelchairAccessible,
          womenOnly: settings.womenOnlyRides,
          largeText: settings.largeText,
          voiceAssistance: settings.voiceCommands,
        },
        forceNew: forceNewShared,
      });

      const payload = res.data?.data;

      // If shared rides matched and user didn't force a new ride, show them!
      if (payload?.type === 'shared_match_found') {
        setCompatibleSharedRides(payload.availableRides || []);
        setIsBooking(false);
        return;
      }

      const bookedRide = payload?.ride;
      onBookRide({
        rideId: bookedRide?.id,
        pickup,
        destination,
        estimatedDistance,
        estimatedDuration,
        estimatedFare: payload?.estimatedFare ?? estimatedFare,
        rideType: selectedVehicle,
        vehicleCategory: bookedRide?.vehicleCategory,
        paymentMethod,
        fareBreakdown: payload?.fareBreakdown ?? fareBreakdown,
        driver: payload?.driver || bookedRide?.driver,
        ride: bookedRide,
      });
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message || err?.response?.data?.errors?.[0]?.msg;
      const networkMsg =
        !err?.response && err?.message
          ? `Cannot reach server (${err.message}). Make sure the backend server is running.`
          : null;
      setErrorMsg(serverMsg || networkMsg || 'Booking failed. Please try again.');
    } finally {
      setIsBooking(false);
    }
  };

  const handleJoinedSharedRide = async (rideId: string) => {
    if (!pickup || !destination) return;
    try {
      const res = await api.get(`/rides/${rideId}`);
      const joinedRide = res.data?.data;
      const myPassenger = joinedRide?.passengers?.find((p: any) => p.userId === user?.id && p.status === 'active');
      onBookRide({
        rideId,
        pickup,
        destination,
        estimatedDistance,
        estimatedDuration,
        estimatedFare: myPassenger?.fare ?? estimatedFare,
        rideType: selectedVehicle,
        vehicleCategory: joinedRide?.vehicleCategory,
        paymentMethod,
        fareBreakdown,
        driver: joinedRide?.driver,
        ride: joinedRide,
        joinedShared: true,
      });
    } catch {
      onBookRide({
        rideId,
        pickup,
        destination,
        estimatedDistance,
        estimatedDuration,
        estimatedFare,
        rideType: selectedVehicle,
        paymentMethod,
        joinedShared: true,
      });
    }
  };

  const clearLocations = () => {
    setPickup(null);
    setDestination(null);
    setEstimatedDistance(0);
    setEstimatedDuration(0);
    setEstimatedFare(0);
    setFareBreakdown(null);
    setCompatibleSharedRides([]);
    setErrorMsg(null);
  };

  const markers: Array<{ position: google.maps.LatLngLiteral; title?: string; icon?: string }> = [];
  if (pickup) {
    markers.push({
      position: pickup.coordinates,
      title: 'Pickup Location',
      icon: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png',
    });
  }
  if (destination) {
    markers.push({
      position: destination.coordinates,
      title: 'Destination',
      icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
    });
  }
  nearbyDrivers.forEach((d, idx) => {
    if (d.currentLocation?.lat && d.currentLocation?.lng) {
      markers.push({
        position: { lat: d.currentLocation.lat, lng: d.currentLocation.lng },
        title: `${d.vehicleDetails?.model || d.vehicleCategory} (${d.estimatedArrivalMin || 3} min)`,
        icon: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
      });
    }
  });

  const paymentMethods: Array<{ id: 'wallet' | 'upi' | 'card' | 'cash'; label: string; icon: any; sub: string }> = [
    { id: 'wallet', label: 'Wallet', icon: Wallet, sub: `₹${(user?.wallet?.balance ?? 0).toFixed(0)} bal` },
    { id: 'upi', label: 'UPI', icon: Smartphone, sub: 'Instant UPI' },
    { id: 'card', label: 'Card', icon: CreditCard, sub: 'Credit / Debit' },
    { id: 'cash', label: 'Cash', icon: Banknote, sub: 'Pay driver' },
  ];

  return (
    <div className="ride-map-booking fade-in" style={{ padding: '0' }}>
      <div className="booking-header mb-4">
        <h2
          className="gradient-text"
          style={{
            fontSize: settings.largeText ? '2.5rem' : '2rem',
            fontWeight: '800',
            marginBottom: '0.5rem',
            textAlign: 'center',
            letterSpacing: '-0.02em',
          }}
        >
          {t('ride_map.title')}
        </h2>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '1.05rem', marginBottom: '1.5rem' }}>
          Choose from Cars, Auto Rickshaws, Shared Rides, or Bike Taxis
        </p>
      </div>

      {geoNotice && (
        <div
          className="card"
          style={{
            marginBottom: '1rem',
            padding: '0.65rem 1rem',
            borderLeft: '4px solid var(--warning-color)',
            fontSize: '0.88rem',
            color: 'var(--text-secondary)',
          }}
        >
          {geoNotice}
        </div>
      )}

      {/* Step 1 & 2: Location Inputs */}
      <div className="card glass-effect slide-up" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: '600', marginBottom: '1rem', color: 'var(--text-color)' }}>
          1. {t('ride_map.trip_details')}
        </h3>
        <div className="location-inputs" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
          <div className="form-group" style={{ minWidth: 0, marginBottom: 0 }}>
            <label className="input-label text-primary" style={{ display: 'flex', alignItems: 'center', fontWeight: 600, marginBottom: '0.5rem' }}>
              <MapPin size={18} style={{ marginRight: '0.5rem', color: 'var(--success-color)' }} />
              {t('ride_map.pickup_label')}
            </label>
            <LocationSearch
              placeholder={t('ride_map.pickup_placeholder')}
              onLocationSelect={(loc) => {
                setPickup(loc);
                setMapCenter(loc.coordinates);
              }}
              value={pickup?.address || ''}
            />
          </div>

          <div className="form-group" style={{ minWidth: 0, marginBottom: 0 }}>
            <label className="input-label text-primary" style={{ display: 'flex', alignItems: 'center', fontWeight: 600, marginBottom: '0.5rem' }}>
              <Navigation size={18} style={{ marginRight: '0.5rem', color: 'var(--error-color)' }} />
              {t('ride_map.destination_label')}
            </label>
            <LocationSearch
              placeholder={t('ride_map.destination_placeholder')}
              onLocationSelect={(loc) => {
                setDestination(loc);
                setMapCenter(loc.coordinates);
              }}
              value={destination?.address || ''}
            />
          </div>
        </div>
        <div style={{ marginTop: '0.5rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          Tip: You can also click directly on the map below to set Pickup and Destination.
        </div>
      </div>

      {/* Step 3: Map */}
      <div className="card glass-effect" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: '0.75rem', textAlign: 'center' }}>
          2. {t('ride_map.map_title')}
        </h3>
        <div className="map-container" style={{ borderRadius: 'var(--border-radius-lg)', overflow: 'hidden', boxShadow: 'var(--shadow-lg)' }}>
          <GoogleMap
            apiKey={apiKey}
            center={mapCenter}
            zoom={13}
            markers={markers}
            onMapClick={handleMapClick}
            directions={
              pickup && destination
                ? { origin: pickup.coordinates, destination: destination.coordinates }
                : undefined
            }
            style={{ height: '360px', width: '100%' }}
          />
        </div>
      </div>

      {/* Step 4: Multi-Vehicle Selection */}
      <div className="card glass-effect scale-in" style={{ marginBottom: '1.5rem' }}>
        <label className="input-label text-primary" style={{ display: 'flex', alignItems: 'center', fontSize: '1.2rem', fontWeight: 600, marginBottom: '1rem' }}>
          <Users size={22} style={{ marginRight: '0.6rem', color: 'var(--primary-color)' }} />
          3. Select Vehicle Category & Option
        </label>
        <VehicleSelector
          selectedVehicle={selectedVehicle}
          onSelect={(id, opt) => {
            setSelectedVehicle(id);
            setSelectedOption(opt);
          }}
          estimatedDistance={estimatedDistance}
          estimatedDuration={estimatedDuration}
          pickupCoordinates={pickup?.coordinates || null}
          onFareCalculated={(fare, breakdown) => {
            setEstimatedFare(fare);
            setFareBreakdown(breakdown);
          }}
        />
      </div>

      {/* Compatible Shared Rides (when Shared Car or Shared Auto selected) */}
      {isSharedType && pickup && destination && (
        <div className="card glass-effect" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>
              🤝 Available {selectedVehicle === 'shared_auto' ? 'Shared Autos' : 'Shared Cars'} Along Your Route
            </h3>
            {compatibleSharedRides.length > 0 && (
              <span style={{ fontSize: '0.85rem', color: 'var(--success-color)', fontWeight: 600 }}>
                {compatibleSharedRides.length} compatible ride(s) found
              </span>
            )}
          </div>

          {loadingShared ? (
            <div style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Searching compatible shared rides...</div>
          ) : compatibleSharedRides.length === 0 ? (
            <div style={{ padding: '0.75rem', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius)', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              No existing shared rides on this corridor right now. Confirm below to start a new shared ride that others along your route can join!
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
              {compatibleSharedRides.map((sr) => (
                <SharedRideCard
                  key={sr.rideId}
                  ride={sr}
                  estimatedFare={sr.estimatedFare ?? estimatedFare}
                  onJoin={handleJoinedSharedRide}
                  pickupLocation={{ address: pickup.address, coordinates: pickup.coordinates }}
                  dropoffLocation={{ address: destination.address, coordinates: destination.coordinates }}
                  paymentMethod={paymentMethod}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Step 5: Route & Fare Breakdown Summary */}
      {pickup && destination && (
        <div className="route-info card glass-effect slide-up" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: settings.largeText ? '1.4rem' : '1.2rem', fontWeight: 700, marginBottom: '1rem' }}>
            4. Route & Fare Breakdown {selectedOption ? `(${selectedOption.label})` : ''}
          </h3>

          {isCalculating ? (
            <div className="flex-center" style={{ padding: '2rem' }}>
              <div className="loading" />
              <span style={{ marginLeft: '0.75rem' }}>{t('ride_map.calculating')}</span>
            </div>
          ) : (
            <>
              <div className="trip-details grid grid-3" style={{ gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: 'var(--border-radius)', textAlign: 'center' }}>
                  <Navigation size={24} style={{ color: 'var(--primary-color)', marginBottom: '0.35rem' }} />
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('ride_map.distance')}</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{estimatedDistance.toFixed(1)} km</div>
                </div>
                <div style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: 'var(--border-radius)', textAlign: 'center' }}>
                  <Clock size={24} style={{ color: 'var(--info-color)', marginBottom: '0.35rem' }} />
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('ride_map.duration')}</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{Math.round(estimatedDuration)} min</div>
                </div>
                <div style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: 'var(--border-radius)', textAlign: 'center' }}>
                  <DollarSign size={24} style={{ color: 'var(--success-color)', marginBottom: '0.35rem' }} />
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('ride_map.estimated_fare')}</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--success-color)' }}>₹{estimatedFare}</div>
                </div>
              </div>

              {fareBreakdown && (
                <div
                  style={{
                    background: 'var(--bg-secondary)',
                    padding: '0.9rem 1rem',
                    borderRadius: 'var(--border-radius)',
                    fontSize: '0.88rem',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '0.5rem',
                  }}
                >
                  <div>Base Fare: <strong>₹{fareBreakdown.base}</strong></div>
                  <div>Distance Fare: <strong>₹{fareBreakdown.distanceFare}</strong></div>
                  <div>Time Fare: <strong>₹{fareBreakdown.timeFare}</strong></div>
                  {fareBreakdown.discountAmount ? (
                    <div style={{ color: 'var(--success-color)' }}>
                      Shared Discount: <strong>-₹{fareBreakdown.discountAmount}</strong>
                    </div>
                  ) : null}
                  {fareBreakdown.minimumFare ? (
                    <div>Min Fare: <strong>₹{fareBreakdown.minimumFare}</strong></div>
                  ) : null}
                  {fareBreakdown.cancellationCharge ? (
                    <div>Cancel Fee: <strong>₹{fareBreakdown.cancellationCharge}</strong></div>
                  ) : null}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Step 6: Payment Method Selector */}
      <div className="card glass-effect" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: '0.75rem' }}>5. Select Payment Method</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem' }}>
          {paymentMethods.map((pm) => {
            const Icon = pm.icon;
            const active = paymentMethod === pm.id;
            return (
              <button
                key={pm.id}
                type="button"
                onClick={() => setPaymentMethod(pm.id)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.75rem',
                  borderRadius: 'var(--border-radius)',
                  border: active ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                  background: active ? 'rgba(99, 102, 241, 0.12)' : 'var(--bg-secondary)',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                <Icon size={20} style={{ color: active ? 'var(--primary-color)' : 'var(--text-secondary)' }} />
                <span>{pm.label}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{pm.sub}</span>
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div
          className="card"
          style={{
            marginBottom: '1rem',
            borderLeft: '4px solid var(--error-color)',
            color: 'var(--error-color)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <AlertCircle size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step 7: Action Buttons */}
      <div className="action-buttons flex gap-3" style={{ marginTop: '1rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={clearLocations}
          className="btn btn-secondary scale-in"
          style={{
            flex: '1',
            minWidth: '140px',
            padding: '1rem 1.25rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          <Trash2 size={18} />
          <span>{t('ride_map.clear_all')}</span>
        </button>

        <button
          type="button"
          onClick={() => handleConfirmBooking(compatibleSharedRides.length > 0)}
          disabled={!pickup || !destination || isCalculating || isBooking}
          className={`btn btn-primary ${!pickup || !destination || isCalculating ? '' : 'pulse'}`}
          style={{
            flex: '2',
            minWidth: '220px',
            padding: '1rem 1.5rem',
            fontWeight: 700,
            background: !pickup || !destination || isCalculating ? 'var(--text-muted)' : 'var(--gradient-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          <CheckCircle size={18} />
          <span>
            {isBooking
              ? 'Confirming...'
              : isSharedType && compatibleSharedRides.length > 0
                ? `Start New Shared Ride - ₹${estimatedFare}`
                : `${t('ride_map.book_ride')} - ₹${estimatedFare}`}
          </span>
        </button>
      </div>
    </div>
  );
};

export default RideMapBooking;
