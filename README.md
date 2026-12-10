<div align="center">

# 🚗🛺🏍️ Rideable

### Inclusive Multi-Vehicle Ride-Sharing & Smart Shared Mobility Platform

[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-61DAFB?logo=react&logoColor=black)](#tech-stack)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-339933?logo=node.js&logoColor=white)](#tech-stack)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB%20%2B%20Mongoose-47A248?logo=mongodb&logoColor=white)](#tech-stack)
[![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO-010101?logo=socket.io&logoColor=white)](#tech-stack)
[![Google Maps](https://img.shields.io/badge/Maps-Google%20Maps%20API-4285F4?logo=googlemaps&logoColor=white)](#tech-stack)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](#license)

*Safe, accessible, and affordable urban transit — uniting Cars, Indian-style Shared Autos, Bike Taxis, Accessibility-First UX, and Real-Time Tracking in one full-stack platform.*

</div>

---

## 📖 Why Rideable Was Built

Modern ride-hailing apps largely focus on single-passenger private car bookings, leaving everyday commuters, women travelers, senior citizens, and Persons with Disabilities (PwDs) underserved. **Rideable** was engineered to solve four real-world urban mobility challenges:

1. **Closing the Accessibility Divide**
   Most transport platforms treat accessibility as a hidden settings toggle rather than a core workflow. Rideable bakes **large text scaling, high-contrast modes, keyboard navigation, haptic feedback, top-bar multilingual voice commands, wheelchair-accessible vehicle filtering, and one-tap Emergency SOS** directly into the booking experience.
2. **Digitizing India's Traditional Shared-Auto & Carpool Ecosystem**
   In real Indian cities, multiple commuters heading in the same direction hop onto the same shared auto-rickshaw from different stops along a corridor and pay affordable individual segment fares. Rideable brings this model online with **directional corridor matching, real-time seat counters, concurrency-safe booking locks, individual fares, and per-passenger cancellations**.
3. **True Multi-Vehicle Choice for Every Journey**
   Instead of one-size-fits-all pricing, passengers choose across **3 vehicle categories (Car, Auto Rickshaw, Bike Taxi)** and **6 distinct ride options** tailored to trip distance, traffic congestion, luggage, and budget.
4. **Safety & Transparency by Design**
   With **Women-Only ride filtering**, **verified driver vehicle onboarding**, **driver-acceptance wait states** (rides only begin once a matching driver accepts), **Emergency SOS contact alerts**, and **centralized backend fare calculation**, both passengers and drivers get a trustworthy, accountable ride lifecycle.

---

## 🎯 Project Purpose & Audience

| Role | What Rideable Delivers |
| :--- | :--- |
| **Passengers** | Multi-vehicle booking, corridor shared rides, transparent upfront fare breakdowns, live GPS driver tracking, digital wallet & UPI/Card/Cash checkout, accessibility controls, Emergency SOS, and an AI ride assistant. |
| **Drivers** | Vehicle category selection & onboarding, online/offline availability controls, strict category-matched ride alerts, full shared-ride passenger manifests (with individual pickup/drop-off points), live navigation/location updates, and earnings analytics. |
| **Administrators** | Platform oversight for user/driver management, vehicle verification, ride monitoring, and system governance via role-based access control. |

---

## ✨ Key Features

### 1. Multi-Vehicle Booking System (3 Categories, 6 Options)
All fares, capacities, and rules are centrally governed on the backend in [`backend/config/fareConfig.js`](backend/config/fareConfig.js):

| Category | Ride Option | Max Capacity | Base Fare | Per km | Per min | Min Fare | Cancel Fee | Highlights |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Car** | **Standard Car** | 4 seats | ₹50 | ₹18 | ₹1.5 | ₹70 | ₹30 | Everyday comfortable private sedan/hatchback |
| **Car** | **Premium Car** | 4 seats | ₹80 | ₹25 | ₹2.0 | ₹120 | ₹50 | Executive rides with top-rated vehicles |
| **Car** | **Shared Car** | 4 seats | ₹30 | ₹12 | ₹1.0 | ₹50 | ₹20 | Carpool along compatible routes (**30% shared discount**) |
| **Auto** | **Standard Auto** | 3 seats | ₹25 | ₹10 | ₹0.75 | ₹40 | ₹15 | Quick neighborhood auto-rickshaw |
| **Auto** | **Shared Auto** | 4 seats | ₹15 | ₹7 | ₹0.5 | ₹20 | ₹10 | Traditional corridor shared auto (**30% shared discount**) |
| **Bike** | **Bike Taxi** | 1 seat | ₹15 | ₹8 | ₹0.5 | ₹25 | ₹10 | Solo fast two-wheeler beat-the-traffic commute |

---

### 2. Traditional Shared Auto & Shared Car Corridor Matching
Implemented in [`backend/utils/routeCompatibility.js`](backend/utils/routeCompatibility.js) and [`backend/routes/rides.js`](backend/routes/rides.js), Rideable does **not** require shared passengers to share identical start and end points:

- **Directional Corridor Compatibility**: Validates that a new passenger's travel vector aligns forward (`dotProduct >= 0`) with an existing active shared ride.
- **Detour & Proximity Bounds**: Checks pickup distance to the existing route segment (`MAX_PICKUP_DETOUR_KM = 2.0 km`) and destination proximity (`MAX_DEST_PROXIMITY_KM = 3.0 km`) using Haversine geometry.
- **Concurrency-Safe Seat Locking**: Uses atomic MongoDB updates on `seatsAvailable` and the `passengers` array to prevent overbooking when two passengers grab the last seat simultaneously.
- **Individual Economics & Control**: Calculates each passenger's individual fare from their own trip distance, maintains per-passenger payment/booking state inside the shared ride, frees up seats immediately upon individual cancellation, and blocks joining once a ride has already started or completed.

---

### 3. Strict Driver Workflow & Category Isolation
- **Vehicle Registration Required Before Going Online**: Drivers configure their vehicle category (`car`, `auto`, `bike`), ride tier (`standard_car`, `shared_auto`, `bike_taxi`, etc.), model, and license plate before going online.
- **Real-Time Fleet Visibility**: Passengers see live online driver availability counts by category on the booking screen.
- **Category-Matched Dispatch**: Car drivers only receive car requests, Auto drivers only receive auto requests, and Bike drivers only receive bike requests.
- **Explicit Acceptance Lifecycle**: Booked rides enter **`Searching for Driver`** until a matching driver accepts, preventing fake auto-started trips:
  `Searching for Driver` → `Driver Assigned` → `Driver Accepted` → `Driver Arriving` → `Driver Arrived` → `Ride Started` → `Ride Completed` *(or `Cancelled`)*

---

### 4. Interactive Google Maps & Live Tracking
- **Autocomplete & Map Pinning**: Search via Google Places or tap directly on the map (`GoogleMap`, `LocationSearch`, `RideMapBooking`).
- **Auto GPS Detection**: One-click current location lookup with graceful permission fallback.
- **Dynamic Routes & ETAs**: Real-time distance, travel time, and polyline rendering (`Directions API`).
- **Live Driver Tracking & Shared Manifests**: Real-time driver coordinates pushed via Socket.IO (`RideTracking`), displaying ordered stops for multi-passenger shared rides.

---

### 5. Accessibility, Women's Safety & Emergency SOS
- **Visual & Motor Accessibility**: Large text mode, high-contrast theme, dark/light mode, screen-reader semantics, keyboard navigation, and haptic vibration feedback.
- **Top-Bar Voice & Language Controls**: Hands-free voice command trigger and multi-language switcher mounted cleanly in the top navbar (`Navbar.tsx`, `VoiceControl.tsx`).
- **Wheelchair-Accessible Filter**: Filters specifically for wheelchair-equipped vehicles where configured.
- **Women-Only Mode**: Backend-enforced eligibility matching for women commuters.
- **Emergency SOS System**: Configure trusted emergency contacts (`EmergencyContacts.tsx`) and trigger instant SOS alerts (`SOSButton.tsx`) with live feedback.

---

### 6. Payments, Wallet, Notifications & AI Assistant
- **Wallet & Multi-Method Payments**: Digital wallet top-ups, Wallet balance deduction, UPI, Card, and Cash checkout with persisted transaction records in the `payments` collection and automatic refund handling on cancellations.
- **Real-Time Notification Bell**: Persistent MongoDB notifications + instant Socket.IO alerts for bookings, driver acceptance, arrivals, cancellations, shared co-passenger joins, and payments.
- **Rideable AI Chatbot**: Built-in floating conversational assistant (`RideableChatbot.tsx` → `/api/chat`) powered by Groq LLM (`openai/gpt-oss-20b`) when `GROQ_API_KEY` is provided.
- **Web & Mobile Friendly (PWA)**: Responsive mobile layout with `manifest.json` support so users can run and install Rideable directly on Android/iOS browsers over local Wi-Fi or USB debugging.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    U["Passenger / Driver / Admin<br/>React 18 + TypeScript + PWA"] <-->|"REST API (JWT)"| E["Express.js Server<br/>Port 5000"]
    U <-->|"WebSockets (Socket.IO)"| S["Real-Time Engine<br/>Live Tracking & Dispatch"]
    E <--> S
    E <-->|"Mongoose ODM"| M[("MongoDB<br/>users, drivers, rides,<br/>payments, notifications")]
    U <-->|"Maps, Places, Directions"| G["Google Maps Platform"]
    E <-->|"POST /api/chat"| AI["Groq LLM API<br/>(Optional AI Assistant)"]
```

---

## 📁 Project Structure

```text
Ridable-main/
├── backend/
│   ├── config/
│   │   └── fareConfig.js          # Centralized multi-vehicle pricing, capacities & rules
│   ├── middleware/                # JWT auth & role authorization middleware
│   ├── models/
│   │   ├── User.js                # Passenger/driver/admin profile, gender, wallet, SOS, accessibility
│   │   ├── Driver.js              # Vehicle category/type, details, verification, online status
│   │   ├── Ride.js                # Individual & shared ride schema, seat locks, statuses
│   │   ├── Payment.js             # Wallet, UPI, Card & Cash transaction logs
│   │   └── Notification.js        # Persistent passenger & driver alerts
│   ├── routes/
│   │   ├── auth.js                # Register, login, profile, wallet & SOS contacts
│   │   ├── vehicles.js            # Fare estimates, vehicle catalog & online driver counts
│   │   ├── rides.js               # Booking, shared route matching, accept/reject, lifecycle
│   │   ├── drivers.js             # Onboarding, vehicle selection, online toggle, earnings
│   │   ├── payments.js            # Wallet top-up, ride checkout & transaction history
│   │   ├── disability.js          # Accessibility preferences & SOS triggers
│   │   ├── notifications.js       # Notification read/unread management
│   │   ├── chat.js                # Rideable AI chatbot endpoint
│   │   └── admin.js               # Admin portal endpoints
│   ├── utils/
│   │   ├── fareCalculator.js      # Upfront & individual shared fare computation
│   │   ├── routeCompatibility.js  # Shared corridor detour & direction math
│   │   └── notificationService.js # DB + Socket.IO notification dispatcher
│   ├── config.env.example         # Backend environment template
│   ├── package.json
│   └── server.js                  # Express app, MongoDB connection & Socket.IO server
│
├── frontend/
│   ├── public/
│   │   ├── index.html
│   │   └── manifest.json          # PWA configuration for mobile web install
│   ├── src/
│   │   ├── components/            # Map, VehicleSelector, SharedRideCard, Chatbot, SOS, Navbar, etc.
│   │   ├── contexts/              # AuthContext, AccessibilityContext, ThemeContext
│   │   ├── pages/                 # UserPage, DriverDashboard, AccessibilityPage, AdminPage, HistoryPage, etc.
│   │   ├── services/              # Axios API client (api.ts) & Socket.IO client (socket.ts)
│   │   └── App.tsx
│   ├── .env.example               # Frontend environment template
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## 🛠️ Tech Stack

- **Frontend**: React `18.2`, TypeScript `4.9`, React Router v7, Axios, Socket.IO Client, Lucide Icons, Google Maps `@googlemaps/react-wrapper`
- **Backend**: Node.js, Express `4.18`, Socket.IO `4.7`, Mongoose `9.x`, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, Express Rate Limit, Express Validator
- **Database**: MongoDB (Local MongoDB Community Server / MongoDB Compass or MongoDB Atlas)
- **External Services**: Google Maps Platform (Maps JS, Places, Geocoding, Directions) & Groq API (`GROQ_API_KEY` for optional AI assistant)

---

## ⚙️ Local Setup & Installation

### Prerequisites
- **Node.js** (v16+ recommended) and **npm**
- **MongoDB** running locally (default: `mongodb://127.0.0.1:27017/rideable`) — manageable visually via **MongoDB Compass**
- **Google Maps API Key** with *Maps JavaScript API*, *Places API*, *Geocoding API*, and *Directions API* enabled
- *(Optional)* **Groq API Key** if you want to enable the Rideable AI Chatbot responses

---

### 1. Clone the Repository
```bash
git clone https://github.com/Abdul-Jaleel-10/Rideable.git
cd Rideable
```

### 2. Configure & Start the Backend
```bash
cd backend
npm install
```

Create `backend/config.env` from [`backend/config.env.example`](backend/config.env.example):
```env
PORT=5000
JWT_SECRET=your_strong_jwt_secret_here
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/rideable
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
GROQ_API_KEY=your_groq_api_key_here
DATA_DIR=./data
```

Start the backend server:
```bash
npm start
# Or for auto-reload during development:
# npm run dev
```

Verify the database health check in your browser or terminal:
`http://localhost:5000/api/health/db`

---

### 3. Configure & Start the Frontend
Open a second terminal:
```bash
cd frontend
npm install
```

Create `frontend/.env` from [`frontend/.env.example`](frontend/.env.example):
```env
REACT_APP_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
REACT_APP_API_BASE_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

Start the frontend development server:
```bash
npm start
```

Open **`http://localhost:3000`** in your browser!

---

## 📱 Running on a Mobile Phone (Web / PWA)

You can test Rideable live on a physical smartphone in two ways:

1. **Android via USB (`adb reverse`) — Easiest for GPS & Localhost**:
   Enable *USB Debugging* on your Android device, connect via USB, and run:
   ```bash
   adb reverse tcp:3000 tcp:3000
   adb reverse tcp:5000 tcp:5000
   ```
   Then open **`http://localhost:3000`** in Chrome on your phone (Chrome treats `localhost` as a secure context, so microphone/voice commands and geolocation work seamlessly).

2. **Over Same Wi-Fi Network**:
   Find your computer's local IPv4 address (e.g., `192.168.1.10`), set `REACT_APP_API_BASE_URL=http://<YOUR_PC_IP>:5000/api` and `REACT_APP_SOCKET_URL=http://<YOUR_PC_IP>:5000` in `frontend/.env`, allow ports `3000` & `5000` in Windows Firewall, and visit `http://<YOUR_PC_IP>:3000` from your phone's browser.

---

## 🔌 Core API Overview

| Prefix | Purpose |
| :--- | :--- |
| `/api/auth` | Registration, login, profile updates, wallet balance, emergency contacts |
| `/api/vehicles` | Vehicle categories, pricing metadata, upfront fare breakdown, live online driver counts |
| `/api/rides` | Create individual/shared rides, find compatible shared rides, accept/reject, live tracking, status progression, cancel & review |
| `/api/drivers` | Driver onboarding, vehicle registration, online/offline toggle, incoming ride requests, earnings |
| `/api/payments` | Wallet top-ups, payment checkout validation, transaction history |
| `/api/disability` | Accessibility preferences, accessible vehicle filters, Women-Only config, Emergency SOS trigger |
| `/api/notifications` | Fetch and mark notifications read for passengers and drivers |
| `/api/chat` | Rideable AI assistant chat endpoint |
| `/api/admin` | Admin management endpoints |
| `/api/health/db` | MongoDB connection status & health verification |

---

## 📜 License

This project is licensed under the **MIT License**.
