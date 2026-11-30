import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { Mail, Lock, User, Phone, Eye, EyeOff } from 'lucide-react';

const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { settings, triggerHaptic, speak } = useAccessibility();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'user'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    triggerHaptic('light');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    triggerHaptic('medium');

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      triggerHaptic('heavy');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      setLoading(false);
      triggerHaptic('heavy');
      return;
    }

    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        password: formData.password,
        role: formData.role,
      };
      const newUser = await register(payload);

      setSuccess('Registration successful! Redirecting...');
      if (settings.voiceCommands) {
        speak('Registration successful. Welcome to Rideable!');
      }
      setTimeout(() => navigate(newUser.role === 'driver' ? '/driver' : '/user'), 1000);
    } catch (error: any) {
      setError(error.message || 'Registration failed');
      triggerHaptic('heavy');
      if (settings.voiceCommands) {
        speak('Registration failed. Please check your details.');
      }
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = (field: 'password' | 'confirmPassword') => {
    if (field === 'password') {
      setShowPassword(!showPassword);
    } else {
      setShowConfirmPassword(!showConfirmPassword);
    }
    triggerHaptic('light');
  };

  return (
    <div className="register-page" style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-secondary)',
      padding: '2rem'
    }}>
      <div className="register-container" style={{
        background: 'var(--bg-color)',
        padding: '3rem',
        borderRadius: 'var(--border-radius)',
        boxShadow: 'var(--shadow)',
        width: '100%',
        maxWidth: '500px'
      }}>
        <div className="register-header text-center mb-4">
          <h1 style={{ 
            color: 'var(--primary-color)', 
            marginBottom: '0.5rem',
            fontSize: settings.largeText ? '2.5rem' : '2rem'
          }}>
            🚗 Rideable
          </h1>
          <h2 style={{ marginBottom: '0.5rem' }}>Create Account</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            Join Rideable and start your journey
          </p>
        </div>

        {error && (
          <div className="error-message" style={{
            background: 'var(--error-color)',
            color: 'white',
            padding: '1rem',
            borderRadius: 'var(--border-radius)',
            marginBottom: '1rem',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        {success && (
          <div className="success-message" style={{
            background: 'var(--success-color)',
            color: 'white',
            padding: '1rem',
            borderRadius: 'var(--border-radius)',
            marginBottom: '1rem',
            textAlign: 'center'
          }}>
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="register-form">
          <div className="form-group">
            <label className="input-label">Full Name</label>
            <div className="input-wrapper" style={{ position: 'relative' }}>
              <User 
                size={0} 
                style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--text-secondary)'
                }} 
              />
              <input
                type="text"
                name="name"
                className="input"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleInputChange}
                required
                style={{ 
                  paddingLeft: '1rem',
                  fontSize: settings.largeText ? '1.1em' : '1em'
                }}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="input-label">Email Address</label>
            <div className="input-wrapper" style={{ position: 'relative' }}>
              <Mail 
                size={0} 
                style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--text-secondary)'
                }} 
              />
              <input
                type="email"
                name="email"
                className="input"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleInputChange}
                required
                style={{ 
                  paddingLeft: '1rem',
                  fontSize: settings.largeText ? '1.1em' : '1em'
                }}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="input-label">Phone Number</label>
            <div className="input-wrapper" style={{ position: 'relative' }}>
              <Phone 
                size={0} 
                style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--text-secondary)'
                }} 
              />
              <input
                type="tel"
                name="phone"
                className="input"
                placeholder="Enter your phone number"
                value={formData.phone}
                onChange={handleInputChange}
                required
                style={{ 
                  paddingLeft: '1rem',
                  fontSize: settings.largeText ? '1.1em' : '1em'
                }}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="input-label">Account Type</label>
            <select
              name="role"
              className="input"
              value={formData.role}
              onChange={handleInputChange}
              style={{ fontSize: settings.largeText ? '1.1em' : '1em' }}
            >
              <option value="user">User (Book Rides)</option>
              <option value="driver">Driver (Provide Rides)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="input-label">Password</label>
            <div className="input-wrapper" style={{ position: 'relative' }}>
              <Lock 
                size={0} 
                style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--text-secondary)'
                }} 
              />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                className="input"
                placeholder="Create a password"
                value={formData.password}
                onChange={handleInputChange}
                required
                style={{ 
                  paddingLeft: '1rem',
                  paddingRight: '1rem',
                  fontSize: settings.largeText ? '1.1em' : '1em'
                }}
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility('password')}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-secondary)'
                }}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="input-label">Confirm Password</label>
            <div className="input-wrapper" style={{ position: 'relative' }}>
              <Lock 
                size={0} 
                style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--text-secondary)'
                }} 
              />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                className="input"
                placeholder="Confirm your password"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                required
                style={{ 
                  paddingLeft: '1rem',
                  paddingRight: '1rem',
                  fontSize: settings.largeText ? '1.1em' : '1em'
                }}
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility('confirmPassword')}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-secondary)'
                }}
              >
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-large"
            disabled={loading}
            style={{
              width: '100%',
              marginTop: '1rem',
              fontSize: settings.largeText ? '1.2em' : '1em',
              padding: settings.largeText ? '1.2rem 2rem' : '1rem 1.5rem'
            }}
          >
            {loading ? <div className="loading"></div> : 'Create Account'}
          </button>
        </form>

        <div className="register-footer text-center mt-4">
          <p style={{ color: 'var(--text-secondary)' }}>
            Already have an account?{' '}
            <Link 
              to="/login" 
              style={{ 
                color: 'var(--primary-color)', 
                textDecoration: 'none',
                fontWeight: '600'
              }}
              onClick={() => triggerHaptic('light')}
            >
              Sign in here
            </Link>
          </p>
        </div>

        {/* Accessibility Features */}
        <div className="accessibility-features mt-4" style={{
          padding: '1rem',
          background: 'var(--bg-secondary)',
          borderRadius: 'var(--border-radius)',
          fontSize: '0.8rem',
          color: 'var(--text-secondary)'
        }}>
          <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>Accessibility Features:</h4>
          <ul style={{ margin: 0, paddingLeft: '1rem' }}>
            <li>Voice commands and audio feedback</li>
            <li>Large text and high contrast options</li>
            <li>Haptic feedback for interactions</li>
            <li>Wheelchair accessible ride options</li>
            <li>Women-only ride options for safety</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
