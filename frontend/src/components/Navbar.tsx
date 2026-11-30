import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useVoice } from '../contexts/VoiceContext';
import { useI18n } from '../contexts/I18nContext';
import NotificationBell from './NotificationBell';
import {
  User,
  Car,
  Accessibility,
  Settings,
  LogOut,
  Sun,
  Moon,
  Wallet,
  Mic,
  MicOff,
  Languages,
  ArrowLeft,
  Home,
  LogIn,
  UserPlus,
  Menu,
  X,
} from 'lucide-react';

const APP_LANGUAGES = [
  { i18nCode: 'en', voiceCode: 'en-US', label: 'English', short: 'EN' },
  { i18nCode: 'hi', voiceCode: 'hi-IN', label: 'हिन्दी (Hindi)', short: 'HI' },
  { i18nCode: 'ta', voiceCode: 'en-IN', label: 'தமிழ் (Tamil)', short: 'TA' },
  { i18nCode: 'te', voiceCode: 'en-IN', label: 'తెలుగు (Telugu)', short: 'TE' },
  { i18nCode: 'kn', voiceCode: 'en-IN', label: 'ಕನ್ನಡ (Kannada)', short: 'KN' },
  { i18nCode: 'ml', voiceCode: 'en-IN', label: 'മലയാളം (Malayalam)', short: 'ML' },
  { i18nCode: 'bn', voiceCode: 'en-IN', label: 'বাংলা (Bengali)', short: 'BN' },
  { i18nCode: 'mr', voiceCode: 'en-IN', label: 'मराठी (Marathi)', short: 'MR' },
  { i18nCode: 'gu', voiceCode: 'en-IN', label: 'ગુજરાતી (Gujarati)', short: 'GU' },
  { i18nCode: 'pa', voiceCode: 'en-IN', label: 'ਪੰਜਾਬੀ (Punjabi)', short: 'PA' },
  { i18nCode: 'ur', voiceCode: 'en-IN', label: 'اردو (Urdu)', short: 'UR' },
];

const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { settings, updateSettings, triggerHaptic } = useAccessibility();
  const { isListening, startListening, stopListening, speak, setLanguage, isSupported } = useVoice();
  const { t } = useI18n();

  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [voiceToast, setVoiceToast] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 900 : false
  );
  const langMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onResize = () => {
      const small = window.innerWidth <= 900;
      setIsMobile(small);
      if (!small) setMobileMenuOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setLangDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!langDropdownOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [langDropdownOpen]);

  const handleLogout = () => {
    triggerHaptic('medium');
    logout();
  };

  const handleThemeToggle = () => {
    triggerHaptic('light');
    toggleTheme();
  };

  const handleVoiceToggle = () => {
    triggerHaptic('medium');
    if (!isSupported) {
      setVoiceToast('Voice recognition is not supported in this browser (try Chrome/Edge).');
      setTimeout(() => setVoiceToast(null), 3500);
      return;
    }
    if (isListening) {
      stopListening();
      setVoiceToast('Voice commands stopped');
      setTimeout(() => setVoiceToast(null), 2000);
    } else {
      startListening();
      speak('Voice commands activated');
      setVoiceToast('Listening... Say "Book a ride", "Track my ride", or "History"');
      setTimeout(() => setVoiceToast(null), 3500);
    }
  };

  const handleSelectLanguage = (lang: (typeof APP_LANGUAGES)[number]) => {
    triggerHaptic('light');
    updateSettings({ language: lang.i18nCode });
    setLanguage(lang.voiceCode);
    setLangDropdownOpen(false);
    speak(`Language changed to ${lang.label}`, lang.voiceCode);
  };

  const activeLang = APP_LANGUAGES.find((l) => l.i18nCode === settings.language) || APP_LANGUAGES[0];

  const showBackButton =
    location.pathname !== '/login' && location.pathname !== '/register' && location.pathname !== '/';

  const navItems = [
    { path: '/user', label: t('nav.user'), icon: User, description: 'Book rides and manage your account' },
    { path: '/driver', label: t('nav.driver'), icon: Car, description: 'Driver dashboard and earnings' },
    { path: '/accessibility', label: t('nav.accessibility'), icon: Accessibility, description: 'Accessibility features and settings' },
  ];

  if (user?.role === 'admin') {
    navItems.push({ path: '/admin', label: 'Admin', icon: Settings, description: 'Admin panel and management' });
  }

  return (
    <nav
      className="navbar"
      style={{
        background: 'var(--bg-color)',
        borderBottom: '1px solid var(--border-color)',
        padding: isMobile ? '0.6rem 0.85rem' : '0.8rem 1.5rem',
        position: 'sticky',
        top: 0,
        zIndex: 200,
        boxShadow: 'var(--shadow)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
        }}
      >
        {/* Top-Left Bar: Back, Home, Voice Command, Change Language, Brand */}
        <div className="navbar-brand" style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '0.35rem' : '0.6rem', position: 'relative' }}>
          {showBackButton && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                navigate(-1);
              }}
              className="interactive-icon"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: isMobile ? '34px' : '38px',
                height: isMobile ? '34px' : '38px',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-color)',
                color: 'var(--text-color)',
                cursor: 'pointer',
              }}
              aria-label={t('nav.go_back')}
              title={t('nav.go_back')}
            >
              <ArrowLeft size={17} />
            </button>
          )}

          {!isMobile && (
            <button
              type="button"
              onClick={() => navigate('/')}
              className="interactive-icon"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-color)',
                color: 'var(--text-color)',
                cursor: 'pointer',
              }}
              aria-label={t('nav.go_home')}
              title={t('nav.go_home')}
            >
              <Home size={18} />
            </button>
          )}

          {/* Voice Command Button in Top-Left Bar */}
          <button
            type="button"
            onClick={handleVoiceToggle}
            className="interactive-icon"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem',
              height: isMobile ? '34px' : '38px',
              padding: isMobile ? '0 0.5rem' : '0 0.7rem',
              borderRadius: '10px',
              border: isListening ? '2px solid #ef4444' : '1px solid var(--border-color)',
              background: isListening ? 'linear-gradient(135deg, #ef4444, #f97316)' : 'var(--bg-secondary)',
              color: isListening ? 'white' : 'var(--text-color)',
              cursor: 'pointer',
              fontSize: '0.8rem',
              fontWeight: 600,
            }}
            aria-label={isListening ? 'Stop voice command' : 'Start voice command'}
            title={isListening ? 'Stop voice command' : 'Voice command'}
          >
            {isListening ? <MicOff size={16} /> : <Mic size={16} />}
            {!isMobile && <span>{isListening ? 'Listening' : 'Voice'}</span>}
          </button>

          {/* Change Language Dropdown in Top-Left Bar */}
          <div ref={langMenuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setLangDropdownOpen((v) => !v)}
              className="interactive-icon"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                height: isMobile ? '34px' : '38px',
                padding: isMobile ? '0 0.5rem' : '0 0.7rem',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-secondary)',
                color: 'var(--text-color)',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: 600,
              }}
              aria-label="Change Language"
              title={`Language: ${activeLang.label}`}
            >
              <Languages size={16} />
              <span>{activeLang.short}</span>
            </button>

            {langDropdownOpen && (
              <div
                className="card"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  width: '210px',
                  maxHeight: '300px',
                  overflowY: 'auto',
                  zIndex: 500,
                  padding: '0.5rem',
                  boxShadow: 'var(--shadow-lg)',
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', padding: '0.25rem 0.4rem 0.4rem' }}>
                  Change Language
                </div>
                {APP_LANGUAGES.map((lang) => {
                  const selected = settings.language === lang.i18nCode;
                  return (
                    <button
                      key={lang.i18nCode}
                      type="button"
                      onClick={() => handleSelectLanguage(lang)}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '0.5rem 0.65rem',
                        border: 'none',
                        borderRadius: '8px',
                        background: selected ? 'var(--primary-color)' : 'transparent',
                        color: selected ? 'white' : 'var(--text-color)',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        fontWeight: selected ? 700 : 500,
                        textAlign: 'left',
                      }}
                    >
                      <span>{lang.label}</span>
                      <span style={{ opacity: 0.8 }}>{lang.short}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            to="/"
            style={{
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              color: 'var(--primary-color)',
              fontSize: isMobile ? '1.1rem' : '1.3rem',
              fontWeight: 800,
              marginLeft: '0.2rem',
            }}
          >
            <Car size={20} />
            <span>{t('app.name')}</span>
          </Link>
        </div>

        {/* Center Desktop Links */}
        {!isMobile && (
          <div className="navbar-nav" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-link ${isActive ? 'active' : ''}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.45rem 0.85rem',
                    textDecoration: 'none',
                    color: isActive ? 'var(--primary-color)' : 'var(--text-color)',
                    borderRadius: 'var(--border-radius)',
                    background: isActive ? 'var(--bg-secondary)' : 'transparent',
                    border: isActive ? '1px solid var(--primary-color)' : '1px solid transparent',
                    fontWeight: isActive ? 700 : 500,
                  }}
                  onClick={() => triggerHaptic('light')}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}

        {/* Right Actions */}
        <div className="navbar-actions" style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '0.4rem' : '0.65rem' }}>
          {user && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem', fontWeight: 600 }}>
                <Wallet size={15} />
                <span>₹{user.wallet.balance.toFixed(0)}</span>
              </div>
              <NotificationBell />
              {!isMobile && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem' }}>
                  <span>{user.name}</span>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--text-secondary)',
                      background: 'var(--bg-secondary)',
                      padding: '0.15rem 0.45rem',
                      borderRadius: 'var(--border-radius)',
                      textTransform: 'capitalize',
                    }}
                  >
                    {user.role}
                  </span>
                </div>
              )}
            </>
          )}

          <button
            onClick={handleThemeToggle}
            className="btn btn-secondary"
            style={{ padding: '0.45rem' }}
            title={theme === 'light' ? t('theme.switch.to_dark') : t('theme.switch.to_light')}
          >
            {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>

          {!isMobile && (
            user ? (
              <button
                onClick={handleLogout}
                className="btn btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.85rem' }}
              >
                <LogOut size={16} />
                <span>{t('nav.logout')}</span>
              </button>
            ) : (
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <Link to="/login" className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.45rem 0.85rem' }}>
                  <LogIn size={15} /> <span>{t('nav.login')}</span>
                </Link>
                <Link to="/register" className="btn" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.45rem 0.85rem' }}>
                  <UserPlus size={15} /> <span>{t('nav.register')}</span>
                </Link>
              </div>
            )
          )}

          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="btn btn-secondary"
              style={{ padding: '0.45rem' }}
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          )}
        </div>
      </div>

      {/* Subtle Voice Status Toast */}
      {voiceToast && (
        <div
          style={{
            marginTop: '0.45rem',
            padding: '0.4rem 0.75rem',
            borderRadius: '8px',
            background: 'var(--bg-secondary)',
            borderLeft: '3px solid var(--primary-color)',
            fontSize: '0.82rem',
            color: 'var(--text-color)',
          }}
        >
          {voiceToast}
        </div>
      )}

      {/* Mobile Drawer */}
      {isMobile && mobileMenuOpen && (
        <div
          style={{
            marginTop: '0.75rem',
            paddingTop: '0.75rem',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  padding: '0.7rem 0.9rem',
                  borderRadius: 'var(--border-radius)',
                  textDecoration: 'none',
                  background: isActive ? 'var(--primary-color)' : 'var(--bg-secondary)',
                  color: isActive ? 'white' : 'var(--text-color)',
                  fontWeight: 600,
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {user ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.25rem' }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                {user.name} ({user.role})
              </span>
              <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '0.5rem 0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <LogOut size={16} /> {t('nav.logout')}
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <Link to="/login" className="btn btn-secondary" style={{ textAlign: 'center', justifyContent: 'center' }}>
                {t('nav.login')}
              </Link>
              <Link to="/register" className="btn" style={{ textAlign: 'center', justifyContent: 'center' }}>
                {t('nav.register')}
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
