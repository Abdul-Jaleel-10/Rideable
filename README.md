# Rideable - Accessible Ride-Sharing Platform

A modern, accessible ride-sharing application built with React, TypeScript, Node.js, and Google Maps integration.

## Features

### 🚗 Core Ride-Sharing
- **Interactive Map Booking**: Book rides using Google Maps with location search and autocomplete
- **Multiple Ride Types**: Standard, Shared, and Premium ride options
- **Real-time Tracking**: Live map tracking of your ride with driver location
- **Route Visualization**: See your pickup and destination with estimated time and fare

### ♿ Accessibility Features
- **Large Text Support**: Adjustable text sizes for better readability
- **High Contrast Mode**: Enhanced visual contrast for better visibility
- **Haptic Feedback**: Touch feedback for interactions
- **Voice Commands**: Audio feedback and voice assistance
- **Wheelchair Accessible**: Filter for wheelchair-accessible vehicles
- **Women-Only Rides**: Safety feature for women passengers

### 💳 Payment & Wallet
- **Digital Wallet**: Add money and manage your balance
- **Multiple Payment Methods**: Wallet, UPI, and Card payments
- **Transaction History**: Track all your payments and rides

### 🔐 Authentication & Security
- **Secure Login/Registration**: JWT-based authentication
- **Emergency SOS**: Quick access to emergency services
- **Driver Verification**: Verified driver profiles with ratings

## Google Maps Integration

### Components Created
1. **GoogleMap**: Main map component with markers and directions
2. **LocationSearch**: Autocomplete location search with current location detection
3. **RideMapBooking**: Complete map-based ride booking interface
4. **RideTracking**: Real-time ride tracking with live map updates

### Features
- **Interactive Maps**: Click to select pickup/destination locations
- **Location Autocomplete**: Search for places with Google Places API
- **Route Calculation**: Automatic distance and time estimation
- **Current Location**: GPS-based location detection
- **Fare Estimation**: Dynamic pricing based on distance and ride type

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- Google Maps API Key

### 1. Google Maps API Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable the following APIs:
   - Maps JavaScript API
   - Places API
   - Geocoding API
   - Directions API
4. Create credentials (API Key)
5. Restrict the API key to your domain (recommended)

### 2. Frontend Setup
```bash
cd frontend
npm install
```

Create `.env` file in frontend directory:
```bash
cp .env.example .env
```

Update `.env` with your Google Maps API key:
```
REACT_APP_GOOGLE_MAPS_API_KEY=your_actual_api_key_here
REACT_APP_API_BASE_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

### 3. Backend Setup
```bash
cd backend
npm install
```

Create `.env` file in backend directory:
```
JWT_SECRET=your_jwt_secret_here
PORT=5000
```

### 4. Running the Application

Start backend server:
```bash
cd backend
npm start
```

Start frontend development server:
```bash
cd frontend
npm start
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## Project Structure

```
rideable/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── GoogleMap.tsx          # Main map component
│   │   │   ├── LocationSearch.tsx     # Location autocomplete
│   │   │   ├── RideMapBooking.tsx     # Map-based booking
│   │   │   ├── RideTracking.tsx       # Real-time tracking
│   │   │   └── ...
│   │   ├── contexts/
│   │   │   ├── AuthContext.tsx        # Authentication state
│   │   │   ├── AccessibilityContext.tsx # Accessibility features
│   │   │   └── ThemeContext.tsx       # Theme management
│   │   ├── pages/
│   │   │   ├── UserPage.tsx           # Main user dashboard
│   │   │   ├── LoginPage.tsx          # Login interface
│   │   │   └── RegisterPage.tsx       # Registration
│   │   └── config/
│   │       └── maps.ts                # Maps configuration
│   └── package.json
├── backend/
│   ├── routes/
│   │   ├── auth.js                    # Authentication routes
│   │   ├── rides.js                   # Ride management
│   │   └── ...
│   ├── models/
│   │   ├── User.js                    # User model
│   │   ├── Ride.js                    # Ride model
│   │   └── ...
│   ├── middleware/
│   │   └── auth.js                    # JWT authentication
│   ├── data/                          # JSON file storage
│   └── server.js                      # Express server
└── README.md
```

## Usage

### Booking a Ride
1. **Map View**: Use the interactive map to select pickup and destination
2. **Location Search**: Type addresses or use current location
3. **Ride Type**: Choose between Standard (₹18/km), Shared (₹12/km), or Premium (₹25/km)
4. **Fare Estimation**: See real-time fare calculation based on route
5. **Book**: Confirm your ride and wait for driver assignment

### Accessibility Features
- Enable large text in settings for better readability
- Turn on haptic feedback for touch responses
- Use voice commands for audio assistance
- Filter for wheelchair-accessible vehicles
- Enable women-only rides for safety

### Tracking Your Ride
- View real-time driver location on map
- See estimated arrival time
- Contact driver directly
- Emergency SOS button for safety

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile
- `POST /api/auth/wallet/add` - Add money to wallet

### Rides
- `POST /api/rides` - Create new ride
- `GET /api/rides` - Get user rides
- `GET /api/rides/:id` - Get specific ride
- `PUT /api/rides/:id` - Update ride status

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support or questions, please contact the development team or create an issue in the repository.
