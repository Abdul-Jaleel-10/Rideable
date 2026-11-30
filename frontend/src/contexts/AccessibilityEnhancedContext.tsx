import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface AccessibilityFeature {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'mobility' | 'visual' | 'hearing' | 'cognitive' | 'other';
}

interface VehicleAccessibility {
  wheelchairRamp: boolean;
  extraSpace: boolean;
  swivelSeat: boolean;
  guideDogAccess: boolean;
  hearingLoop: boolean;
  brailleSignage: boolean;
  lowFloorEntry: boolean;
  handControls: boolean;
  visualAlerts: boolean;
  audioAnnouncements: boolean;
}

interface Driver {
  id: string;
  name: string;
  rating: number;
  vehicle: {
    make: string;
    model: string;
    year: number;
    licensePlate: string;
    accessibility: VehicleAccessibility;
    interiorImages: string[];
    ar360View?: string;
  };
  accessibilityTraining: boolean;
  languages: string[];
}

interface AccessibilityEnhancedContextType {
  userAccessibilityNeeds: string[];
  availableFeatures: AccessibilityFeature[];
  compatibleDrivers: Driver[];
  aiGuidanceEnabled: boolean;
  offlineBookingEnabled: boolean;
  setUserAccessibilityNeeds: (needs: string[]) => void;
  findCompatibleDrivers: (needs: string[]) => Driver[];
  enableAIGuidance: () => void;
  disableAIGuidance: () => void;
  bookOffline: (method: 'sms' | 'call' | 'ivr', details: any) => Promise<string>;
  getWeatherForecast: () => Promise<any>;
  getTrafficPrediction: () => Promise<any>;
  getBestBookingTime: () => Promise<string>;
}

const AccessibilityEnhancedContext = createContext<AccessibilityEnhancedContextType | undefined>(undefined);

export const useAccessibilityEnhanced = () => {
  const context = useContext(AccessibilityEnhancedContext);
  if (!context) {
    throw new Error('useAccessibilityEnhanced must be used within AccessibilityEnhancedProvider');
  }
  return context;
};

interface AccessibilityEnhancedProviderProps {
  children: ReactNode;
}

export const AccessibilityEnhancedProvider: React.FC<AccessibilityEnhancedProviderProps> = ({ children }) => {
  const [userAccessibilityNeeds, setUserAccessibilityNeeds] = useState<string[]>([]);
  const [aiGuidanceEnabled, setAiGuidanceEnabled] = useState(true);
  const [offlineBookingEnabled, setOfflineBookingEnabled] = useState(true);

  const availableFeatures: AccessibilityFeature[] = [
    {
      id: 'wheelchair_ramp',
      name: 'Wheelchair Ramp',
      description: 'Vehicle equipped with wheelchair ramp for easy access',
      icon: '♿',
      category: 'mobility'
    },
    {
      id: 'extra_space',
      name: 'Extra Space',
      description: 'Additional room for mobility aids and equipment',
      icon: '📏',
      category: 'mobility'
    },
    {
      id: 'swivel_seat',
      name: 'Swivel Seat',
      description: 'Rotating seat for easier transfer',
      icon: '🔄',
      category: 'mobility'
    },
    {
      id: 'guide_dog_access',
      name: 'Guide Dog Access',
      description: 'Vehicle allows service animals',
      icon: '🐕‍🦺',
      category: 'visual'
    },
    {
      id: 'hearing_loop',
      name: 'Hearing Loop',
      description: 'Induction loop system for hearing aids',
      icon: '🔊',
      category: 'hearing'
    },
    {
      id: 'braille_signage',
      name: 'Braille Signage',
      description: 'Tactile indicators and braille labels',
      icon: '⠃',
      category: 'visual'
    },
    {
      id: 'low_floor_entry',
      name: 'Low Floor Entry',
      description: 'Reduced step height for easier boarding',
      icon: '📐',
      category: 'mobility'
    },
    {
      id: 'hand_controls',
      name: 'Hand Controls',
      description: 'Manual controls for passengers with limited mobility',
      icon: '✋',
      category: 'mobility'
    },
    {
      id: 'visual_alerts',
      name: 'Visual Alerts',
      description: 'LED indicators and visual notifications',
      icon: '💡',
      category: 'hearing'
    },
    {
      id: 'audio_announcements',
      name: 'Audio Announcements',
      description: 'Clear voice announcements for stops and directions',
      icon: '📢',
      category: 'visual'
    }
  ];

  // Mock driver data with accessibility features
  const compatibleDrivers: Driver[] = [
    {
      id: 'driver_1',
      name: 'Rajesh Kumar',
      rating: 4.9,
      vehicle: {
        make: 'Toyota',
        model: 'Hiace Accessible',
        year: 2022,
        licensePlate: 'KA-01-AB-1234',
        accessibility: {
          wheelchairRamp: true,
          extraSpace: true,
          swivelSeat: false,
          guideDogAccess: true,
          hearingLoop: true,
          brailleSignage: true,
          lowFloorEntry: true,
          handControls: false,
          visualAlerts: true,
          audioAnnouncements: true
        },
        interiorImages: [
          '/images/vehicle-interior-1.jpg',
          '/images/vehicle-ramp.jpg',
          '/images/vehicle-space.jpg'
        ],
        ar360View: '/ar/vehicle-1-360.json'
      },
      accessibilityTraining: true,
      languages: ['English', 'Hindi', 'Kannada']
    },
    {
      id: 'driver_2',
      name: 'Priya Sharma',
      rating: 4.8,
      vehicle: {
        make: 'Mahindra',
        model: 'Bolero Neo Plus',
        year: 2023,
        licensePlate: 'KA-02-CD-5678',
        accessibility: {
          wheelchairRamp: false,
          extraSpace: true,
          swivelSeat: true,
          guideDogAccess: true,
          hearingLoop: false,
          brailleSignage: false,
          lowFloorEntry: true,
          handControls: true,
          visualAlerts: false,
          audioAnnouncements: true
        },
        interiorImages: [
          '/images/vehicle-interior-2.jpg',
          '/images/vehicle-swivel.jpg'
        ]
      },
      accessibilityTraining: true,
      languages: ['English', 'Hindi']
    },
    {
      id: 'driver_3',
      name: 'Mohammed Ali',
      rating: 4.7,
      vehicle: {
        make: 'Tata',
        model: 'Winger Accessible',
        year: 2021,
        licensePlate: 'KA-03-EF-9012',
        accessibility: {
          wheelchairRamp: true,
          extraSpace: true,
          swivelSeat: true,
          guideDogAccess: true,
          hearingLoop: true,
          brailleSignage: true,
          lowFloorEntry: true,
          handControls: true,
          visualAlerts: true,
          audioAnnouncements: true
        },
        interiorImages: [
          '/images/vehicle-interior-3.jpg',
          '/images/vehicle-full-access.jpg'
        ],
        ar360View: '/ar/vehicle-3-360.json'
      },
      accessibilityTraining: true,
      languages: ['English', 'Hindi', 'Urdu']
    }
  ];

  const findCompatibleDrivers = (needs: string[]): Driver[] => {
    if (needs.length === 0) return compatibleDrivers;

    return compatibleDrivers.filter(driver => {
      const vehicle = driver.vehicle.accessibility;
      
      return needs.every(need => {
        switch (need) {
          case 'wheelchair_ramp':
            return vehicle.wheelchairRamp;
          case 'extra_space':
            return vehicle.extraSpace;
          case 'swivel_seat':
            return vehicle.swivelSeat;
          case 'guide_dog_access':
            return vehicle.guideDogAccess;
          case 'hearing_loop':
            return vehicle.hearingLoop;
          case 'braille_signage':
            return vehicle.brailleSignage;
          case 'low_floor_entry':
            return vehicle.lowFloorEntry;
          case 'hand_controls':
            return vehicle.handControls;
          case 'visual_alerts':
            return vehicle.visualAlerts;
          case 'audio_announcements':
            return vehicle.audioAnnouncements;
          default:
            return true;
        }
      });
    });
  };

  const enableAIGuidance = () => {
    setAiGuidanceEnabled(true);
  };

  const disableAIGuidance = () => {
    setAiGuidanceEnabled(false);
  };

  const bookOffline = async (method: 'sms' | 'call' | 'ivr', details: any): Promise<string> => {
    // Simulate offline booking API call
    return new Promise((resolve) => {
      setTimeout(() => {
        const bookingId = `OFFLINE_${Date.now()}`;
        console.log(`Offline booking via ${method}:`, details);
        resolve(bookingId);
      }, 2000);
    });
  };

  const getWeatherForecast = async () => {
    // Mock weather API
    return {
      current: {
        condition: 'partly_cloudy',
        temperature: 28,
        humidity: 65,
        visibility: 'good'
      },
      forecast: [
        { time: '14:00', condition: 'sunny', temperature: 30, rain_chance: 10 },
        { time: '15:00', condition: 'partly_cloudy', temperature: 29, rain_chance: 20 },
        { time: '16:00', condition: 'cloudy', temperature: 27, rain_chance: 40 },
        { time: '17:00', condition: 'light_rain', temperature: 25, rain_chance: 70 }
      ]
    };
  };

  const getTrafficPrediction = async () => {
    // Mock traffic API
    return {
      current_conditions: 'moderate',
      predicted_conditions: [
        { time: '14:00', condition: 'light', delay_minutes: 5 },
        { time: '15:00', condition: 'moderate', delay_minutes: 12 },
        { time: '16:00', condition: 'heavy', delay_minutes: 25 },
        { time: '17:00', condition: 'very_heavy', delay_minutes: 40 }
      ],
      best_time_window: '14:00-14:30',
      avoid_time_window: '16:30-18:00'
    };
  };

  const getBestBookingTime = async (): Promise<string> => {
    const weather = await getWeatherForecast();
    const traffic = await getTrafficPrediction();
    
    // Simple algorithm to find best time
    const currentHour = new Date().getHours();
    const recommendations = [];
    
    for (let hour = currentHour; hour < currentHour + 4; hour++) {
      const timeStr = `${hour}:00`;
      const weatherScore = weather.forecast.find(f => f.time.startsWith(`${hour}:`))?.rain_chance || 0;
      const trafficScore = traffic.predicted_conditions.find(t => t.time.startsWith(`${hour}:`))?.delay_minutes || 0;
      
      const totalScore = (100 - weatherScore) + (60 - trafficScore);
      recommendations.push({ time: timeStr, score: totalScore });
    }
    
    recommendations.sort((a, b) => b.score - a.score);
    return recommendations[0].time;
  };

  // Load user preferences
  useEffect(() => {
    const savedNeeds = localStorage.getItem('userAccessibilityNeeds');
    if (savedNeeds) {
      setUserAccessibilityNeeds(JSON.parse(savedNeeds));
    }
  }, []);

  // Save user preferences
  useEffect(() => {
    localStorage.setItem('userAccessibilityNeeds', JSON.stringify(userAccessibilityNeeds));
  }, [userAccessibilityNeeds]);

  return (
    <AccessibilityEnhancedContext.Provider
      value={{
        userAccessibilityNeeds,
        availableFeatures,
        compatibleDrivers: findCompatibleDrivers(userAccessibilityNeeds),
        aiGuidanceEnabled,
        offlineBookingEnabled,
        setUserAccessibilityNeeds,
        findCompatibleDrivers,
        enableAIGuidance,
        disableAIGuidance,
        bookOffline,
        getWeatherForecast,
        getTrafficPrediction,
        getBestBookingTime
      }}
    >
      {children}
    </AccessibilityEnhancedContext.Provider>
  );
};
