import React, { useState, useEffect, useRef } from 'react';
import { Compass, User as UserIcon, LogOut, Settings as SettingsIcon, Shield, Plus, Menu, X, Globe, ChevronDown, ArrowRightLeft, Sparkles } from 'lucide-react';
import './App.css';
import Dashboard from './components/Dashboard';
import TripList from './components/TripList';
import ItineraryBuilder from './components/ItineraryBuilder';
import PublicView from './components/PublicView';
import Settings from './components/Settings';
import AdminDashboard from './components/AdminDashboard';
import AnimatedBackground from './components/AnimatedBackground';
import CurrencyConverterModal from './components/CurrencyConverterModal';
import TripCreatedCelebrationModal from './components/TripCreatedCelebrationModal';
import { useCurrency } from './context/CurrencyContext';
import { useToast } from './context/ToastContext';

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [view, setView] = useState('dashboard'); // 'dashboard', 'trips', 'builder', 'share', 'settings', 'admin'
  const [selectedTripId, setSelectedTripId] = useState(null);
  const [shareId, setShareId] = useState('');
  
  // Modals state
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'signup'
  const [showCreateTripModal, setShowCreateTripModal] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);
  const [showCelebrationModal, setShowCelebrationModal] = useState(false);
  const [createdTripData, setCreatedTripData] = useState(null);
  const currencyDropdownRef = useRef(null);

  // Currency & Toasts
  const { currency, setCurrency, activeCurrency, currencies, convertFromUSD, convertToUSD } = useCurrency();
  const { addToast } = useToast();
  
  // Mobile menu state
  const [menuOpen, setMenuOpen] = useState(false);
  
  // Auth Form States
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Create Trip Form States
  const [tripName, setTripName] = useState('');
  const [tripStart, setTripStart] = useState('');
  const [tripEnd, setTripEnd] = useState('');
  const [tripBudgetInput, setTripBudgetInput] = useState('1000');
  const [tripDesc, setTripDesc] = useState('');
  const [tripCover, setTripCover] = useState('');

  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (currencyDropdownRef.current && !currencyDropdownRef.current.contains(event.target)) {
        setShowCurrencyDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load user session on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('globetrotter_token');
    const savedUser = localStorage.getItem('globetrotter_user');
    
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }

    // Check query params for shared links: e.g. http://localhost:5173/?share=shareId
    const params = new URLSearchParams(window.location.search);
    const shareParam = params.get('share');
    if (shareParam) {
      setShareId(shareParam);
      setView('share');
    }
  }, []);

  // Update URL query parameters cleanly
  useEffect(() => {
    const url = new URL(window.location.href);
    if (view === 'share' && shareId) {
      url.searchParams.set('share', shareId);
    } else {
      url.searchParams.delete('share');
    }
    window.history.pushState({}, '', url.toString());
  }, [view, shareId]);

  // Close mobile menu on view change
  useEffect(() => {
    setMenuOpen(false);
  }, [view]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const handleLogout = () => {
    localStorage.removeItem('globetrotter_token');
    localStorage.removeItem('globetrotter_user');
    setToken('');
    setUser(null);
    setView('dashboard');
    addToast('You have been logged out successfully.', 'info');
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = authMode === 'login' ? 'login' : 'register';
    const payload = authMode === 'login' 
      ? { email: authEmail, password: authPassword }
      : { name: authName, email: authEmail, password: authPassword };

    try {
      const res = await fetch(`http://localhost:5000/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('globetrotter_token', data.token);
        localStorage.setItem('globetrotter_user', JSON.stringify(data.user));
        setToken(data.token);
        setUser(data.user);
        setShowAuthModal(false);
        setAuthPassword('');
        setAuthName('');
        addToast(`Welcome back, ${data.user.name}! 🚀`, 'success');
      } else {
        setAuthError(data.message || 'Authentication failed');
      }
    } catch (err) {
      setAuthError('Server error. Please verify backend is running.');
    }
  };

  const handleCreateTripSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setShowAuthModal(true);
      return;
    }

    // Convert input from active currency into USD base for storage
    const enteredAmount = parseFloat(tripBudgetInput) || 1000.0;
    const usdAmount = convertToUSD(enteredAmount, currency);

    try {
      const res = await fetch('http://localhost:5000/api/trips', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: tripName,
          start_date: tripStart,
          end_date: tripEnd,
          budget_limit: Math.round(usdAmount),
          description: tripDesc,
          cover_image: tripCover
        })
      });

      if (res.ok) {
        const data = await res.json();
        
        // Reset inputs
        setTripName('');
        setTripStart('');
        setTripEnd('');
        setTripBudgetInput('1000');
        setTripDesc('');
        setTripCover('');
        setShowCreateTripModal(false);

        // Save created trip data and show celebration modal
        setSelectedTripId(data.id);
        setRefreshTrigger(prev => prev + 1);
        setCreatedTripData(data);
        setShowCelebrationModal(true);

        addToast(`🎉 Trip "${data.name}" created! Real-time email sent! ✉️`, 'success');
      } else {
        const err = await res.json();
        addToast(err.message || 'Failed to create trip', 'error');
      }
    } catch (err) {
      console.error(err);
      addToast('Error connecting to server', 'error');
    }
  };

  const handleProceedToBuilder = () => {
    setShowCelebrationModal(false);
    setView('builder');
  };

  const openCreateTripModal = (prefilledCityName = '') => {
    if (!token) {
      setAuthMode('login');
      setShowAuthModal(true);
      return;
    }
    setTripName(prefilledCityName ? `Trip to ${prefilledCityName}` : '');
    setTripDesc(prefilledCityName ? `Exploring the sights, culture and experiences in ${prefilledCityName}.` : '');
    // Initialize budget with 1000 converted to active currency
    const defaultBudget = Math.round(convertFromUSD(1000, currency));
    setTripBudgetInput(String(defaultBudget));
    setShowCreateTripModal(true);
  };

  const handleUpdateProfile = (updatedDetails) => {
    const updated = { ...user, ...updatedDetails };
    setUser(updated);
    localStorage.setItem('globetrotter_user', JSON.stringify(updated));
    addToast('Profile updated successfully! ✨', 'success');
  };

  const navigateTo = (v) => {
    setView(v);
    setMenuOpen(false);
  };

  const handleCurrencyChange = (currCode) => {
    setCurrency(currCode);
    setShowCurrencyDropdown(false);
    addToast(`Currency switched to ${currencies[currCode]?.flag} ${currCode} (${currencies[currCode]?.symbol})`, 'sparkle');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      
      {/* High-Performance Canvas & Aurora Background */}
      <AnimatedBackground />

      {/* Navigation Header */}
      <header className="app-header">
        <div className="logo-container" onClick={() => navigateTo('dashboard')}>
          <Compass className="logo-icon animate-globe" />
          <span>GlobeTrotter</span>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="nav-desktop">
          <button 
            onClick={() => navigateTo('dashboard')} 
            className={`btn ${view === 'dashboard' ? 'btn-primary' : 'btn-secondary'}`} 
            style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
          >
            Dashboard
          </button>
          
          {token && (
            <>
              <button 
                onClick={() => navigateTo('trips')} 
                className={`btn ${view === 'trips' ? 'btn-primary' : 'btn-secondary'}`} 
                style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
              >
                My Trips
              </button>
              
              <button 
                onClick={() => navigateTo('settings')} 
                className={`btn ${view === 'settings' ? 'btn-primary' : 'btn-secondary'}`} 
                style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
              >
                <SettingsIcon style={{ width: '15px', height: '15px' }} /> Settings
              </button>

              {user?.email === 'admin@globetrotter.com' && (
                <button 
                  onClick={() => navigateTo('admin')} 
                  className={`btn ${view === 'admin' ? 'btn-primary' : 'btn-secondary'}`} 
                  style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', color: 'var(--accent-secondary)' }}
                >
                  <Shield style={{ width: '15px', height: '15px' }} /> Admin Panel
                </button>
              )}
            </>
          )}
        </nav>

        {/* Header Right Actions: Currency Selector & Auth */}
        <div className="auth-section">
          
          {/* Currency Selector Dropdown */}
          <div className="currency-selector-wrapper" ref={currencyDropdownRef}>
            <button 
              className="currency-trigger-btn"
              onClick={() => setShowCurrencyDropdown(!showCurrencyDropdown)}
              title="Change Display Currency"
            >
              <span>{activeCurrency.flag}</span>
              <span>{activeCurrency.code}</span>
              <span style={{ color: 'var(--accent-secondary)', fontSize: '0.8rem' }}>({activeCurrency.symbol})</span>
              <ChevronDown size={14} style={{ opacity: 0.7, transform: showCurrencyDropdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>

            {showCurrencyDropdown && (
              <div className="currency-dropdown-menu">
                <div style={{ padding: '0.35rem 0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>SELECT CURRENCY</span>
                  <button 
                    onClick={() => { setShowCurrencyDropdown(false); setShowCurrencyModal(true); }}
                    style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '2px' }}
                  >
                    <ArrowRightLeft size={11} /> Converter
                  </button>
                </div>
                {Object.values(currencies).map((c) => (
                  <div 
                    key={c.code}
                    className={`currency-option-item ${c.code === currency ? 'active' : ''}`}
                    onClick={() => handleCurrencyChange(c.code)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '1.1rem' }}>{c.flag}</span>
                      <div>
                        <div style={{ fontWeight: 600 }}>{c.code} <span style={{ opacity: 0.75 }}>({c.symbol})</span></div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{c.name}</div>
                      </div>
                    </div>
                    {c.code === currency && <span style={{ color: 'var(--accent-secondary)', fontSize: '0.8rem' }}>✓</span>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick FX Converter Modal Trigger */}
          <button 
            onClick={() => setShowCurrencyModal(true)} 
            className="btn btn-secondary btn-icon"
            style={{ padding: '0.45rem', borderRadius: '8px' }}
            title="Open Live Multi-Country FX Converter"
          >
            <ArrowRightLeft size={16} style={{ color: 'var(--accent-secondary)' }} />
          </button>

          {token ? (
            <div className="user-info">
              <img 
                src={user?.photo_url || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user?.name}`} 
                alt="user avatar" 
                className="user-avatar"
              />
              <span className="user-name">{user?.name}</span>
              <button onClick={handleLogout} className="btn btn-secondary btn-icon" title="Log Out">
                <LogOut style={{ width: '16px', height: '16px' }} />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => {
                setAuthMode('login');
                setShowAuthModal(true);
              }}
              className="btn btn-primary"
            >
              Sign In
            </button>
          )}

          {/* Hamburger Menu Button (Mobile) */}
          <button 
            className={`hamburger-btn ${menuOpen ? 'open' : ''}`} 
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      <div className={`mobile-menu-overlay ${menuOpen ? 'open' : ''}`}>
        <button className="mobile-nav-link" onClick={() => navigateTo('dashboard')}>
          🏠 Dashboard
        </button>
        {token && (
          <>
            <button className="mobile-nav-link" onClick={() => navigateTo('trips')}>
              🧳 My Trips
            </button>
            <button className="mobile-nav-link" onClick={() => navigateTo('settings')}>
              ⚙️ Settings
            </button>
            {user?.email === 'admin@globetrotter.com' && (
              <button className="mobile-nav-link" onClick={() => navigateTo('admin')}>
                🛡️ Admin Panel
              </button>
            )}
            <button 
              className="mobile-nav-link" 
              onClick={() => { handleLogout(); setMenuOpen(false); }}
              style={{ borderColor: 'rgba(239, 68, 68, 0.3)', color: '#f87171' }}
            >
              🚪 Log Out
            </button>
          </>
        )}
        {!token && (
          <button 
            className="mobile-nav-link" 
            onClick={() => {
              setAuthMode('login');
              setShowAuthModal(true);
              setMenuOpen(false);
            }}
          >
            🔑 Sign In
          </button>
        )}
      </div>

      {/* Main View Shell */}
      <main className="main-content" style={{ position: 'relative', zIndex: 2, flex: 1 }}>
        {view === 'dashboard' && (
          <Dashboard 
            user={user} 
            token={token} 
            setView={setView} 
            setSelectedTripId={setSelectedTripId}
            openCreateTripModal={openCreateTripModal}
            openCurrencyModal={() => setShowCurrencyModal(true)}
          />
        )}
        
        {view === 'trips' && (
          <TripList 
            token={token} 
            setView={setView} 
            setSelectedTripId={setSelectedTripId}
            openCreateTripModal={openCreateTripModal}
            refreshTrigger={refreshTrigger}
            setRefreshTrigger={setRefreshTrigger}
          />
        )}

        {view === 'builder' && (
          <ItineraryBuilder 
            token={token} 
            tripId={selectedTripId} 
            setView={setView}
          />
        )}

        {view === 'share' && (
          <PublicView 
            shareId={shareId} 
            token={token} 
            setView={setView} 
            setSelectedTripId={setSelectedTripId}
            openLoginModal={() => {
              setAuthMode('login');
              setShowAuthModal(true);
            }}
          />
        )}

        {view === 'settings' && (
          <Settings 
            token={token} 
            user={user} 
            onUpdateUser={handleUpdateProfile} 
            onLogout={handleLogout}
          />
        )}

        {view === 'admin' && (
          <AdminDashboard 
            token={token}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="app-footer" style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <span>GlobeTrotter © {new Date().getFullYear()} — Empowering Personalized Travel</span>
          <span style={{ opacity: 0.4 }}>•</span>
          <span style={{ color: 'var(--text-secondary)' }}>Current Currency: <strong>{activeCurrency.flag} {activeCurrency.code} ({activeCurrency.symbol})</strong></span>
        </div>
      </footer>

      {/* Live FX Multi-Currency Converter Modal */}
      <CurrencyConverterModal 
        isOpen={showCurrencyModal} 
        onClose={() => setShowCurrencyModal(false)} 
      />

      {/* Trip Created Celebration & Email Notification Modal */}
      <TripCreatedCelebrationModal
        isOpen={showCelebrationModal}
        tripData={createdTripData}
        onClose={() => setShowCelebrationModal(false)}
        onGoToBuilder={handleProceedToBuilder}
      />

      {/* Login / Signup Modal */}
      {showAuthModal && (
        <div className="modal-overlay animate-fade-in" onClick={() => setShowAuthModal(false)}>
          <div className="modal-content glass-panel animate-scale-up" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, marginBottom: '1.25rem', textAlign: 'center' }}>
              {authMode === 'login' ? '✈️ Sign In to GlobeTrotter' : '🌍 Create Account'}
            </h2>
            
            {authError && (
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#f87171', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.8rem', marginBottom: '1rem', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {authMode === 'signup' && (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Full Name</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="John Doe" 
                    value={authName} 
                    onChange={(e) => setAuthName(e.target.value)} 
                    className="form-input" 
                  />
                </div>
              )}

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Email</label>
                <input 
                  type="email" 
                  required 
                  placeholder="name@example.com" 
                  value={authEmail} 
                  onChange={(e) => setAuthEmail(e.target.value)} 
                  className="form-input" 
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Password</label>
                <input 
                  type="password" 
                  required 
                  placeholder="Min 6 characters..." 
                  value={authPassword} 
                  onChange={(e) => setAuthPassword(e.target.value)} 
                  className="form-input" 
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem' }}>
                {authMode === 'login' ? 'Sign In' : 'Sign Up'}
              </button>
            </form>

            <div style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {authMode === 'login' ? (
                <>
                  New to GlobeTrotter?{' '}
                  <span onClick={() => setAuthMode('signup')} style={{ color: 'var(--accent-secondary)', cursor: 'pointer', fontWeight: 'bold' }}>
                    Create account
                  </span>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <span onClick={() => setAuthMode('login')} style={{ color: 'var(--accent-secondary)', cursor: 'pointer', fontWeight: 'bold' }}>
                    Sign in
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Trip Modal */}
      {showCreateTripModal && (
        <div className="modal-overlay animate-fade-in" onClick={() => setShowCreateTripModal(false)}>
          <div className="modal-content glass-panel animate-scale-up" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>🗺️ Plan New Trip</span>
            </h2>
            
            <form onSubmit={handleCreateTripSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Trip Name</label>
                <input 
                  type="text" 
                  required 
                  placeholder="e.g. Gujarat Heritage Tour / Paris Vacation" 
                  value={tripName} 
                  onChange={(e) => setTripName(e.target.value)} 
                  className="form-input" 
                />
              </div>

              <div className="trip-form-dates">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Start Date</label>
                  <input 
                    type="date" 
                    required 
                    value={tripStart} 
                    onChange={(e) => setTripStart(e.target.value)} 
                    className="form-input" 
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">End Date</label>
                  <input 
                    type="date" 
                    required 
                    min={tripStart}
                    value={tripEnd} 
                    onChange={(e) => setTripEnd(e.target.value)} 
                    className="form-input" 
                  />
                </div>
              </div>

              <div className="trip-form-budget">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">
                    Budget Limit ({activeCurrency.flag} {activeCurrency.code} {activeCurrency.symbol})
                  </label>
                  <input 
                    type="number" 
                    required 
                    min="1"
                    value={tripBudgetInput} 
                    onChange={(e) => setTripBudgetInput(e.target.value)} 
                    className="form-input" 
                    placeholder={`e.g. 50000 ${activeCurrency.code}`}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Cover Image URL (Optional)</label>
                  <input 
                    type="url" 
                    placeholder="https://images.unsplash.com/..." 
                    value={tripCover} 
                    onChange={(e) => setTripCover(e.target.value)} 
                    className="form-input" 
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Trip Highlights / Description</label>
                <textarea 
                  placeholder="What is the purpose, mood, or must-see highlights of this adventure..." 
                  value={tripDesc} 
                  onChange={(e) => setTripDesc(e.target.value)} 
                  className="form-input" 
                  rows="3"
                  style={{ resize: 'none', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                <button type="button" onClick={() => setShowCreateTripModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  🚀 Start Planning
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
