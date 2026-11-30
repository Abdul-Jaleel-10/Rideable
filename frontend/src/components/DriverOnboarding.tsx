import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { Car, FileText, Upload, CheckCircle } from 'lucide-react';

const VEHICLE_CATEGORIES = [
  {
    category: 'car' as const,
    label: 'Car',
    types: [
      { id: 'standard_car', name: 'Standard Car', bodyType: 'sedan', capacity: 4 },
      { id: 'premium_car', name: 'Premium Car', bodyType: 'suv', capacity: 4 },
      { id: 'shared_car', name: 'Shared Car', bodyType: 'hatchback', capacity: 4 },
    ],
  },
  {
    category: 'auto' as const,
    label: 'Auto Rickshaw',
    types: [
      { id: 'standard_auto', name: 'Standard Auto', bodyType: 'auto_rickshaw', capacity: 3 },
      { id: 'shared_auto', name: 'Shared Auto', bodyType: 'auto_rickshaw', capacity: 4 },
    ],
  },
  {
    category: 'bike' as const,
    label: 'Bike Taxi',
    types: [{ id: 'bike_taxi', name: 'Bike Taxi', bodyType: 'bike', capacity: 1 }],
  },
];

const DriverOnboarding: React.FC = () => {
  const { settings, triggerHaptic, speak } = useAccessibility();
  const { user, updateProfile } = useAuth();
  const navigate = useNavigate();

  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [existingDriver, setExistingDriver] = useState<any>(null);

  const [formData, setFormData] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    licenseNumber: '',
    licenseExpiry: '',
    vehicleCategory: 'car' as 'car' | 'auto' | 'bike',
    vehicleType: 'standard_car',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: String(new Date().getFullYear()),
    vehicleColor: '',
    plateNumber: '',
    bodyType: 'sedan',
    capacity: 4,
    docLicense: 'uploaded_license.pdf',
    docInsurance: 'uploaded_insurance.pdf',
    docRegistration: 'uploaded_rc.pdf',
    docBackground: 'uploaded_bg.pdf',
  });

  useEffect(() => {
    api
      .get('/drivers/profile')
      .then((res) => {
        if (res.data?.data) setExistingDriver(res.data.data);
      })
      .catch(() => {});
  }, []);

  const steps = [
    { id: 1, title: 'Personal Info', icon: FileText },
    { id: 2, title: 'License Details', icon: FileText },
    { id: 3, title: 'Vehicle & Category', icon: Car },
    { id: 4, title: 'Documents', icon: Upload },
    { id: 5, title: 'Submit', icon: CheckCircle },
  ];

  const handleCategoryChange = (cat: 'car' | 'auto' | 'bike') => {
    const group = VEHICLE_CATEGORIES.find((g) => g.category === cat);
    const firstType = group?.types[0];
    setFormData((prev) => ({
      ...prev,
      vehicleCategory: cat,
      vehicleType: firstType?.id || prev.vehicleType,
      bodyType: firstType?.bodyType || prev.bodyType,
      capacity: firstType?.capacity || prev.capacity,
    }));
  };

  const handleVehicleTypeChange = (typeId: string) => {
    const group = VEHICLE_CATEGORIES.find((g) => g.category === formData.vehicleCategory);
    const found = group?.types.find((t) => t.id === typeId);
    setFormData((prev) => ({
      ...prev,
      vehicleType: typeId,
      bodyType: found?.bodyType || prev.bodyType,
      capacity: found?.capacity || prev.capacity,
    }));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    triggerHaptic('light');
  };

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
      triggerHaptic('medium');
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      triggerHaptic('medium');
    }
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!formData.licenseNumber || !formData.licenseExpiry || !formData.vehicleMake || !formData.vehicleModel || !formData.plateNumber) {
      setErrorMsg('Please fill in license number, expiry date, vehicle make, model, and plate number.');
      return;
    }

    setSubmitting(true);
    triggerHaptic('heavy');

    try {
      await api.post('/drivers/register', {
        licenseNumber: formData.licenseNumber,
        licenseExpiry: formData.licenseExpiry,
        vehicleCategory: formData.vehicleCategory,
        vehicleType: formData.vehicleType,
        vehicleDetails: {
          make: formData.vehicleMake,
          model: formData.vehicleModel,
          year: Number(formData.vehicleYear),
          color: formData.vehicleColor || 'White',
          plateNumber: formData.plateNumber,
          type: formData.bodyType,
          capacity: Number(formData.capacity),
        },
        documents: {
          license: formData.docLicense,
          insurance: formData.docInsurance,
          registration: formData.docRegistration,
          backgroundCheck: formData.docBackground,
        },
      });

      if (settings.voiceCommands) {
        speak('Driver registration submitted successfully.');
      }

      // Sync user profile so role='driver' reflects immediately
      await updateProfile({ name: formData.fullName || user?.name }).catch(() => {});
      localStorage.setItem('driverOnboardingSubmitted', 'true');
      localStorage.setItem(
        'flashMessage',
        'Driver profile registered! Awaiting admin verification (or already eligible if auto-verified).'
      );
      window.alert('Driver registration saved to MongoDB!');
      navigate('/driver', { replace: true });
    } catch (err: any) {
      const apiErr = err?.response?.data?.errors?.[0]?.msg || err?.response?.data?.message || 'Driver registration failed';
      setErrorMsg(apiErr);
    } finally {
      setSubmitting(false);
    }
  };

  if (existingDriver) {
    return (
      <div className="card" style={{ padding: '1.5rem' }}>
        <h2 style={{ marginTop: 0 }}>Driver Profile Registered</h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          Category: <strong style={{ textTransform: 'capitalize' }}>{existingDriver.vehicleCategory}</strong> · Type:{' '}
          <strong style={{ textTransform: 'capitalize' }}>{existingDriver.vehicleType?.replace(/_/g, ' ')}</strong> · Status:{' '}
          <strong style={{ color: existingDriver.isVerified ? 'var(--success-color)' : 'var(--warning-color)' }}>
            {existingDriver.isVerified ? 'Verified' : 'Pending Admin Verification'}
          </strong>
        </p>
        <p style={{ color: 'var(--text-secondary)' }}>
          Vehicle: {existingDriver.vehicleDetails?.year} {existingDriver.vehicleDetails?.make}{' '}
          {existingDriver.vehicleDetails?.model} ({existingDriver.vehicleDetails?.plateNumber})
        </p>
      </div>
    );
  }

  const activeTypes = VEHICLE_CATEGORIES.find((g) => g.category === formData.vehicleCategory)?.types || [];

  return (
    <div className="driver-onboarding">
      <div className="onboarding-header mb-4">
        <h2>Driver Onboarding</h2>
        <p>Complete your driver registration and choose Car, Auto Rickshaw, or Bike Taxi</p>
      </div>

      {/* Progress Steps */}
      <div className="progress-steps mb-4">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted = currentStep > step.id;
            return (
              <div key={step.id} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '50%',
                      background: isCompleted ? 'var(--success-color)' : isActive ? 'var(--primary-color)' : 'var(--border-color)',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '0.4rem',
                    }}
                  >
                    {isCompleted ? <CheckCircle size={18} /> : <Icon size={18} />}
                  </div>
                  <span style={{ fontSize: '0.78rem', fontWeight: isActive ? 600 : 400 }}>{step.title}</span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    style={{
                      width: '100%',
                      height: '2px',
                      background: isCompleted ? 'var(--success-color)' : 'var(--border-color)',
                      margin: '0 0.5rem',
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="step-container card">
        {currentStep === 1 && (
          <div>
            <h3>Personal Information</h3>
            <div className="form-grid grid grid-2" style={{ gap: '1rem' }}>
              <div className="form-group">
                <label className="input-label">Full Name</label>
                <input name="fullName" className="input" value={formData.fullName} onChange={handleInputChange} />
              </div>
              <div className="form-group">
                <label className="input-label">Phone Number</label>
                <input name="phone" className="input" value={formData.phone} onChange={handleInputChange} />
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div>
            <h3>License Details</h3>
            <div className="form-grid grid grid-2" style={{ gap: '1rem' }}>
              <div className="form-group">
                <label className="input-label">License Number *</label>
                <input
                  name="licenseNumber"
                  className="input"
                  placeholder="e.g., DL-0420110012345"
                  value={formData.licenseNumber}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="form-group">
                <label className="input-label">License Expiry Date *</label>
                <input
                  type="date"
                  name="licenseExpiry"
                  className="input"
                  value={formData.licenseExpiry}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div>
            <h3>Vehicle Category & Details</h3>
            <div className="form-grid grid grid-2" style={{ gap: '1rem' }}>
              <div className="form-group">
                <label className="input-label">Vehicle Category *</label>
                <select
                  className="input"
                  value={formData.vehicleCategory}
                  onChange={(e) => handleCategoryChange(e.target.value as 'car' | 'auto' | 'bike')}
                >
                  {VEHICLE_CATEGORIES.map((c) => (
                    <option key={c.category} value={c.category}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="input-label">Service Option *</label>
                <select
                  className="input"
                  value={formData.vehicleType}
                  onChange={(e) => handleVehicleTypeChange(e.target.value)}
                >
                  {activeTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (Capacity: {t.capacity})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="input-label">Make *</label>
                <input
                  name="vehicleMake"
                  className="input"
                  placeholder="e.g., Bajaj, Maruti, Honda"
                  value={formData.vehicleMake}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label className="input-label">Model *</label>
                <input
                  name="vehicleModel"
                  className="input"
                  placeholder="e.g., RE Compact, Dzire, Activa"
                  value={formData.vehicleModel}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label className="input-label">Year *</label>
                <input
                  type="number"
                  name="vehicleYear"
                  className="input"
                  value={formData.vehicleYear}
                  onChange={handleInputChange}
                  min="2000"
                  max={new Date().getFullYear() + 1}
                />
              </div>
              <div className="form-group">
                <label className="input-label">Color</label>
                <input
                  name="vehicleColor"
                  className="input"
                  placeholder="e.g., Yellow/Green, White"
                  value={formData.vehicleColor}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label className="input-label">Plate Number *</label>
                <input
                  name="plateNumber"
                  className="input"
                  placeholder="e.g., KA-01-AB-1234"
                  value={formData.plateNumber}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label className="input-label">Passenger Capacity</label>
                <input
                  type="number"
                  name="capacity"
                  className="input"
                  value={formData.capacity}
                  onChange={handleInputChange}
                  min="1"
                  max="7"
                />
              </div>
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <div>
            <h3>Documents Reference</h3>
            <div className="form-grid grid grid-2" style={{ gap: '1rem' }}>
              <div className="form-group">
                <label className="input-label">Driving License Document ID</label>
                <input name="docLicense" className="input" value={formData.docLicense} onChange={handleInputChange} />
              </div>
              <div className="form-group">
                <label className="input-label">Registration Certificate (RC)</label>
                <input name="docRegistration" className="input" value={formData.docRegistration} onChange={handleInputChange} />
              </div>
              <div className="form-group">
                <label className="input-label">Insurance Certificate</label>
                <input name="docInsurance" className="input" value={formData.docInsurance} onChange={handleInputChange} />
              </div>
              <div className="form-group">
                <label className="input-label">Background Verification</label>
                <input name="docBackground" className="input" value={formData.docBackground} onChange={handleInputChange} />
              </div>
            </div>
          </div>
        )}

        {currentStep === 5 && (
          <div>
            <h3>Review & Submit</h3>
            <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius)', marginBottom: '1rem' }}>
              <p><strong>License:</strong> {formData.licenseNumber} (Exp: {formData.licenseExpiry})</p>
              <p><strong>Category / Service:</strong> {formData.vehicleCategory.toUpperCase()} — {formData.vehicleType.replace(/_/g, ' ')}</p>
              <p>
                <strong>Vehicle:</strong> {formData.vehicleYear} {formData.vehicleMake} {formData.vehicleModel} ({formData.plateNumber}) ·{' '}
                {formData.capacity} passenger capacity
              </p>
            </div>
            {errorMsg && <div style={{ color: 'var(--error-color)', fontWeight: 600 }}>{errorMsg}</div>}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem' }}>
        <button className="btn btn-secondary" onClick={handlePrevious} disabled={currentStep === 1}>
          Previous
        </button>
        {currentStep < steps.length ? (
          <button className="btn" onClick={handleNext}>
            Next
          </button>
        ) : (
          <button className="btn btn-success" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Driver Application'}
          </button>
        )}
      </div>
    </div>
  );
};

export default DriverOnboarding;
