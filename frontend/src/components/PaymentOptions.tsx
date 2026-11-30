import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useI18n } from '../contexts/I18nContext';
import api from '../services/api';
import { CreditCard, Wallet, Smartphone, Plus, History, CheckCircle } from 'lucide-react';

type Transaction = {
  id: string;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
  timestamp: string;
};

const PaymentOptions: React.FC = () => {
  const { user, addToWallet } = useAuth();
  const { settings, triggerHaptic, speak } = useAccessibility();
  const { t } = useI18n();

  const [walletAmount, setWalletAmount] = useState('');
  const [balance, setBalance] = useState<number>(user?.wallet?.balance || 0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [selectedMethod, setSelectedMethod] = useState<'wallet' | 'upi' | 'card'>('wallet');
  const [loading, setLoading] = useState(false);

  const fetchWalletAndPayments = async () => {
    try {
      const [wRes, pRes] = await Promise.all([
        api.get('/payments/wallet'),
        api.get('/payments/history'),
      ]);
      if (wRes.data?.data) {
        setBalance(wRes.data.data.balance ?? 0);
        setTransactions(wRes.data.data.transactions || []);
      }
      if (Array.isArray(pRes.data?.data)) {
        setPayments(pRes.data.data);
      }
    } catch {}
  };

  useEffect(() => {
    fetchWalletAndPayments();
  }, []);

  const paymentMethods = [
    {
      id: 'wallet' as const,
      name: t('pay.wallet'),
      icon: Wallet,
      balance,
      description: t('pay.wallet_desc'),
      color: 'var(--primary-color)',
    },
    {
      id: 'upi' as const,
      name: t('pay.upi'),
      icon: Smartphone,
      description: t('pay.upi_desc'),
      color: 'var(--success-color)',
    },
    {
      id: 'card' as const,
      name: t('pay.card'),
      icon: CreditCard,
      description: t('pay.card_desc'),
      color: 'var(--warning-color)',
    },
  ];

  const handleAddToWallet = async () => {
    if (!walletAmount || parseFloat(walletAmount) <= 0) {
      triggerHaptic('heavy');
      alert(t('pay.alert_invalid_amount'));
      return;
    }

    setLoading(true);
    triggerHaptic('medium');
    try {
      await addToWallet(parseFloat(walletAmount));
      await fetchWalletAndPayments();
      if (settings.voiceCommands) {
        speak(t('pay.voice_added').replace('{amount}', walletAmount));
      }
      setWalletAmount('');
    } catch {
      alert(t('pay.alert_add_failed'));
    } finally {
      setLoading(false);
    }
  };

  const formatTransactionDate = (timestamp: string) =>
    new Date(timestamp).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="payment-options">
      <div className="payment-header" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <CreditCard size={24} />
          {t('pay.title')}
        </h2>
        <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0 0 0' }}>{t('pay.subtitle')}</p>
      </div>

      {/* Payment Methods */}
      <div className="payment-methods grid grid-3" style={{ marginBottom: '2rem' }}>
        {paymentMethods.map((method) => {
          const Icon = method.icon;
          const isSelected = selectedMethod === method.id;
          return (
            <div
              key={method.id}
              className="payment-method-card card"
              style={{
                textAlign: 'center',
                border: isSelected ? '2px solid var(--primary-color)' : '2px solid var(--border-color)',
                cursor: 'pointer',
              }}
              onClick={() => {
                setSelectedMethod(method.id);
                triggerHaptic('light');
              }}
            >
              <div
                style={{
                  background: method.color,
                  color: 'white',
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 0.75rem',
                }}
              >
                <Icon size={24} />
              </div>

              <h3 style={{ margin: '0 0 0.4rem 0' }}>{method.name}</h3>
              <p style={{ margin: '0 0 0.75rem 0', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                {method.description}
              </p>

              {method.id === 'wallet' && (
                <div style={{ background: 'var(--bg-secondary)', padding: '0.5rem', borderRadius: 'var(--border-radius)', marginBottom: '0.75rem' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--success-color)' }}>
                    ₹{balance.toFixed(2)}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{t('pay.available_balance')}</div>
                </div>
              )}

              <div style={{ fontSize: '0.82rem', color: isSelected ? 'var(--primary-color)' : 'var(--text-secondary)', fontWeight: 600 }}>
                {isSelected ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle size={14} /> Default Method
                  </span>
                ) : (
                  'Click to select'
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Money to Wallet */}
      <div className="wallet-topup card" style={{ marginBottom: '2rem' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <Plus size={20} />
          {t('pay.add_money_title')}
        </h3>

        <div className="topup-form" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="input-label">{t('pay.amount_label')}</label>
            <input
              type="number"
              className="input"
              placeholder={t('pay.amount_placeholder')}
              value={walletAmount}
              onChange={(e) => setWalletAmount(e.target.value)}
              min="1"
              style={{ fontSize: settings.largeText ? '1.1em' : '1em' }}
            />
          </div>
          <button className="btn" onClick={handleAddToWallet} disabled={loading || !walletAmount} style={{ padding: '12px 24px' }}>
            {loading ? <div className="loading" /> : t('pay.add_money_btn')}
          </button>
        </div>

        <div className="quick-amounts" style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {[100, 500, 1000, 2000].map((amount) => (
              <button
                key={amount}
                className="btn btn-secondary"
                style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                onClick={() => {
                  setWalletAmount(amount.toString());
                  triggerHaptic('light');
                }}
              >
                +₹{amount}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Wallet Transactions & Payment History */}
      <div className="transaction-history card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <History size={20} />
          {t('pay.recent_txn')}
        </h3>

        {transactions.length === 0 && payments.length === 0 ? (
          <div className="text-center" style={{ padding: '2rem', color: 'var(--text-secondary)' }}>
            <p>{t('pay.no_txn')}</p>
          </div>
        ) : (
          <div className="transactions-list">
            {transactions.map((txn) => (
              <div
                key={txn.id}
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
                  <div style={{ fontWeight: 600 }}>{txn.description}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {formatTransactionDate(txn.timestamp)}
                  </div>
                </div>
                <div
                  style={{
                    fontWeight: 700,
                    color: txn.type === 'credit' ? 'var(--success-color)' : 'var(--error-color)',
                  }}
                >
                  {txn.type === 'credit' ? '+' : '-'}₹{Math.abs(txn.amount)}
                </div>
              </div>
            ))}

            {payments.map((p) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.9rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--border-radius)',
                  marginBottom: '0.5rem',
                  background: 'var(--bg-color)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>
                    Ride Payment ({String(p.method || '').toUpperCase()}) ·{' '}
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{p.status}</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {formatTransactionDate(p.createdAt)} · {p.transactionId}
                  </div>
                </div>
                <div style={{ fontWeight: 700 }}>₹{p.amount}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentOptions;
