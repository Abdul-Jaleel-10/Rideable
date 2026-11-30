import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import DriverOnboarding from '../components/DriverOnboarding';
import DriverDashboard from '../components/DriverDashboard';
import MembershipPlans from '../components/MembershipPlans';
import EarningsDashboard from '../components/EarningsDashboard';
import { Car, TrendingUp, Users, Settings, DollarSign } from 'lucide-react';

const DriverPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { settings, triggerHaptic, speak } = useAccessibility();
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    if (settings.voiceCommands) {
      speak('Welcome to the driver dashboard. You can manage your rides, earnings, and membership here.');
    }
  }, [settings.voiceCommands, speak]);

  const handleTabChange = (tab: string) => {
    triggerHaptic('light');
    setActiveTab(tab);
    if (settings.voiceCommands) {
      speak(`Switched to ${tab} tab`);
    }
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: Car },
    { id: 'earnings', label: 'Earnings', icon: DollarSign },
    { id: 'membership', label: 'Membership', icon: Users },
    { id: 'onboarding', label: 'Onboarding', icon: Settings }
  ];

  if (!user) {
    return (
      <div className="flex-center" style={{ minHeight: '60vh' }}>
        <div className="card text-center" style={{ padding: '2rem' }}>
          <h2>Please login to access driver features</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
            You need to be logged in to access the driver dashboard.
          </p>
          <button className="btn" onClick={() => navigate('/login')}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="driver-page">
      <div className="page-header mb-4">
        <h1>Driver Dashboard</h1>
        <p>Manage your rides, earnings, and driver profile</p>
      </div>

      {/* Tab Navigation */}
      <div className="tab-navigation mb-4" style={{ 
        display: 'flex', 
        gap: '1rem', 
        borderBottom: '1px solid var(--border-color)',
        marginBottom: '2rem'
      }}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '1rem 1.5rem',
                border: 'none',
                background: activeTab === tab.id ? 'var(--primary-color)' : 'transparent',
                color: activeTab === tab.id ? 'white' : 'var(--text-color)',
                borderRadius: 'var(--border-radius) var(--border-radius) 0 0',
                cursor: 'pointer',
                transition: 'var(--transition)',
                borderBottom: activeTab === tab.id ? '3px solid var(--primary-color)' : '3px solid transparent'
              }}
            >
              <Icon size={18} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'dashboard' && (
          <div className="dashboard-section">
            <DriverDashboard />
          </div>
        )}

        {activeTab === 'earnings' && (
          <div className="earnings-section">
            <EarningsDashboard />
          </div>
        )}

        {activeTab === 'membership' && (
          <div className="membership-section">
            <MembershipPlans />
          </div>
        )}

        {activeTab === 'onboarding' && (
          <div className="onboarding-section">
            <DriverOnboarding />
          </div>
        )}
      </div>
    </div>
  );
};

export default DriverPage;
