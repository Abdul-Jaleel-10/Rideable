import React, { useEffect, useState, useCallback } from 'react';
import { Users, Car, Zap, CheckCircle, Clock } from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';

export interface VehicleOption {
  id: string;
  label: string;
  category: 'car' | 'auto' | 'bike';
  capacity: number;
  baseFare: number;
  perKm: number;
  perMin?: number;
  minimumFare: number;
  isShared: boolean;
  sharedDiscount?: number;
  icon: string;
  description: string;
  cancellationCharge?: number;
}

export interface FareBreakdown {
  base: number;
  distanceFare: number;
  timeFare: number;
  waitingCharge?: number;
  discountAmount?: number;
  minimumFare?: number;
  cancellationCharge?: number;
  sharedDiscount?: number;
  total: number;
  vehicleType: string;
  distanceKm?: number;
  durationMin?: number;
}

interface VehicleSelectorProps {
  selectedVehicle: string;
  onSelect: (vehicleId: string, option: VehicleOption) => void;
  estimatedDistance: number;
  estimatedDuration: number;
  pickupCoordinates?: { lat: number; lng: number } | null;
  onFareCalculated?: (fare: number, breakdown: FareBreakdown) => void;
}

export const DEFAULT_OPTIONS: VehicleOption[] = [
  {
    id: 'standard_car',
    label: 'Standard Car',
    category: 'car',
    capacity: 4,
    baseFare: 50,
    perKm: 18,
    perMin: 1.5,
    minimumFare: 70,
    cancellationCharge: 30,
    isShared: false,
    icon: '🚗',
    description: 'Comfortable sedan for everyday rides',
  },
  {
    id: 'premium_car',
    label: 'Premium Car',
    category: 'car',
    capacity: 4,
    baseFare: 80,
    perKm: 25,
    perMin: 2,
    minimumFare: 120,
    cancellationCharge: 50,
    isShared: false,
    icon: '✨',
    description: 'Luxury ride with top-rated drivers',
  },
  {
    id: 'shared_car',
    label: 'Shared Car',
    category: 'car',
    capacity: 4,
    baseFare: 30,
    perKm: 12,
    perMin: 1,
    minimumFare: 50,
    cancellationCharge: 20,
    isShared: true,
    sharedDiscount: 0.3,
    icon: '👥',
    description: 'Share a car and save on compatible routes',
  },
  {
    id: 'standard_auto',
    label: 'Standard Auto',
    category: 'auto',
    capacity: 3,
    baseFare: 25,
    perKm: 10,
    perMin: 0.75,
    minimumFare: 40,
    cancellationCharge: 15,
    isShared: false,
    icon: '🛺',
    description: 'Affordable auto rickshaw for city trips',
  },
  {
    id: 'shared_auto',
    label: 'Shared Auto',
    category: 'auto',
    capacity: 4,
    baseFare: 15,
    perKm: 7,
    perMin: 0.5,
    minimumFare: 20,
    cancellationCharge: 10,
    isShared: true,
    sharedDiscount: 0.3,
    icon: '🚐',
    description: 'Traditional shared auto along your route',
  },
  {
    id: 'bike_taxi',
    label: 'Bike Taxi',
    category: 'bike',
    capacity: 1,
    baseFare: 15,
    perKm: 8,
    perMin: 0.5,
    minimumFare: 25,
    cancellationCharge: 10,
    isShared: false,
    icon: '🏍️',
    description: 'Fast solo bike taxi through traffic',
  },
];

export function computeLocalFare(
  option: VehicleOption,
  distanceKm: number,
  durationMin: number
): FareBreakdown {
  const effectiveDist = Math.max(0.5, distanceKm);
  const effectiveDur = Math.max(1, durationMin || Math.ceil(effectiveDist * 2.5));
  const perMin = option.perMin ?? 1;
  const base = option.baseFare;
  const distFare = effectiveDist * option.perKm;
  const timeFare = effectiveDur * perMin;
  let subtotal = base + distFare + timeFare;
  let discountAmount = 0;
  if (option.isShared) {
    const rate = option.sharedDiscount ?? 0.3;
    discountAmount = subtotal * rate;
    subtotal -= discountAmount;
  }
  const total = Math.max(Math.round(subtotal), option.minimumFare);

  return {
    base: Math.round(base),
    distanceFare: Math.round(distFare),
    timeFare: Math.round(timeFare),
    waitingCharge: 0,
    discountAmount: Math.round(discountAmount),
    minimumFare: option.minimumFare,
    cancellationCharge: option.cancellationCharge,
    sharedDiscount: option.isShared ? option.sharedDiscount ?? 0.3 : 0,
    total,
    vehicleType: option.id,
    distanceKm: Number(effectiveDist.toFixed(2)),
    durationMin: Math.round(effectiveDur),
  };
}

const VehicleSelector: React.FC<VehicleSelectorProps> = ({
  selectedVehicle,
  onSelect,
  estimatedDistance,
  estimatedDuration,
  pickupCoordinates,
  onFareCalculated,
}) => {
  const [options, setOptions] = useState<VehicleOption[]>(DEFAULT_OPTIONS);
  const [activeCategory, setActiveCategory] = useState<'car' | 'auto' | 'bike'>('car');
  const [fareMap, setFareMap] = useState<Record<string, FareBreakdown>>({});
  const [availabilityByCat, setAvailabilityByCat] = useState<
    Record<string, { count: number; eta: number | null; byType?: Record<string, number> }>
  >({});

  const fetchAvailability = useCallback(() => {
    const categories: Array<'car' | 'auto' | 'bike'> = ['car', 'auto', 'bike'];
    categories.forEach((cat) => {
      const params: Record<string, any> = { vehicleCategory: cat };
      if (pickupCoordinates) {
        params.lat = pickupCoordinates.lat;
        params.lng = pickupCoordinates.lng;
      }
      api
        .get('/vehicles/available', { params })
        .then((res) => {
          const drivers = res.data?.data || [];
          const count = res.data?.count ?? drivers.length;
          const eta = drivers[0]?.estimatedArrivalMin ?? null;
          const byType = res.data?.byType || {};
          setAvailabilityByCat((prev) => ({ ...prev, [cat]: { count, eta, byType } }));
        })
        .catch(() => {
          setAvailabilityByCat((prev) => ({ ...prev, [cat]: { count: 0, eta: null, byType: {} } }));
        });
    });
  }, [pickupCoordinates]);

  useEffect(() => {
    const match = options.find((o) => o.id === selectedVehicle);
    if (match) setActiveCategory(match.category);
  }, [selectedVehicle, options]);

  // Fetch vehicle categories & pricing from backend
  useEffect(() => {
    api
      .get('/vehicles/types')
      .then((res) => {
        const types = res.data?.data?.types;
        if (Array.isArray(types) && types.length > 0) {
          setOptions((prev) =>
            types.map((t: VehicleOption) => {
              const def = prev.find((d) => d.id === t.id);
              return { ...def, ...t };
            })
          );
        }
      })
      .catch(() => {});
  }, []);

  // Fetch live online driver availability & react instantaneously to Socket.IO driver status events
  useEffect(() => {
    fetchAvailability();
    const socket = getSocket();
    const onAvailUpdate = () => fetchAvailability();
    socket.on('drivers-availability-updated', onAvailUpdate);
    const poll = setInterval(fetchAvailability, 8000);
    return () => {
      clearInterval(poll);
      socket.off('drivers-availability-updated', onAvailUpdate);
    };
  }, [fetchAvailability]);

  // Compute immediate preview AND fetch authoritative backend fare breakdown
  useEffect(() => {
    if (estimatedDistance <= 0) {
      setFareMap({});
      return;
    }

    const previewMap: Record<string, FareBreakdown> = {};
    options.forEach((opt) => {
      previewMap[opt.id] = computeLocalFare(opt, estimatedDistance, estimatedDuration);
    });
    setFareMap(previewMap);
    if (selectedVehicle && previewMap[selectedVehicle] && onFareCalculated) {
      onFareCalculated(previewMap[selectedVehicle].total, previewMap[selectedVehicle]);
    }

    let cancelled = false;
    Promise.all(
      options.map((opt) =>
        api
          .post('/rides/calculate-fare', {
            vehicleType: opt.id,
            distanceKm: estimatedDistance,
            durationMin: estimatedDuration,
          })
          .then((res) => ({ id: opt.id, data: res.data?.data as FareBreakdown }))
          .catch(() => null)
      )
    ).then((results) => {
      if (cancelled) return;
      const nextMap: Record<string, FareBreakdown> = { ...previewMap };
      results.forEach((item) => {
        if (item && item.data) nextMap[item.id] = item.data;
      });
      setFareMap(nextMap);
      if (selectedVehicle && nextMap[selectedVehicle] && onFareCalculated) {
        onFareCalculated(nextMap[selectedVehicle].total, nextMap[selectedVehicle]);
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estimatedDistance, estimatedDuration, options]);

  useEffect(() => {
    if (selectedVehicle && fareMap[selectedVehicle] && onFareCalculated) {
      onFareCalculated(fareMap[selectedVehicle].total, fareMap[selectedVehicle]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVehicle]);

  const categories = [
    { id: 'car' as const, label: 'Car', icon: Car },
    { id: 'auto' as const, label: 'Auto Rickshaw', icon: Users },
    { id: 'bike' as const, label: 'Bike Taxi', icon: Zap },
  ];

  const categoryOptions = options.filter((o) => o.category === activeCategory);
  const avail = availabilityByCat[activeCategory];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Category Tabs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem' }}>
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.id;
          const catAvail = availabilityByCat[cat.id];
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategory(cat.id);
                const firstInCat = options.find((o) => o.category === cat.id);
                if (firstInCat) onSelect(firstInCat.id, firstInCat);
              }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0.75rem 0.4rem',
                borderRadius: 'var(--border-radius-lg)',
                border: isActive ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                background: isActive ? 'var(--primary-color)' : 'var(--bg-secondary)',
                color: isActive ? 'white' : 'var(--text-color)',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '0.9rem',
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <Icon size={17} />
                <span>{cat.label}</span>
              </div>
              <span style={{ fontSize: '0.72rem', opacity: 0.85 }}>
                {catAvail ? `${catAvail.count} online` : '0 online'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Availability Info Bar */}
      {avail && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.5rem 0.75rem',
            borderRadius: 'var(--border-radius)',
            background: 'var(--bg-secondary)',
            fontSize: '0.85rem',
            color: 'var(--text-secondary)',
            flexWrap: 'wrap',
            gap: '0.4rem',
          }}
        >
          <span>
            {avail.count > 0
              ? `🟢 ${avail.count} ${avail.count === 1 ? 'driver' : 'drivers'} online for ${activeCategory}`
              : `ℹ️ 0 ${activeCategory} drivers online right now (requests will wait for next online driver)`}
          </span>
          {avail.eta !== null && (
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--primary-color)', fontWeight: 600 }}>
              <Clock size={14} /> ~{avail.eta} min away
            </span>
          )}
        </div>
      )}

      {/* Options inside active category */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: '0.75rem',
        }}
      >
        {categoryOptions.map((vehicle) => {
          const fareData = fareMap[vehicle.id];
          const isSelected = selectedVehicle === vehicle.id;
          const typeOnlineCount = avail?.byType?.[vehicle.id] || 0;

          return (
            <button
              key={vehicle.id}
              type="button"
              onClick={() => onSelect(vehicle.id, vehicle)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: '0.45rem',
                padding: '1rem',
                borderRadius: 'var(--border-radius-lg)',
                border: isSelected ? '2px solid var(--primary-color)' : '2px solid var(--border-color)',
                background: isSelected ? 'rgba(99, 102, 241, 0.1)' : 'var(--bg-secondary)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                textAlign: 'left',
                position: 'relative',
              }}
            >
              {isSelected && (
                <CheckCircle
                  size={18}
                  style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', color: 'var(--primary-color)' }}
                />
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                <span style={{ fontSize: '1.8rem' }}>{vehicle.icon}</span>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '0.15rem 0.5rem',
                    borderRadius: '999px',
                    background: typeOnlineCount > 0 ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-color)',
                    color: typeOnlineCount > 0 ? 'var(--success-color)' : 'var(--text-secondary)',
                    marginRight: isSelected ? '1.6rem' : 0,
                  }}
                >
                  {typeOnlineCount} online
                </span>
              </div>
              <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-color)' }}>{vehicle.label}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.35 }}>
                {vehicle.description}
              </div>
              <div
                style={{
                  marginTop: '0.35rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  width: '100%',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Base ₹{vehicle.baseFare} · ₹{vehicle.perKm}/km · {vehicle.capacity}{' '}
                  {vehicle.capacity === 1 ? 'seat' : 'seats'}
                </span>
                {fareData && (
                  <span style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--success-color)' }}>
                    ₹{fareData.total}
                  </span>
                )}
              </div>
              {vehicle.isShared && (
                <div
                  style={{
                    fontSize: '0.72rem',
                    background: 'rgba(14, 165, 233, 0.15)',
                    color: '#0284c7',
                    borderRadius: '999px',
                    padding: '0.15rem 0.5rem',
                    fontWeight: 700,
                  }}
                >
                  SHARED · Save 30% · Per-seat booking
                </div>
              )}
              {vehicle.id === 'bike_taxi' && (
                <div
                  style={{
                    fontSize: '0.72rem',
                    background: 'rgba(245, 158, 11, 0.15)',
                    color: '#d97706',
                    borderRadius: '999px',
                    padding: '0.15rem 0.5rem',
                    fontWeight: 700,
                  }}
                >
                  SOLO · Helmet included
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default VehicleSelector;
