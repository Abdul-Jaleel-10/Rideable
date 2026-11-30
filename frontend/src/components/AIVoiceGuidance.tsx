import React, { useState, useEffect, useRef } from 'react';
import { useVoice } from '../contexts/VoiceContext';
import { useAccessibilityEnhanced } from '../contexts/AccessibilityEnhancedContext';
import { Navigation, MapPin, Clock, AlertTriangle, Volume2, VolumeX } from 'lucide-react';

interface RideProgress {
  currentLocation: google.maps.LatLngLiteral;
  destination: google.maps.LatLngLiteral;
  distanceRemaining: number; // in meters
  timeRemaining: number; // in minutes
  nextTurn?: {
    direction: 'left' | 'right' | 'straight';
    distance: number; // in meters
    streetName: string;
  };
  landmarks: string[];
  accessibilityInfo?: {
    rampSide?: 'left' | 'right';
    entranceType?: 'front' | 'side' | 'rear';
    obstacles?: string[];
    assistance?: string[];
  };
}

interface AIVoiceGuidanceProps {
  rideProgress: RideProgress;
  userNeeds: string[];
  isActive: boolean;
}

const AIVoiceGuidance: React.FC<AIVoiceGuidanceProps> = ({ 
  rideProgress, 
  userNeeds, 
  isActive 
}) => {
  const { speak, currentLanguage } = useVoice();
  const { aiGuidanceEnabled } = useAccessibilityEnhanced();
  const [lastAnnouncementTime, setLastAnnouncementTime] = useState<number>(0);
  const [guidanceEnabled, setGuidanceEnabled] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // AI guidance messages based on user needs and ride progress
  const generateGuidanceMessage = (): string => {
    const { distanceRemaining, timeRemaining, nextTurn, landmarks, accessibilityInfo } = rideProgress;
    
    // Distance-based announcements
    if (distanceRemaining <= 100) {
      let message = `We are arriving at your destination in ${Math.round(distanceRemaining)} meters.`;
      
      // Add accessibility-specific information
      if (accessibilityInfo?.rampSide) {
        message += ` The wheelchair ramp will be on the ${accessibilityInfo.rampSide} side of the vehicle.`;
      }
      
      if (accessibilityInfo?.entranceType) {
        message += ` The accessible entrance is at the ${accessibilityInfo.entranceType} of the building.`;
      }
      
      if (accessibilityInfo?.obstacles && accessibilityInfo.obstacles.length > 0) {
        message += ` Please note: ${accessibilityInfo.obstacles.join(', ')} ahead.`;
      }
      
      return message;
    }
    
    if (distanceRemaining <= 500) {
      let message = `We are 2 minutes from your drop point.`;
      
      if (landmarks.length > 0) {
        message += ` You will see ${landmarks[0]} on your approach.`;
      }
      
      if (userNeeds.includes('visual') && accessibilityInfo?.assistance) {
        message += ` ${accessibilityInfo.assistance.join(' ')}`;
      }
      
      return message;
    }
    
    if (distanceRemaining <= 1000) {
      return `We are approximately 5 minutes away from your destination. ${
        nextTurn ? `Next, we will turn ${nextTurn.direction} onto ${nextTurn.streetName}.` : ''
      }`;
    }
    
    // Turn-by-turn guidance
    if (nextTurn && nextTurn.distance <= 200) {
      return `In ${Math.round(nextTurn.distance)} meters, we will turn ${nextTurn.direction} onto ${nextTurn.streetName}.`;
    }
    
    // General progress updates
    if (timeRemaining > 5) {
      return `We are making good progress. Estimated arrival time is ${Math.round(timeRemaining)} minutes.`;
    }
    
    return '';
  };

  // Contextual guidance based on user accessibility needs
  const getContextualGuidance = (): string[] => {
    const guidance: string[] = [];
    
    if (userNeeds.includes('wheelchair_ramp')) {
      guidance.push('The vehicle is equipped with a wheelchair ramp for easy boarding and alighting.');
    }
    
    if (userNeeds.includes('guide_dog_access')) {
      guidance.push('There is ample space for your guide dog in the vehicle.');
    }
    
    if (userNeeds.includes('hearing_loop')) {
      guidance.push('The hearing loop system is active. Please ensure your hearing aid is set to T-coil mode.');
    }
    
    if (userNeeds.includes('visual_alerts')) {
      guidance.push('Visual indicators will show when we reach your destination.');
    }
    
    return guidance;
  };

  // Emergency and safety announcements
  const getSafetyAnnouncements = (): string[] => {
    const announcements: string[] = [];
    
    if (rideProgress.accessibilityInfo?.obstacles) {
      rideProgress.accessibilityInfo.obstacles.forEach(obstacle => {
        announcements.push(`Safety alert: ${obstacle} detected ahead.`);
      });
    }
    
    return announcements;
  };

  // Main guidance logic
  useEffect(() => {
    if (!isActive || !aiGuidanceEnabled || !guidanceEnabled) return;

    const now = Date.now();
    const timeSinceLastAnnouncement = now - lastAnnouncementTime;
    
    // Minimum 30 seconds between announcements to avoid spam
    if (timeSinceLastAnnouncement < 30000) return;

    const message = generateGuidanceMessage();
    if (message) {
      speak(message, currentLanguage);
      setLastAnnouncementTime(now);
    }
  }, [rideProgress, isActive, aiGuidanceEnabled, guidanceEnabled, currentLanguage, speak, lastAnnouncementTime]);

  // Periodic contextual guidance
  useEffect(() => {
    if (!isActive || !aiGuidanceEnabled || !guidanceEnabled) return;

    intervalRef.current = setInterval(() => {
      const contextualMessages = getContextualGuidance();
      const safetyMessages = getSafetyAnnouncements();
      
      const allMessages = [...contextualMessages, ...safetyMessages];
      
      if (allMessages.length > 0) {
        const randomMessage = allMessages[Math.floor(Math.random() * allMessages.length)];
        speak(randomMessage, currentLanguage);
      }
    }, 120000); // Every 2 minutes

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isActive, aiGuidanceEnabled, guidanceEnabled, userNeeds, currentLanguage, speak]);

  // Emergency announcements (immediate)
  useEffect(() => {
    const safetyMessages = getSafetyAnnouncements();
    if (safetyMessages.length > 0) {
      safetyMessages.forEach(message => {
        speak(`Important: ${message}`, currentLanguage);
      });
    }
  }, [rideProgress.accessibilityInfo?.obstacles, currentLanguage, speak]);

  if (!isActive) return null;

  return (
    <div className="ai-voice-guidance" style={{
      position: 'fixed',
      bottom: '20px',
      left: '20px',
      background: 'rgba(0, 0, 0, 0.8)',
      color: 'white',
      padding: '1rem',
      borderRadius: 'var(--border-radius)',
      maxWidth: '300px',
      zIndex: 1000,
      backdropFilter: 'blur(10px)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <Navigation size={16} />
        <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>AI Voice Guidance</span>
        <button
          onClick={() => setGuidanceEnabled(!guidanceEnabled)}
          style={{
            background: 'none',
            border: 'none',
            color: 'white',
            cursor: 'pointer',
            marginLeft: 'auto'
          }}
        >
          {guidanceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
      </div>
      
      <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
          <MapPin size={12} />
          <span>{Math.round(rideProgress.distanceRemaining)}m remaining</span>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
          <Clock size={12} />
          <span>{Math.round(rideProgress.timeRemaining)} min ETA</span>
        </div>
        
        {rideProgress.nextTurn && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Navigation size={12} />
            <span>Turn {rideProgress.nextTurn.direction} in {Math.round(rideProgress.nextTurn.distance)}m</span>
          </div>
        )}
      </div>
      
      {rideProgress.accessibilityInfo?.rampSide && (
        <div style={{
          marginTop: '0.5rem',
          padding: '0.5rem',
          background: 'rgba(0, 212, 255, 0.2)',
          borderRadius: '4px',
          fontSize: '0.8rem'
        }}>
          ♿ Ramp on {rideProgress.accessibilityInfo.rampSide} side
        </div>
      )}
      
      {rideProgress.accessibilityInfo?.obstacles && rideProgress.accessibilityInfo.obstacles.length > 0 && (
        <div style={{
          marginTop: '0.5rem',
          padding: '0.5rem',
          background: 'rgba(255, 193, 7, 0.2)',
          borderRadius: '4px',
          fontSize: '0.8rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <AlertTriangle size={12} />
          <span>Obstacles ahead</span>
        </div>
      )}
    </div>
  );
};

export default AIVoiceGuidance;
