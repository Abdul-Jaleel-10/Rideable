import React, { useEffect, useState } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useI18n } from '../contexts/I18nContext';
import api from '../services/api';
import { Heart, Plus, Phone, Trash2, XCircle } from 'lucide-react';

const EmergencyContacts: React.FC = () => {
  const { settings, triggerHaptic, speak } = useAccessibility();
  const { t } = useI18n();
  const [contacts, setContacts] = useState<any[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', phone: '', relationship: '' });

  const loadContacts = () => {
    api
      .get('/disability/emergency-contacts')
      .then((res) => {
        if (Array.isArray(res.data?.data)) setContacts(res.data.data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadContacts();
  }, []);

  const handleAddContact = async () => {
    if (!newContact.name || !newContact.phone || !newContact.relationship) {
      triggerHaptic('heavy');
      alert(t('emg.alert_fill_all'));
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/disability/emergency-contacts', newContact);
      if (res.data?.data) {
        setContacts((prev) => [...prev, res.data.data]);
      } else {
        loadContacts();
      }
      setNewContact({ name: '', phone: '', relationship: '' });
      setShowAddForm(false);
      triggerHaptic('medium');
      if (settings.voiceCommands) {
        speak(t('emg.voice_added').replace('{name}', newContact.name));
      }
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to add contact');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteContact = async (id: string) => {
    try {
      const res = await api.delete(`/disability/emergency-contacts/${id}`);
      if (Array.isArray(res.data?.data)) {
        setContacts(res.data.data);
      } else {
        setContacts((prev) => prev.filter((c) => c.id !== id));
      }
      triggerHaptic('medium');
      if (settings.voiceCommands) speak(t('emg.voice_deleted'));
    } catch {
      alert('Failed to remove contact');
    }
  };

  return (
    <div className="emergency-contacts">
      <div className="contacts-header mb-4">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Heart size={24} />
          {t('emg.title')}
        </h2>
        <p style={{ color: 'var(--text-secondary)' }}>{t('emg.subtitle')}</p>
      </div>

      <div className="add-contact-section mb-4">
        <button
          className="btn"
          onClick={() => {
            setShowAddForm(!showAddForm);
            triggerHaptic('light');
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Plus size={18} />
          {t('emg.add_contact_btn')}
        </button>
      </div>

      {showAddForm && (
        <div className="add-contact-form card mb-4">
          <h3 style={{ marginBottom: '1rem' }}>{t('emg.add_contact_title')}</h3>
          <div className="form-grid grid grid-3" style={{ gap: '1rem', marginBottom: '1rem' }}>
            <div className="form-group">
              <label className="input-label">{t('emg.field.name')}</label>
              <input
                type="text"
                className="input"
                placeholder={t('emg.placeholder.name')}
                value={newContact.name}
                onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="input-label">{t('emg.field.phone')}</label>
              <input
                type="tel"
                className="input"
                placeholder={t('emg.placeholder.phone')}
                value={newContact.phone}
                onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="input-label">{t('emg.field.relationship')}</label>
              <select
                className="input"
                value={newContact.relationship}
                onChange={(e) => setNewContact({ ...newContact, relationship: e.target.value })}
              >
                <option value="">{t('emg.rel.select')}</option>
                <option value="Family">{t('emg.rel.family')}</option>
                <option value="Friend">{t('emg.rel.friend')}</option>
                <option value="Colleague">{t('emg.rel.colleague')}</option>
                <option value="Neighbor">{t('emg.rel.neighbor')}</option>
                <option value="Other">{t('emg.rel.other')}</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button className="btn" onClick={handleAddContact} disabled={saving}>
              {saving ? 'Saving...' : t('emg.save_contact')}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => {
                setShowAddForm(false);
                setNewContact({ name: '', phone: '', relationship: '' });
              }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <XCircle size={16} />
              <span>{t('common.close')}</span>
            </button>
          </div>
        </div>
      )}

      <div className="contacts-list">
        {contacts.length === 0 ? (
          <div className="card text-center">
            <Heart size={48} style={{ color: 'var(--text-secondary)', margin: '0 auto 1rem' }} />
            <h3>{t('emg.empty_title')}</h3>
            <p>{t('emg.empty_desc')}</p>
          </div>
        ) : (
          <div className="contacts-grid grid grid-2">
            {contacts.map((contact) => (
              <div key={contact.id} className="contact-card card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div>
                    <h3 style={{ margin: '0 0 0.25rem 0' }}>{contact.name}</h3>
                    <p style={{ margin: '0 0 0.25rem 0', color: 'var(--text-secondary)' }}>{contact.relationship}</p>
                    <p style={{ margin: 0, color: 'var(--primary-color)', fontWeight: 600 }}>{contact.phone}</p>
                  </div>
                  <button className="btn btn-secondary" style={{ padding: '0.5rem' }} onClick={() => handleDeleteContact(contact.id)}>
                    <Trash2 size={16} />
                  </button>
                </div>
                <a
                  href={`tel:${contact.phone}`}
                  className="btn"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', textDecoration: 'none' }}
                >
                  <Phone size={16} />
                  {t('emg.call_now')}
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default EmergencyContacts;
