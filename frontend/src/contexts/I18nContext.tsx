import React, { createContext, useContext, useMemo } from 'react';
import { useAccessibility } from './AccessibilityContext';

type Dict = Record<string, string>;

const en: Dict = {
  'app.name': 'Rideable',
  'nav.user': 'User',
  'nav.driver': 'Driver',
  'nav.accessibility': 'Accessibility',
  'nav.login': 'Login',
  'nav.register': 'Register',
  'nav.logout': 'Logout',
  'nav.history': 'History',
  'theme.switch.to_dark': 'Switch to dark theme',
  'theme.switch.to_light': 'Switch to light theme',

  'login.title': 'Welcome Back',
  'login.subtitle': 'Sign in to your account to continue',
  'login.email': 'Email Address',
  'login.password': 'Password',
  'login.placeholder.email': 'Enter your email',
  'login.placeholder.password': 'Enter your password',
  'login.submit': 'Sign In',
  'login.no_account': "Don't have an account?",
  'login.sign_up_here': 'Sign up here',
  'login.accessibility.title': 'Accessibility Features:',
  'login.accessibility.voice': 'Voice commands and audio feedback',
  'login.accessibility.text': 'Large text options',
  'login.accessibility.haptic': 'Haptic feedback for interactions',
  'login.accessibility.wheelchair': 'Wheelchair accessible ride options',

  'register.title': 'Create Account',
  'register.subtitle': 'Join Rideable and start your journey',
  'register.name': 'Full Name',
  'register.phone': 'Phone Number',
  'register.account_type': 'Account Type',
  'register.password': 'Password',
  'register.confirm_password': 'Confirm Password',
  'register.submit': 'Create Account',
  'register.have_account': 'Already have an account?',
  'register.sign_in_here': 'Sign in here',

  // Booking Confirmation
  'booking.title': 'Booking Confirmed',
  'booking.details': 'Your Ride Details',
  'booking.status': 'Booking Status',
  'booking.status.confirmed': 'Confirmed',
  'booking.driver.assigning': 'Assigning Driver',
  'booking.driver.assigned': 'Driver Assigned',
  'booking.driver.finding': 'Finding the best driver for you...',
  'booking.driver.unavailable': 'Driver details not available.',
  'booking.pickup': 'Pickup',
  'booking.destination': 'Destination',
  'booking.duration': 'Est. Duration',
  'booking.fare': 'Est. Fare',
  'booking.eta': 'ETA',
  'booking.min': 'min',
  'booking.start_tracking': 'Start Tracking',
  'booking.cancel_ride': 'Cancel Ride',
  'booking.go_home': 'Go to Home',
  'booking.cancelled.title': 'Booking Cancelled',
  'booking.cancelled.msg': 'Your booking has been cancelled.',
  'common.close': 'Close',
  'common.ok': 'OK',
  'booking.missing': 'No ride details were provided. Returning to Home.',
  'common.go_home': 'Go Home',
  // Enhancements
  'booking.share': 'Share Ride',
  'booking.map_preview': 'Map Preview',
  'booking.verification_code': 'Verification Code',
  'booking.scan_qr': 'Scan this QR to verify with driver',
  'booking.copied': 'Copied to clipboard',
  // User Page
  'user.welcome': 'Welcome back, {name}!',
  'user.choose_ride': 'Choose your ride and get going',
  'tabs.book': 'Book Ride',
  'tabs.track': 'Track Ride',
  'tabs.history': 'Ride History',
  'tabs.payments': 'Payments',
  'cta.accessible.title': 'Need Accessible transportation?',
  'cta.accessible.desc': 'Book rides with wheelchair ramps, extra space, guide dog access, and more accessibility features',
  'cta.accessible.button': 'Book Accessible Ride',
  'user.no_active_ride_title': 'No Active Ride',
  'user.no_active_ride_text': "You don't have any active rides at the moment.",
  'user.book_ride_btn': 'Book a Ride',
  'quick.cancel_active_ride': 'Cancel Active Ride',
  'sos.title': 'Emergency SOS',
  // Ride Card
  'ride.price': 'Price',
  'ride.eta': 'ETA',
  'ride.features': 'Features',
  'ride.select': 'Select {name}',
  // Ride Tracking
  'track.title': 'Track Your Ride',
  'track.pickup': 'Pickup',
  'track.dropoff': 'Drop-off',
  'track.eta': 'ETA',
  'track.distance': 'Distance',
  'track.fare': 'Fare',
  'track.cancel': 'Cancel Ride',
  'track.emergency': 'Emergency'
};

// Extra pages
en['history.title'] = 'Ride History';
en['common.loading'] = 'Loading...';
en['history.empty'] = 'No rides yet.';
en['history.rebook'] = 'Rebook';
en['history.share'] = 'Share';
en['history.rate_title'] = 'Rate your ride';
en['history.submit'] = 'Submit';
en['track_page.no_ride_title'] = 'No Ride To Track';
en['track_page.no_ride_msg'] = "We couldn't find a ride to track. Please book a ride first.";
en['booking.in_progress'] = 'Booking In Progress';
en['accessibility.header'] = 'Accessibility & Safety';
en['accessibility.subtitle_full'] = 'Customize your experience for better accessibility and safety';
en['accessibility.tab.settings'] = 'Accessibility Settings';
en['accessibility.tab.emergency'] = 'Emergency Contacts';
en['accessibility.tab.women_only'] = 'Women Only Rides';
// Ride Map Booking (EN)
en['ride_map.title'] = 'Book Your Ride';
en['ride_map.subtitle'] = 'Choose your pickup and destination to get started';
en['ride_map.trip_details'] = 'Trip Details';
en['ride_map.pickup_label'] = 'Pickup Location';
en['ride_map.pickup_placeholder'] = 'Where are you?';
en['ride_map.destination_label'] = 'Destination';
en['ride_map.destination_placeholder'] = 'Where to?';
en['ride_map.choose_ride'] = 'Choose Your Ride';
en['ride_map.type.shared'] = 'Shared';
en['ride_map.type.standard'] = 'Standard';
en['ride_map.type.premium'] = 'Premium';
en['ride_map.map_title'] = 'Interactive Map';
en['ride_map.summary_title'] = 'Your Trip Summary';
en['ride_map.calculating'] = 'Calculating your perfect route...';
en['ride_map.calculating_short'] = 'Calculating...';
en['ride_map.distance'] = 'Distance';
en['ride_map.km'] = 'km';
en['ride_map.duration'] = 'Duration';
en['ride_map.min'] = 'mins';
en['ride_map.estimated_fare'] = 'Estimated Fare';
en['ride_map.clear_all'] = 'Clear All';
en['ride_map.book_ride'] = 'Book Ride';
// Location Search (EN)
en['loc_search.placeholder'] = 'Enter location';
en['loc_search.use_current'] = 'Use current location';
// Navbar tooltips (EN)
en['nav.go_back'] = 'Go back';
en['nav.go_home'] = 'Home';
en['nav.mic.start'] = 'Start voice commands';
en['nav.mic.stop'] = 'Stop listening';
en['nav.speaker.play_welcome'] = 'Play welcome message';
en['nav.app_home_title'] = 'Rideable Home';
// Payments (EN)
en['pay.title'] = 'Payment Options';
en['pay.subtitle'] = 'Manage your payment methods and wallet';
en['pay.wallet'] = 'Rideable Wallet';
en['pay.wallet_desc'] = 'Your digital wallet balance';
en['pay.upi'] = 'UPI Payment';
en['pay.upi_desc'] = 'Pay using UPI apps like PhonePe, Google Pay';
en['pay.card'] = 'Credit/Debit Card';
en['pay.card_desc'] = 'Pay using your bank card';
en['pay.available_balance'] = 'Available Balance';
en['pay.manage_wallet'] = 'Manage Wallet';
en['pay.setup_payment'] = 'Setup Payment';
en['pay.add_money_title'] = 'Add Money to Wallet';
en['pay.amount_label'] = 'Amount (₹)';
en['pay.amount_placeholder'] = 'Enter amount';
en['pay.add_money_btn'] = 'Add Money';
en['pay.quick_amounts'] = 'Quick amounts:';
en['pay.recent_txn'] = 'Recent Transactions';
en['pay.no_txn'] = 'No transactions yet';
en['pay.alert_invalid_amount'] = 'Please enter a valid amount';
en['pay.alert_add_failed'] = 'Failed to add money to wallet';
en['pay.voice_added'] = 'Added ₹{amount} to your wallet successfully';
// Admin
en['admin.header'] = 'Admin Dashboard';
en['admin.subtitle'] = 'Manage and monitor the Rideable platform';
en['admin.tab.overview'] = 'Overview';
en['admin.tab.users'] = 'Users';
en['admin.tab.drivers'] = 'Drivers';
en['admin.tab.rides'] = 'Rides';
en['admin.tab.payments'] = 'Payments';
en['admin.access_denied'] = 'Access Denied';
en['admin.access_denied_msg'] = 'You need admin privileges to access this page.';
// Voice Control (EN)
en['vc.label.language'] = 'Language';
en['vc.label.speech'] = 'Speech';
en['vc.start'] = 'Voice';
en['vc.stop'] = 'Stop';
en['vc.select_language'] = 'Select Language';
en['vc.current'] = 'Current';
en['vc.change_language'] = 'Change Language';
en['vc.speech_disabled'] = 'Speech feedback disabled';
en['vc.lang_changed'] = 'Language changed to {name}';
en['vc.listening_title'] = 'Listening for voice commands...';
en['vc.suggestion.book'] = '"Book a ride"';
en['vc.suggestion.track'] = '"Track my ride"';
en['vc.suggestion.history'] = '"Ride history"';
en['vc.suggestion.emergency'] = '"Emergency"';
en['vc.speech_not_supported'] = 'Speech synthesis is not supported';
en['vc.disable_speech'] = 'Disable speech feedback';
en['vc.enable_speech'] = 'Enable speech feedback';
en['vc.stop_voice'] = 'Stop voice recognition';
en['vc.start_voice'] = 'Start voice commands';
// Accessibility Booking
en['ab.header'] = 'Accessible Ride Booking';
en['ab.find_rides'] = 'Find rides that match your accessibility needs';
en['ab.tab.smart'] = 'Smart Booking';
en['ab.tab.offline'] = 'Offline Booking';
en['ab.online'] = 'Online - Smart booking available';
en['ab.offline'] = 'Offline - Using offline booking options';

// Minimal Hindi translations; others will fallback to English
const hi: Dict = {
  'app.name': 'राइडेबल',
  'nav.user': 'यूज़र',
  'nav.driver': 'ड्राइवर',
  'nav.accessibility': 'एक्सेसिबिलिटी',
  'nav.login': 'लॉगिन',
  'nav.register': 'रजिस्टर',
  'nav.logout': 'लॉगआउट',
  'nav.history': 'इतिहास',
  'theme.switch.to_dark': 'डार्क थीम पर स्विच करें',
  'theme.switch.to_light': 'लाइट थीम पर स्विच करें',

  'login.title': 'वापसी पर स्वागत है',
  'login.subtitle': 'जारी रखने के लिए अपने खाते में साइन इन करें',
  'login.email': 'ईमेल पता',
  'login.password': 'पासवर्ड',
  'login.placeholder.email': 'अपना ईमेल दर्ज करें',
  'login.placeholder.password': 'अपना पासवर्ड दर्ज करें',
  'login.submit': 'साइन इन',
  'login.no_account': 'क्या आपका खाता नहीं है?',
  'login.sign_up_here': 'यहाँ साइन अप करें',
  'login.accessibility.title': 'सुलभता सुविधाएँ:',
  'login.accessibility.voice': 'वॉइस कमांड और ऑडियो फीडबैक',
  'login.accessibility.text': 'बड़ा टेक्स्ट विकल्प',
  'login.accessibility.haptic': 'इंटरैक्शन के लिए हैप्टिक फीडबैक',
  'login.accessibility.wheelchair': 'व्हीलचेयर सुलभ राइड विकल्प',

  'register.title': 'खाता बनाएँ',
  'register.subtitle': 'राइडेबल से जुड़ें और अपनी यात्रा शुरू करें',
  'register.name': 'पूरा नाम',
  'register.phone': 'फ़ोन नंबर',
  'register.account_type': 'खाते का प्रकार',
  'register.password': 'पासवर्ड',
  'register.confirm_password': 'पासवर्ड की पुष्टि करें',
  'register.submit': 'खाता बनाएँ',
  'register.have_account': 'क्या पहले से खाता है?',
  'register.sign_in_here': 'यहाँ साइन इन करें',

  // Booking Confirmation
  'booking.title': 'बुकिंग की पुष्टि हो गई',
  'booking.details': 'आपकी सवारी का विवरण',
  'booking.status': 'बुकिंग की स्थिति',
  'booking.status.confirmed': 'पुष्ट',
  'booking.driver.assigning': 'ड्राइवर असाइन किया जा रहा है',
  'booking.driver.assigned': 'ड्राइवर असाइन हो गया',
  'booking.driver.finding': 'आपके लिए सबसे अच्छा ड्राइवर खोजा जा रहा है...',
  'booking.driver.unavailable': 'ड्राइवर विवरण उपलब्ध नहीं है।',
  'booking.pickup': 'पिकअप',
  'booking.destination': 'गंतव्य',
  'booking.duration': 'अनुमानित समय',
  'booking.fare': 'अनुमानित किराया',
  'booking.eta': 'अनुमानित आगमन',
  'booking.min': 'मिनट',
  'booking.start_tracking': 'ट्रैकिंग शुरू करें',
  'booking.cancel_ride': 'राइड रद्द करें',
  'booking.go_home': 'होम पर जाएँ',
  'booking.cancelled.title': 'बुकिंग रद्द',
  'booking.cancelled.msg': 'आपकी बुकिंग रद्द कर दी गई है।',
  'common.close': 'बंद करें',
  'common.ok': 'ठीक है',
  'booking.missing': 'कोई सवारी विवरण प्रदान नहीं किया गया। होम पर लौट रहे हैं।',
  'common.go_home': 'होम पर जाएँ',
  // Enhancements
  'booking.copy_details': 'राइड विवरण कॉपी करें',
  'booking.share': 'राइड साझा करें',
  'booking.map_preview': 'मानचित्र पूर्वावलोकन',
  'booking.verification_code': 'सत्यापन कोड',
  'booking.scan_qr': 'ड्राइवर से सत्यापित करने के लिए इस QR को स्कैन करें',
  'booking.copied': 'क्लिपबोर्ड में कॉपी किया गया',
  // User Page
  'user.welcome': 'वापसी पर स्वागत है, {name}!',
  'user.choose_ride': 'अपनी सवारी चुनें और निकलें',
  'tabs.book': 'राइड बुक करें',
  'tabs.track': 'राइड ट्रैक करें',
  'tabs.history': 'राइड इतिहास',
  'tabs.payments': 'भुगतान',
  'cta.accessible.title': 'सुलभ परिवहन चाहिए?',
  'cta.accessible.desc': 'व्हीलचेयर रैंप, अतिरिक्त स्थान, गाइड डॉग एक्सेस और अन्य सुलभता सुविधाओं के साथ राइड बुक करें',
  'cta.accessible.button': 'सुलभ राइड बुक करें',
  'user.no_active_ride_title': 'कोई सक्रिय राइड नहीं',
  'user.no_active_ride_text': 'इस समय आपकी कोई सक्रिय राइड नहीं है।',
  'user.book_ride_btn': 'राइड बुक करें',
  'quick.cancel_active_ride': 'सक्रिय राइड रद्द करें',
  'sos.title': 'आपातकालीन एसओएस',
  // Ride Card
  'ride.price': 'कीमत',
  'ride.eta': 'अनुमानित समय',
  'ride.features': 'विशेषताएँ',
  'ride.select': 'चुनें {name}',
  // Ride Tracking
  'track.title': 'अपनी राइड ट्रैक करें',
  'track.pickup': 'पिकअप',
  'track.dropoff': 'ड्रॉप-ऑफ',
  'track.eta': 'अनुमानित आगमन',
  'track.distance': 'दूरी',
  'track.fare': 'किराया',
  'track.cancel': 'राइड रद्द करें',
  'track.emergency': 'आपातकाल'
};

// Extra pages (Hindi)
hi['history.title'] = 'सवारी इतिहास';
hi['common.loading'] = 'लोड हो रहा है...';
hi['history.empty'] = 'अभी तक कोई सवारी नहीं।';
hi['history.rebook'] = 'फिर से बुक करें';
hi['history.share'] = 'साझा करें';
hi['history.rate_title'] = 'अपनी सवारी को रेट करें';
hi['history.submit'] = 'जमा करें';
hi['track_page.no_ride_title'] = 'ट्रैक करने के लिए कोई सवारी नहीं';
hi['track_page.no_ride_msg'] = 'हम ट्रैक करने के लिए कोई सवारी नहीं ढूंढ पाए। कृपया पहले सवारी बुक करें।';
hi['booking.in_progress'] = 'बुकिंग प्रगति पर है';
hi['accessibility.header'] = 'अभिगम्यता और सुरक्षा';
hi['accessibility.subtitle_full'] = 'बेहतर अभिगम्यता और सुरक्षा के लिए अपने अनुभव को अनुकूलित करें';
hi['accessibility.tab.settings'] = 'अभिगम्यता सेटिंग्स';
hi['accessibility.tab.emergency'] = 'आपातकालीन संपर्क';
hi['accessibility.tab.women_only'] = 'केवल महिलाओं के लिए सवारी';
// Ride Map Booking (HI)
hi['ride_map.title'] = 'अपनी सवारी बुक करें';
hi['ride_map.subtitle'] = 'शुरू करने के लिए अपना पिकअप और गंतव्य चुनें';
hi['ride_map.trip_details'] = 'यात्रा विवरण';
hi['ride_map.pickup_label'] = 'पिकअप स्थान';
hi['ride_map.pickup_placeholder'] = 'आप कहाँ हैं?';
hi['ride_map.destination_label'] = 'गंतव्य';
hi['ride_map.destination_placeholder'] = 'कहाँ जाना है?';
hi['ride_map.choose_ride'] = 'अपनी सवारी चुनें';
hi['ride_map.type.shared'] = 'शेयर्ड';
hi['ride_map.type.standard'] = 'स्टैंडर्ड';
hi['ride_map.type.premium'] = 'प्रीमियम';
hi['ride_map.map_title'] = 'इंटरएक्टिव मैप';
hi['ride_map.summary_title'] = 'आपकी यात्रा का सारांश';
hi['ride_map.calculating'] = 'आपके लिए सर्वोत्तम मार्ग की गणना हो रही है...';
hi['ride_map.calculating_short'] = 'गणना हो रही है...';
hi['ride_map.distance'] = 'दूरी';
hi['ride_map.km'] = 'किमी';
hi['ride_map.duration'] = 'समय';
hi['ride_map.min'] = 'मिनट';
hi['ride_map.estimated_fare'] = 'अनुमानित किराया';
hi['ride_map.clear_all'] = 'सभी साफ करें';
hi['ride_map.book_ride'] = 'सवारी बुक करें';
// Location Search (HI)
hi['loc_search.placeholder'] = 'स्थान दर्ज करें';
hi['loc_search.use_current'] = 'वर्तमान स्थान का उपयोग करें';
// Navbar tooltips (HI)
hi['nav.go_back'] = 'वापस जाएँ';
hi['nav.go_home'] = 'होम';
hi['nav.mic.start'] = 'वॉइस कमांड शुरू करें';
hi['nav.mic.stop'] = 'सुनना बंद करें';
hi['nav.speaker.play_welcome'] = 'वेलकम संदेश चलाएँ';
hi['nav.app_home_title'] = 'राइडेबल होम';
// Payments (HI)
hi['pay.title'] = 'भुगतान विकल्प';
hi['pay.subtitle'] = 'अपने भुगतान तरीकों और वॉलेट का प्रबंधन करें';
hi['pay.wallet'] = 'राइडेबल वॉलेट';
hi['pay.wallet_desc'] = 'आपके डिजिटल वॉलेट का बैलेंस';
hi['pay.upi'] = 'यूपीआई भुगतान';
hi['pay.upi_desc'] = 'PhonePe, Google Pay जैसे UPI ऐप से भुगतान करें';
hi['pay.card'] = 'क्रेडिट/डेबिट कार्ड';
hi['pay.card_desc'] = 'अपने बैंक कार्ड से भुगतान करें';
hi['pay.available_balance'] = 'उपलब्ध शेष राशि';
hi['pay.manage_wallet'] = 'वॉलेट प्रबंधित करें';
hi['pay.setup_payment'] = 'भुगतान सेटअप';
hi['pay.add_money_title'] = 'वॉलेट में पैसे जोड़ें';
hi['pay.amount_label'] = 'राशि (₹)';
hi['pay.amount_placeholder'] = 'राशि दर्ज करें';
hi['pay.add_money_btn'] = 'पैसे जोड़ें';
hi['pay.quick_amounts'] = 'त्वरित राशि:';
hi['pay.recent_txn'] = 'हाल के लेनदेन';
hi['pay.no_txn'] = 'अभी कोई लेनदेन नहीं';
hi['pay.alert_invalid_amount'] = 'कृपया मान्य राशि दर्ज करें';
hi['pay.alert_add_failed'] = 'वॉलेट में पैसा जोड़ने में विफल';
hi['pay.voice_added'] = '₹{amount} आपके वॉलेट में सफलतापूर्वक जोड़ा गया';
// Admin (Hindi)
hi['admin.header'] = 'एडमिन डैशबोर्ड';
hi['admin.subtitle'] = 'राइडेबल प्लेटफ़ॉर्म का प्रबंधन और निगरानी करें';
hi['admin.tab.overview'] = 'ओवरव्यू';
hi['admin.tab.users'] = 'उपयोगकर्ता';
hi['admin.tab.drivers'] = 'ड्राइवर';
hi['admin.tab.rides'] = 'राइड्स';
hi['admin.tab.payments'] = 'भुगतान';
hi['admin.access_denied'] = 'पहुँच अस्वीकृत';
hi['admin.access_denied_msg'] = 'इस पेज तक पहुँचने के लिए आपको एडमिन अधिकार चाहिए।';
// Accessibility Booking (Hindi)
hi['ab.header'] = 'सुगम राइड बुकिंग';
hi['ab.find_rides'] = 'अपनी अभिगम्यता आवश्यकताओं से मेल खाने वाली सवारी खोजें';
hi['ab.tab.smart'] = 'स्मार्ट बुकिंग';
hi['ab.tab.offline'] = 'ऑफ़लाइन बुकिंग';
hi['ab.online'] = 'ऑनलाइन - स्मार्ट बुकिंग उपलब्ध';
hi['ab.offline'] = 'ऑफ़लाइन - ऑफ़लाइन बुकिंग विकल्पों का उपयोग हो रहा है';

// Minimal Tamil translations; others will fallback to English
const ta: Dict = {
  'app.name': 'ரைடபிள்',
  'nav.user': 'பயனர்',
  'nav.driver': 'டிரைவர்',
  'nav.accessibility': 'அணுகல்',
  'nav.login': 'உள்நுழை',
  'nav.register': 'பதிவு',
  'nav.logout': 'வெளியேறு',
  'nav.history': 'வரலாறு',
  'theme.switch.to_dark': 'டார்க் தீமுக்கு மாற்று',
  'theme.switch.to_light': 'லைட் தீமுக்கு மாற்று',

  // Login / Register
  'login.title': 'மீண்டும் வரவேற்கிறோம்',
  'login.subtitle': 'தொடர உங்களின் கணக்கில் உள்நுழைக',
  'login.email': 'மின்னஞ்சல் முகவரி',
  'login.password': 'கடவுச்சொல்',
  'login.placeholder.email': 'உங்கள் மின்னஞ்சலை உள்ளிடவும்',
  'login.placeholder.password': 'உங்கள் கடவுச்சொல்லை உள்ளிடவும்',
  'login.submit': 'உள்நுழை',
  'login.no_account': 'கணக்கு இல்லையா?',
  'login.sign_up_here': 'இங்கு பதிவு செய்யவும்',
  'login.accessibility.title': 'அணுகல் அம்சங்கள்:',
  'login.accessibility.voice': 'குரல் கட்டளைகள் மற்றும் ஒலி கருத்துகள்',
  'login.accessibility.text': 'பெரிய உரை விருப்பங்கள்',
  'login.accessibility.haptic': 'இணைய நடவடிக்கைகளுக்கான அதிர்வு கருத்துகள்',
  'login.accessibility.wheelchair': 'சக்கர நாற்காலிக்கு ஏற்ற சவாரி விருப்பங்கள்',

  'register.title': 'கணக்கை உருவாக்கவும்',
  'register.subtitle': 'ரைடபிளுடன் சேர்ந்து உங்கள் பயணத்தை தொடங்குங்கள்',
  'register.name': 'முழு பெயர்',
  'register.phone': 'தொலைபேசி எண்',
  'register.account_type': 'கணக்கு வகை',
  'register.password': 'கடவுச்சொல்',
  'register.confirm_password': 'கடவுச்சொல்லை உறுதிப்படுத்தவும்',
  'register.submit': 'கணக்கை உருவாக்கவும்',
  'register.have_account': 'ஏற்கனவே கணக்கு உள்ளதா?',
  'register.sign_in_here': 'இங்கு உள்நுழைக',

  // Booking Confirmation
  'booking.title': 'பதிவு உறுதிப்படுத்தப்பட்டது',
  'booking.details': 'உங்கள் சவாரி விவரங்கள்',
  'booking.status': 'பதிவின் நிலை',
  'booking.status.confirmed': 'உறுதி',
  'booking.driver.assigning': 'டிரைவர் ஒதுக்கப்படுகிறது',
  'booking.driver.assigned': 'டிரைவர் ஒதுக்கப்பட்டுள்ளார்',
  'booking.driver.finding': 'உங்களுக்கு சிறந்த டிரைவரை தேடுகின்றோம்...',
  'booking.driver.unavailable': 'டிரைவர் விவரங்கள் இல்லை.',
  'booking.pickup': 'பிக்கப்',
  'booking.destination': 'இலக்கு',
  'booking.duration': 'மதிப்பிடப்பட்ட காலம்',
  'booking.fare': 'மதிப்பிடப்பட்ட கட்டணம்',
  'booking.eta': 'வருகை நேரம்',
  'booking.min': 'நிமி',
  'booking.start_tracking': 'காண்க தொடங்கு',
  'booking.cancel_ride': 'சவாரியை ரத்து செய்க',
  'booking.go_home': 'முகப்புக்கு செல்',
  'booking.cancelled.title': 'பதிவு ரத்து செய்யப்பட்டது',
  'booking.cancelled.msg': 'உங்கள் பதிவு ரத்து செய்யப்பட்டது.',
  'common.close': 'மூடு',
  'common.ok': 'சரி',
  'booking.missing': 'சவாரி விவரங்கள் இல்லை. முகப்பிற்கு திரும்புகின்றோம்.',
  'common.go_home': 'முகப்பிற்கு செல்',
  'booking.copy_details': 'சவாரி விவரங்களை நகலெடு',
  'booking.share': 'சவாரியை பகிர்',
  'booking.map_preview': 'வரைபட முன்னோட்டம்',
  'booking.verification_code': 'சரிபார்ப்பு குறியீடு',
  'booking.scan_qr': 'டிரைவருடன் சரிபார்க்க இந்த QR ஐ ஸ்கேன் செய்யவும்',
  'booking.copied': 'கிளிப்போர்டுக்கு நகலெடுக்கப்பட்டது',

  // User Page
  'user.welcome': 'மீண்டும் வரவேற்கிறோம், {name}!',
  'user.choose_ride': 'உங்களின் சவாரியை தேர்ந்தெடுத்து தொடங்குங்கள்',
  'tabs.book': 'சவாரி பதிவு',
  'tabs.track': 'சவாரி கண்காணிப்பு',
  'tabs.history': 'சவாரி வரலாறு',
  'tabs.payments': 'கட்டணங்கள்',
  'cta.accessible.title': 'அணுகலுக்கான போக்குவரவு தேவையா?',
  'cta.accessible.desc': 'சக்கர நாற்காலி ரேம்ப், கூடுதல் இடம், வழிகாட்டி நாய் அணுகல் போன்ற அம்சங்களுடன் சவாரிகளை பதிவு செய்யுங்கள்',
  'cta.accessible.button': 'அணுகலுக்கான சவாரி பதிவு செய்க',
  'user.no_active_ride_title': 'செயலில் உள்ள சவாரி இல்லை',
  'user.no_active_ride_text': 'தற்போது உங்களுக்கு செயலில் உள்ள சவாரி இல்லை.',
  'user.book_ride_btn': 'சவாரி பதிவு',
  'quick.cancel_active_ride': 'செயலில் உள்ள சவாரியை ரத்து செய்க',
  'sos.title': 'அவசர உதவி',

  // Ride Card
  'ride.price': 'கட்டணம்',
  'ride.eta': 'வருகை நேரம்',
  'ride.features': 'அம்சங்கள்',
  'ride.select': '{name} தேர்ந்தெடுக்கவும்',

  // Ride Tracking
  'track.title': 'உங்கள் சவாரியை கண்காணிக்க',
  'track.pickup': 'பிக்கப்',
  'track.dropoff': 'இறக்குமிடம்',
  'track.eta': 'வருகை நேரம்',
  'track.distance': 'தூரம்',
  'track.fare': 'கட்டணம்',
  'track.cancel': 'சவாரியை ரத்து செய்க',
  'track.emergency': 'அவசரம்'
};

// Extra pages (Tamil)
ta['history.title'] = 'சவாரி வரலாறு';
ta['common.loading'] = 'ஏற்றப்படுகிறது...';
ta['history.empty'] = 'இன்னும் சவாரிகள் இல்லை.';
ta['history.rebook'] = 'மீண்டும் பதிவு';
ta['history.share'] = 'பகிர்';
ta['history.rate_title'] = 'உங்கள் சவாரியை மதிப்பிடுங்கள்';
ta['history.submit'] = 'சமர்ப்பிக்கவும்';
ta['track_page.no_ride_title'] = 'கண்காணிக்க சவாரி இல்லை';
ta['track_page.no_ride_msg'] = 'கண்காணிக்க எந்த சவாரியும் இல்லை. முதலில் ஒரு சவாரியை பதிவு செய்யவும்.';
ta['booking.in_progress'] = 'பதிவு நடைபெறுகிறது';
ta['accessibility.header'] = 'அணுகல் மற்றும் பாதுகாப்பு';
ta['accessibility.subtitle_full'] = 'மேம்பட்ட அணுகல் மற்றும் பாதுகாப்பிற்காக உங்கள் அனுபவத்தை தனிப்பயனாக்கவும்';
ta['accessibility.tab.settings'] = 'அணுகல் அமைப்புகள்';
ta['accessibility.tab.emergency'] = 'அவசர தொடர்புகள்';
ta['accessibility.tab.women_only'] = 'பெண்களுக்கு மட்டும் சவாரிகள்';
// Ride Map Booking (TA)
ta['ride_map.title'] = 'உங்கள் சவாரியை பதிவு செய்யுங்கள்';
ta['ride_map.subtitle'] = 'தொடங்க பிக்கப் மற்றும் இலக்கைத் தேர்ந்தெடுக்கவும்';
ta['ride_map.trip_details'] = 'பயண விவரங்கள்';
ta['ride_map.pickup_label'] = 'பிக்கப் இடம்';
ta['ride_map.pickup_placeholder'] = 'நீங்கள் எங்கே?';
ta['ride_map.destination_label'] = 'இலக்கு';
ta['ride_map.destination_placeholder'] = 'எங்கு செல்ல?';
ta['ride_map.choose_ride'] = 'உங்கள் சவாரியைத் தேர்வு செய்யுங்கள்';
ta['ride_map.type.shared'] = 'பகிர்வு';
ta['ride_map.type.standard'] = 'ஸ்டாண்டர்டு';
ta['ride_map.type.premium'] = 'ப்ரீமியம்';
ta['ride_map.map_title'] = 'இணைய வரைபடம்';
ta['ride_map.summary_title'] = 'உங்கள் பயண சுருக்கம்';
ta['ride_map.calculating'] = 'உங்களுக்கு சிறந்த பாதையை கணக்கிடுகிறது...';
ta['ride_map.calculating_short'] = 'கணக்கிடப்படுகிறது...';
ta['ride_map.distance'] = 'தூரம்';
ta['ride_map.km'] = 'கிமீ';
ta['ride_map.duration'] = 'கால அளவு';
ta['ride_map.min'] = 'நிமி';
ta['ride_map.estimated_fare'] = 'மதிப்பிடப்பட்ட கட்டணம்';
ta['ride_map.clear_all'] = 'அனைத்தையும் அழிக்கவும்';
ta['ride_map.book_ride'] = 'சவாரி பதிவு';
// Location Search (TA)
ta['loc_search.placeholder'] = 'இடத்தை உள்ளிடவும்';
ta['loc_search.use_current'] = 'தற்போதைய இடத்தைப் பயன்படுத்தவும்';
// Navbar tooltips (TA)
ta['nav.go_back'] = 'பின்னுக்கு செல்ல';
ta['nav.go_home'] = 'முகப்பு';
ta['nav.mic.start'] = 'குரல் கட்டளைகளை தொடங்கு';
ta['nav.mic.stop'] = 'கேட்பதை நிறுத்து';
ta['nav.speaker.play_welcome'] = 'வரவேற்புச் செய்தியை இயக்கு';
ta['nav.app_home_title'] = 'ரைடபிள் முகப்பு';
// Payments (TA)
ta['pay.title'] = 'கட்டண விருப்பங்கள்';
ta['pay.subtitle'] = 'உங்கள் கட்டண முறைகள் மற்றும் வாலட்டைக் நிர்வகிக்கவும்';
ta['pay.wallet'] = 'ரைடபிள் வாலட்';
ta['pay.wallet_desc'] = 'உங்கள் டிஜிட்டல் வாலட் இருப்பு';
ta['pay.upi'] = 'யூபிஐ கட்டணம்';
ta['pay.upi_desc'] = 'PhonePe, Google Pay போன்ற UPI பயன்பாடுகள் மூலம் செலுத்தவும்';
ta['pay.card'] = 'கிரெடிட்/டெபிட் கார்டு';
ta['pay.card_desc'] = 'உங்கள் வங்கி கார்டை பயன்படுத்தி செலுத்தவும்';
ta['pay.available_balance'] = 'மீதமுள்ள இருப்பு';
ta['pay.manage_wallet'] = 'வாலட்டை நிர்வகிக்கவும்';
ta['pay.setup_payment'] = 'கட்டணத்தை அமைக்கவும்';
ta['pay.add_money_title'] = 'வாலட்டில் பணம் சேர்க்கவும்';
ta['pay.amount_label'] = 'தொகை (₹)';
ta['pay.amount_placeholder'] = 'தொகையை உள்ளிடவும்';
ta['pay.add_money_btn'] = 'பணம் சேர்க்கவும்';
ta['pay.quick_amounts'] = 'விரைவான தொகைகள்:';
ta['pay.recent_txn'] = 'சமீபத்திய பரிவர்த்தனைகள்';
ta['pay.no_txn'] = 'இன்னும் பரிவர்த்தனைகள் இல்லை';
ta['pay.alert_invalid_amount'] = 'சரியான தொகையை உள்ளிடவும்';
ta['pay.alert_add_failed'] = 'வாலட்டில் பணம் சேர்க்க முடியவில்லை';
ta['pay.voice_added'] = '₹{amount} உங்கள் வாலட்டில் வெற்றிகரமாக சேர்க்கப்பட்டது';
// Admin (Tamil)
ta['admin.header'] = 'நிர்வாக டாஷ்போர்டு';
ta['admin.subtitle'] = 'ரைடபிள் தளத்தை நிர்வகித்து கண்காணிக்கவும்';
ta['admin.tab.overview'] = 'மேலோட்டம்';
ta['admin.tab.users'] = 'பயனர்கள்';
ta['admin.tab.drivers'] = 'டிரைவர்கள்';
ta['admin.tab.rides'] = 'சவாரிகள்';
ta['admin.tab.payments'] = 'கட்டணங்கள்';
ta['admin.access_denied'] = 'அணுகல் மறுக்கப்பட்டது';
ta['admin.access_denied_msg'] = 'இந்தப் பக்கத்தை அணுக நிர்வாக உரிமைகள் தேவை.';
// Accessibility Booking (Tamil)
ta['ab.header'] = 'அணுகலுக்கான சவாரி பதிவு';
ta['ab.find_rides'] = 'உங்கள் அணுகல் தேவைகளுக்கு பொருந்தும் சவாரிகளை கண்டறியவும்';
ta['ab.tab.smart'] = 'ஸ்மார்ட் புக்கிங்';
ta['ab.tab.offline'] = 'ஆஃப்லைன் புக்கிங்';
ta['ab.online'] = 'ஆன்லைன் - ஸ்மார்ட் புக்கிங் கிடைக்கிறது';
ta['ab.offline'] = 'ஆஃப்லைன் - ஆஃப்லைன் புக்கிங் விருப்பங்கள் பயன்படுத்தப்படுகின்றன';

const dictionaries: Record<string, Dict> = { en, hi, ta };

interface I18nContextType {
  t: (key: string) => string;
  lang: string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings } = useAccessibility();
  const lang = settings.language || 'en';

  const value = useMemo(() => {
    const dict = dictionaries[lang] || dictionaries['en'];
    const fallback = dictionaries['en'];
    const t = (key: string) => dict[key] ?? fallback[key] ?? key;
    return { t, lang };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = () => {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within an I18nProvider');
  return ctx;
};
