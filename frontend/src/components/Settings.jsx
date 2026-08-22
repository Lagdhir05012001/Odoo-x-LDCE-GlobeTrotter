import React, { useState, useEffect } from 'react';
import { User, Mail, Globe, ShieldAlert, Check, RefreshCw } from 'lucide-react';

export default function Settings({ token, user, onUpdateUser, onLogout }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [language, setLanguage] = useState('en');
  const [photoUrl, setPhotoUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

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
        setTimeout(() => setSuccess(false), 3000);
      } else {
        const errData = await res.json();
        alert(errData.message || 'Failed to update settings');
      }
    } catch (err) {
      console.error('Error updating profile:', err);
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
    <div className="animate-fade-in" style={{ padding: '2rem 0', maxWidth: '650px', margin: '0 auto' }}>
      
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800 }}>Profile & Settings</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Customize your user profile details and app preferences</p>
      </div>

      <form onSubmit={handleSave} className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem' }}>
        
        {/* Avatar customizer */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1.5rem' }}>
          <img 
            src={photoUrl || 'https://api.dicebear.com/7.x/adventurer/svg?seed=placeholder'} 
            alt="Avatar Preview" 
            style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(255,255,255,0.03)', border: '2px solid var(--accent-primary)', objectFit: 'cover' }}
          />
          <div>
            <h4 style={{ fontWeight: 'bold', marginBottom: '0.4rem' }}>Profile Picture</h4>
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
        <div className="form-group">
          <label className="form-label">Name</label>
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

        <div className="form-group">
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

        <div className="form-group">
          <label className="form-label">Preferred Language</label>
          <div style={{ position: 'relative' }}>
            <Globe style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', width: '16px', height: '16px' }} />
            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value)} 
              className="form-input" 
              style={{ width: '100%', paddingLeft: '2.5rem', appearance: 'none', background: 'var(--bg-glass)' }}
            >
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
              <option value="de">Deutsch</option>
              <option value="ja">日本語</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '1rem' }}>
          {success && (
            <span style={{ color: 'var(--accent-success)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Check style={{ width: '16px', height: '16px' }} /> Settings updated successfully
            </span>
          )}
          <button type="submit" disabled={saving} className="btn btn-primary" style={{ minWidth: '130px' }}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>

      </form>

      {/* Account Deletion Panel */}
      <div className="glass-panel" style={{ padding: '2rem', border: '1px solid rgba(239, 68, 68, 0.2)', background: 'rgba(239, 68, 68, 0.02)' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.2rem', color: '#f87171', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <ShieldAlert style={{ width: '20px', height: '20px' }} /> Danger Zone
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem', lineHeight: '1.4' }}>
          Once you delete your account, there is no going back. All of your personal details, saved itineraries, stops, and activities list will be permanently scrubbed from the sqlite tables database.
        </p>
        <button type="button" onClick={handleDeleteAccount} className="btn btn-danger">
          Delete GlobeTrotter Account
        </button>
      </div>

    </div>
  );
}
