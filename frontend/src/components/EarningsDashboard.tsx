import React, { useEffect, useState } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import api from '../services/api';
import { DollarSign, TrendingUp, Calendar, BarChart3 } from 'lucide-react';

const EarningsDashboard: React.FC = () => {
  const { triggerHaptic } = useAccessibility();
  const [selectedPeriod, setSelectedPeriod] = useState<'today' | 'weekly' | 'monthly'>('today');
  const [earnings, setEarnings] = useState<any>({ total: 0, today: 0, weekly: 0, monthly: 0, totalRides: 0, todayRides: 0 });
  const [rides, setRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/drivers/earnings'), api.get('/drivers/rides')])
      .then(([earnRes, ridesRes]) => {
        if (earnRes.data?.data) setEarnings(earnRes.data.data);
        if (Array.isArray(ridesRes.data?.data)) setRides(ridesRes.data.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const periodAmount =
    selectedPeriod === 'today' ? earnings.today : selectedPeriod === 'weekly' ? earnings.weekly : earnings.monthly;
  const periodRidesCount = selectedPeriod === 'today' ? earnings.todayRides || 0 : earnings.totalRides || 0;
  const avgPerRide = periodRidesCount > 0 ? periodAmount / periodRidesCount : 0;

  if (loading) {
    return (
      <div className="card text-center" style={{ padding: '2rem' }}>
        <div className="loading" style={{ margin: '0 auto 1rem' }} />
        <p>Loading earnings from MongoDB...</p>
      </div>
    );
  }

  return (
    <div className="earnings-dashboard">
      <div className="dashboard-header mb-4">
        <h2>Earnings Dashboard</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Live driver revenue computed from completed rides</p>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
        {[
          { id: 'today' as const, label: 'Today' },
          { id: 'weekly' as const, label: 'This Week' },
          { id: 'monthly' as const, label: 'This Month' },
        ].map((p) => (
          <button
            key={p.id}
            onClick={() => {
              setSelectedPeriod(p.id);
              triggerHaptic('light');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.65rem 1.25rem',
              border: selectedPeriod === p.id ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
              borderRadius: 'var(--border-radius)',
              background: selectedPeriod === p.id ? 'var(--primary-color)' : 'var(--bg-color)',
              color: selectedPeriod === p.id ? 'white' : 'var(--text-color)',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            <Calendar size={16} />
            <span>{p.label}</span>
          </button>
        ))}
      </div>

      <div className="earnings-overview grid grid-4 mb-4">
        <div className="stat-card card" style={{ textAlign: 'center' }}>
          <DollarSign size={28} style={{ color: 'var(--success-color)', margin: '0 auto 0.4rem' }} />
          <h3>₹{periodAmount}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Period Earnings</p>
        </div>
        <div className="stat-card card" style={{ textAlign: 'center' }}>
          <BarChart3 size={28} style={{ color: 'var(--primary-color)', margin: '0 auto 0.4rem' }} />
          <h3>{periodRidesCount}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Completed Rides</p>
        </div>
        <div className="stat-card card" style={{ textAlign: 'center' }}>
          <TrendingUp size={28} style={{ color: 'var(--success-color)', margin: '0 auto 0.4rem' }} />
          <h3>₹{avgPerRide.toFixed(0)}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Avg per Ride</p>
        </div>
        <div className="stat-card card" style={{ textAlign: 'center' }}>
          <DollarSign size={28} style={{ color: 'var(--warning-color)', margin: '0 auto 0.4rem' }} />
          <h3>₹{earnings.total}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>All-Time Earnings</p>
        </div>
      </div>

      <div className="recent-transactions card">
        <h3 style={{ marginBottom: '1rem' }}>Completed Ride Payouts</h3>
        {rides.filter((r) => r.status === 'completed').length === 0 ? (
          <div className="text-center" style={{ padding: '1.5rem', color: 'var(--text-secondary)' }}>
            No completed rides yet.
          </div>
        ) : (
          <div>
            {rides
              .filter((r) => r.status === 'completed')
              .map((ride) => {
                const earned =
                  ride.passengers && ride.passengers.length > 0
                    ? ride.passengers.filter((p: any) => p.status !== 'cancelled').reduce((s: number, p: any) => s + (p.fare || 0), 0)
                    : ride.fare?.total || 0;
                return (
                  <div
                    key={ride.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.9rem',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--border-radius)',
                      marginBottom: '0.5rem',
                      background: 'var(--bg-secondary)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>
                        {ride.pickupLocation?.address} → {ride.dropoffLocation?.address}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                        {ride.vehicleType?.replace(/_/g, ' ')} • {new Date(ride.timestamps?.completed || ride.updatedAt).toLocaleString()}
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, color: 'var(--success-color)' }}>+₹{earned}</div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
};

export default EarningsDashboard;
