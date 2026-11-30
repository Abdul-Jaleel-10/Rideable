import React, { useEffect, useState } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import api from '../services/api';
import { Users, Star, CheckCircle, Crown } from 'lucide-react';

const MembershipPlans: React.FC = () => {
  const { settings, triggerHaptic, speak } = useAccessibility();
  const [plans, setPlans] = useState<any[]>([]);
  const [currentPlan, setCurrentPlan] = useState<string>('basic');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.get('/drivers/membership-plans'), api.get('/drivers/profile').catch(() => null)])
      .then(([plansRes, profRes]) => {
        if (Array.isArray(plansRes.data?.data)) setPlans(plansRes.data.data);
        if (profRes?.data?.data?.membershipPlan) setCurrentPlan(profRes.data.data.membershipPlan);
      })
      .catch(() => {});
  }, []);

  const handleUpgrade = async (planId: string) => {
    setSaving(true);
    setMessage(null);
    triggerHaptic('heavy');
    try {
      const res = await api.put('/drivers/membership-plan', { plan: planId });
      setCurrentPlan(res.data?.data?.membershipPlan || planId);
      setMessage(`Membership plan updated to ${planId.toUpperCase()}!`);
      if (settings.voiceCommands) speak(`Upgraded to ${planId} plan`);
    } catch (err: any) {
      setMessage(err?.response?.data?.message || 'Failed to update membership plan');
    } finally {
      setSaving(false);
    }
  };

  const icons: Record<string, any> = { basic: Users, premium: Star, pro: Crown };

  return (
    <div className="membership-plans">
      <div className="plans-header mb-4">
        <h2>Membership Plans</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Lower your platform commission and receive priority matching</p>
      </div>

      {message && (
        <div className="card mb-4" style={{ borderLeft: '4px solid var(--success-color)' }}>
          {message}
        </div>
      )}

      <div className="plans-grid grid grid-3 mb-4">
        {plans.map((plan) => {
          const Icon = icons[plan.id] || Users;
          const isCurrent = currentPlan === plan.id;
          return (
            <div
              key={plan.id}
              className="plan-card card"
              style={{
                border: isCurrent ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                background: isCurrent ? 'var(--bg-secondary)' : 'var(--bg-color)',
              }}
            >
              <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                <div
                  style={{
                    background: 'var(--primary-color)',
                    color: 'white',
                    width: '54px',
                    height: '54px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 0.75rem',
                  }}
                >
                  <Icon size={24} />
                </div>
                <h3 style={{ margin: '0 0 0.25rem 0' }}>{plan.name}</h3>
                <div style={{ fontSize: '1.6rem', fontWeight: 700 }}>
                  ₹{plan.price}
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>/month</span>
                </div>
              </div>

              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1rem 0' }}>
                {(plan.features || []).map((f: string, idx: number) => (
                  <li key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem', fontSize: '0.9rem' }}>
                    <CheckCircle size={15} style={{ color: 'var(--success-color)' }} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <div style={{ textAlign: 'center', padding: '0.6rem', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius)', marginBottom: '1rem', fontWeight: 700, color: 'var(--success-color)' }}>
                {Math.round((plan.commission || 0.2) * 100)}% Platform Commission
              </div>

              <button
                className={`btn ${isCurrent ? 'btn-secondary' : ''}`}
                style={{ width: '100%' }}
                disabled={isCurrent || saving}
                onClick={() => handleUpgrade(plan.id)}
              >
                {isCurrent ? 'Current Plan' : `Select ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MembershipPlans;
