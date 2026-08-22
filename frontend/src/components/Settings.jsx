import React, { useState, useEffect } from 'react';
import { User, Mail, Globe, ShieldAlert, Check, RefreshCw, Coins, Sparkles } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';

export default function Settings({ token, user, onUpdateUser, onLogout }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [language, setLanguage] = useState('en');
  const [photoUrl, setPhotoUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const { currency, setCurrency, currencies } = useCurrency();
  const { addToast } = useToast();

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setLanguage(user.language || 'en');
      setPhotoUrl(user.photo_url || '');
    }
  }, [user]);

  const handleRandomizeAvatar = () => {
    const randomSeed = Math.random().toString(36).substring(2, 9);
    setPhotoUrl(`https://api.dicebear.com/7.x/adventurer/svg?seed=${randomSeed}`);
    addToast('New avatar generated! 🎨', 'sparkle');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    try {
      const res = await fetch('http://localhost:5000/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, email, language, photo_url: photoUrl })
      });

      if (res.ok) {
        onUpdateUser({ name, email, language, photo_url: photoUrl });
        setSuccess(true);
        addToast('Profile & preferences updated! ✨', 'success');
        setTimeout(() => setSuccess(false), 3000);
      } else {
        const errData = await res.json();
        addToast(errData.message || 'Failed to update settings', 'error');
      }
    } catch (err) {
      console.error('Error updating profile:', err);
      addToast('Network error saving profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('WARNING: Are you absolutely sure you want to delete your account? This will permanently delete your profile and ALL of your travel itineraries. This action cannot be undone.')) {
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/profile', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        alert('Your account has been deleted.');
        onLogout();
      } else {
        alert('Failed to delete account');
      }
    } catch (err) {
      console.error('Error deleting account:', err);
    }
  };

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 0', maxWidth: '680px', margin: '0 auto' }}>
      
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 800 }}>Profile & Settings</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Manage your personal details, default currency, and travel preferences</p>
      </div>

      <form onSubmit={handleSave} className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem', borderRadius: '16px' }}>
        
        {/* Avatar customizer */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1.5rem' }}>
          <img 
            src={photoUrl || 'https://api.dicebear.com/7.x/adventurer/svg?seed=placeholder'} 
            alt="Avatar Preview" 
            style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(255,255,255,0.03)', border: '2px solid var(--accent-primary)', objectFit: 'cover' }}
          />
          <div>
            <h4 style={{ fontWeight: 'bold', marginBottom: '0.4rem' }}>Traveler Avatar</h4>
            <button 
              type="button" 
              onClick={handleRandomizeAvatar} 
              className="btn btn-secondary" 
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <RefreshCw style={{ width: '14px', height: '14px' }} /> Regenerate Avatar
            </button>
          </div>
        </div>

        {/* Form fields */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Full Name</label>
          <div style={{ position: 'relative' }}>
            <User style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', width: '16px', height: '16px' }} />
            <input 
              type="text" 
              required 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              className="form-input" 
              style={{ width: '100%', paddingLeft: '2.5rem' }} 
            />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Email Address</label>
          <div style={{ position: 'relative' }}>
            <Mail style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', width: '16px', height: '16px' }} />
            <input 
              type="email" 
              required 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              className="form-input" 
              style={{ width: '100%', paddingLeft: '2.5rem' }} 
            />
          </div>
        </div>

        {/* Default App Currency Selector */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Default App Currency (Multi-Country Support)</label>
          <div style={{ position: 'relative' }}>
            <Coins style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-secondary)', width: '16px', height: '16px' }} />
            <select 
              value={currency} 
              onChange={(e) => setCurrency(e.target.value)} 
              className="form-input" 
              style={{ width: '100%', paddingLeft: '2.5rem', background: 'var(--bg-glass)', fontWeight: 600 }}
            >
              {Object.values(currencies).map(c => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.code} — {c.name} ({c.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Preferred Language</label>
          <div style={{ position: 'relative' }}>
            <Globe style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', width: '16px', height: '16px' }} />
            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value)} 
              className="form-input" 
              style={{ width: '100%', paddingLeft: '2.5rem', appearance: 'none', background: 'var(--bg-glass)' }}
            >
              <option value="en">English (US)</option>
              <option value="hi">हिंदी (Hindi)</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
              <option value="de">Deutsch</option>
              <option value="ja">日本語</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
          {success && (
            <span style={{ color: 'var(--accent-success)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Check size={16} /> Saved!
            </span>
          )}
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? 'Saving Changes...' : 'Save Settings'}
          </button>
        </div>

      </form>

      {/* Danger Zone: Delete Account */}
      <div className="glass-panel" style={{ padding: '1.75rem', borderColor: 'rgba(239, 68, 68, 0.3)', background: 'rgba(239, 68, 68, 0.04)', borderRadius: '16px' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ color: '#f87171', fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
              <ShieldAlert size={18} /> Danger Zone
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Permanently remove your account and all associated itineraries.
            </p>
          </div>
          <button 
            type="button" 
            onClick={handleDeleteAccount} 
            className="btn btn-danger"
          >
            Delete Account
          </button>
        </div>
      </div>

    </div>
  );
}
