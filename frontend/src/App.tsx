import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AccessibilityProvider } from './contexts/AccessibilityContext';
import { I18nProvider } from './contexts/I18nContext';
import { VoiceProvider } from './contexts/VoiceContext';
import { AccessibilityEnhancedProvider } from './contexts/AccessibilityEnhancedContext';
import './App.css';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import UserPage from './pages/UserPage';
import DriverPage from './pages/DriverPage';
import AdminPage from './pages/AdminPage';
import AccessibilityBookingPage from './pages/AccessibilityBookingPage';
import AccessibilityPage from './pages/AccessibilityPage';
import TrackRidePage from './pages/TrackRidePage';
import BookingConfirmationPage from './pages/BookingConfirmationPage';
import HistoryPage from './pages/HistoryPage';

// Import components
import Navbar from './components/Navbar';
import RideableChatbot from './components/RideableChatbot';

const App: React.FC = () => {
  return (
    <Router>
      <ThemeProvider>
        <AccessibilityProvider>
          <I18nProvider>
            <VoiceProvider>
              <AccessibilityEnhancedProvider>
                <AuthProvider>
                <div className="app">
                  <Navbar />
                  <main className="main-content">
                    <Routes>
                      <Route path="/" element={<Navigate to="/login" replace />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/user" element={<UserPage />} />
                      <Route path="/driver" element={<DriverPage />} />
                      <Route path="/admin" element={<AdminPage />} />
                      <Route path="/accessibility" element={<AccessibilityPage />} />
                      <Route path="/accessibility-booking" element={<AccessibilityBookingPage onBack={() => window.history.back()} />} />
                      <Route path="/confirm" element={<BookingConfirmationPage />} />
                      <Route path="/track" element={<TrackRidePage />} />
                      <Route path="/history" element={<HistoryPage />} />
                    </Routes>
                  </main>
                  <RideableChatbot />
                </div>
                </AuthProvider>
              </AccessibilityEnhancedProvider>
            </VoiceProvider>
          </I18nProvider>
        </AccessibilityProvider>
      </ThemeProvider>
    </Router>
  );
};

export default App;