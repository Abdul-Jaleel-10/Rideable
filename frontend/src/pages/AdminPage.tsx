import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useI18n } from '../contexts/I18nContext';
import api from '../services/api';
import {
  Users,
  Car,
  TrendingUp,
  DollarSign,
  Shield,
  BarChart3,
  UserCheck,
  UserX,
  CheckCircle,
} from 'lucide-react';

const AdminPage: React.FC = () => {
  const { user } = useAuth();
  const { settings, triggerHaptic, speak } = useAccessibility();
  const { t } = useI18n();

  const [dashboardData, setDashboardData] = useState<any>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [driversList, setDriversList] = useState<any[]>([]);
  const [ridesList, setRidesList] = useState<any[]>([]);
  const [paymentsList, setPaymentsList] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (settings.voiceCommands) {
      speak?.('Welcome to the admin dashboard.');
    }
  }, [settings.voiceCommands, speak]);

  const loadAdminData = async () => {
    try {
      const [dashRes, usersRes, driversRes, ridesRes, payRes] = await Promise.allSettled([
        api.get('/admin/dashboard'),
        api.get('/admin/users'),
        api.get('/admin/drivers'),
        api.get('/admin/rides'),
        api.get('/admin/payments'),
      ]);

      if (dashRes.status === 'fulfilled') setDashboardData(dashRes.value.data?.data);
      if (usersRes.status === 'fulfilled') setUsersList(usersRes.value.data?.data || []);
      if (driversRes.status === 'fulfilled') setDriversList(driversRes.value.data?.data || []);
      if (ridesRes.status === 'fulfilled') setRidesList(ridesRes.value.data?.data || []);
      if (payRes.status === 'fulfilled') setPaymentsList(payRes.value.data?.data || []);
    } catch {}
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminData();
    }
  }, [user?.role]);

  const toggleUserActive = async (u: any) => {
    try {
      await api.put(`/admin/users/${u.id}/status`, { isActive: !u.isActive });
      loadAdminData();
    } catch {}
  };

  const toggleDriverVerify = async (d: any) => {
    try {
      await api.put(`/admin/drivers/${d.id}/verify`, { isVerified: !d.isVerified });
      loadAdminData();
    } catch {}
  };

  const handleRefundAction = async (paymentId: string, status: 'refunded' | 'refund_rejected') => {
    try {
      await api.put(`/admin/payments/${paymentId}/refund`, { status });
      loadAdminData();
    } catch {}
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="flex-center" style={{ minHeight: '60vh' }}>
        <div className="card text-center">
          <Shield size={48} style={{ color: 'var(--error-color)', margin: '0 auto 1rem' }} />
          <h2>{t('admin.access_denied')}</h2>
          <p>{t('admin.access_denied_msg')}</p>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: t('admin.tab.overview'), icon: BarChart3 },
    { id: 'users', label: t('admin.tab.users'), icon: Users },
    { id: 'drivers', label: t('admin.tab.drivers'), icon: Car },
    { id: 'rides', label: t('admin.tab.rides'), icon: TrendingUp },
    { id: 'payments', label: t('admin.tab.payments'), icon: DollarSign },
  ];

  return (
    <div className="admin-page">
      <div className="page-header mb-4">
        <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Shield size={32} />
          {t('admin.header')}
        </h1>
        <p>{t('admin.subtitle')}</p>
      </div>

      <div className="tab-navigation mb-4" style={{ display: 'flex', gap: '0.75rem', borderBottom: '1px solid var(--border-color)', flexWrap: 'wrap' }}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                triggerHaptic?.('light');
                setActiveTab(tab.id);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.9rem 1.25rem',
                border: 'none',
                background: activeTab === tab.id ? 'var(--primary-color)' : 'transparent',
                color: activeTab === tab.id ? 'white' : 'var(--text-color)',
                borderRadius: 'var(--border-radius) var(--border-radius) 0 0',
                cursor: 'pointer',
              }}
            >
              <Icon size={18} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="tab-content">
        {activeTab === 'overview' && dashboardData && (
          <div className="grid grid-4" style={{ gap: '1rem' }}>
            <div className="card text-center">
              <Users size={28} style={{ color: 'var(--primary-color)', margin: '0 auto 0.5rem' }} />
              <h3>{dashboardData.users?.total || 0}</h3>
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Total Users ({dashboardData.users?.active || 0} active)</p>
            </div>
            <div className="card text-center">
              <Car size={28} style={{ color: 'var(--info-color)', margin: '0 auto 0.5rem' }} />
              <h3>{dashboardData.drivers?.total || 0}</h3>
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                Drivers ({dashboardData.drivers?.verified || 0} verified · {dashboardData.drivers?.online || 0} online)
              </p>
            </div>
            <div className="card text-center">
              <TrendingUp size={28} style={{ color: 'var(--success-color)', margin: '0 auto 0.5rem' }} />
              <h3>{dashboardData.rides?.total || 0}</h3>
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                Rides ({dashboardData.rides?.active || 0} active · {dashboardData.rides?.completed || 0} completed)
              </p>
            </div>
            <div className="card text-center">
              <DollarSign size={28} style={{ color: 'var(--warning-color)', margin: '0 auto 0.5rem' }} />
              <h3>₹{dashboardData.payments?.totalAmount || 0}</h3>
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Total Completed Revenue</p>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="card">
            <h3>Users ({usersList.length})</h3>
            {usersList.map((u) => (
              <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
                <div>
                  <strong>{u.name}</strong> ({u.email}) — <span style={{ textTransform: 'capitalize' }}>{u.role}</span>
                </div>
                <button className="btn btn-secondary" onClick={() => toggleUserActive(u)}>
                  {u.isActive ? <><UserX size={14} /> Suspend</> : <><UserCheck size={14} /> Activate</>}
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'drivers' && (
          <div className="card">
            <h3>Drivers ({driversList.length})</h3>
            {driversList.map((d) => (
              <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', borderBottom: '1px solid var(--border-color)', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <strong>{d.userInfo?.name || d.userId}</strong> • {d.vehicleCategory?.toUpperCase()} ({d.vehicleType?.replace(/_/g, ' ')}) •{' '}
                  {d.vehicleDetails?.make} {d.vehicleDetails?.model} ({d.vehicleDetails?.plateNumber})
                </div>
                <button className={`btn ${d.isVerified ? 'btn-secondary' : 'btn-success'}`} onClick={() => toggleDriverVerify(d)}>
                  <CheckCircle size={14} /> {d.isVerified ? 'Unverify' : 'Verify & Approve'}
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'rides' && (
          <div className="card">
            <h3>Rides ({ridesList.length})</h3>
            {ridesList.map((r) => (
              <div key={r.id} style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
                <strong>{(r.vehicleType || r.type || '').replace(/_/g, ' ')}</strong> · {r.status} · ₹{r.fare?.total || 0}
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {r.pickupLocation?.address} → {r.dropoffLocation?.address}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="card">
            <h3>Payments ({paymentsList.length})</h3>
            {paymentsList.map((p) => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
                <div>
                  <strong>₹{p.amount}</strong> ({p.method}) — {p.status} · {p.userInfo?.name || p.userId}
                </div>
                {p.status === 'refund_requested' && (
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-success" onClick={() => handleRefundAction(p.id, 'refunded')}>Approve Refund</button>
                    <button className="btn btn-secondary" onClick={() => handleRefundAction(p.id, 'refund_rejected')}>Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPage;
