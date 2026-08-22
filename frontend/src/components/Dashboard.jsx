import React, { useState, useEffect, useRef } from 'react';
import { Search, Compass, Calendar, Wallet, ArrowRight, Star, Plus, Globe, CloudSun, Clock, ArrowRightLeft, Sparkles, MapPin, TrendingUp, ShieldCheck } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';

// Animated counter hook
function useCountUp(end, duration = 800) {
  const [count, setCount] = useState(0);
  const prevEnd = useRef(0);

  useEffect(() => {
    if (end === prevEnd.current) return;
    prevEnd.current = end;
    let startTime = null;
    const startVal = 0;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      setCount(Math.round(startVal + (end - startVal) * eased));
      if (progress < 1) requestAnimationFrame(animate);
    };

    requestAnimationFrame(animate);
  }, [end, duration]);

  return count;
}

// Live City Weather & Time Data presets
const CITY_LIVE_META = {
  'Paris': { weather: '21°C Sunny', icon: '☀️', timezone: 'Europe/Paris', tag: 'Romantic' },
  'Tokyo': { weather: '18°C Clear', icon: '🌸', timezone: 'Asia/Tokyo', tag: 'Culture & Modern' },
  'Rome': { weather: '24°C Warm', icon: '🏛️', timezone: 'Europe/Rome', tag: 'Heritage' },
  'New York': { weather: '19°C Breezy', icon: '🗽', timezone: 'America/New_York', tag: 'Metropolis' },
  'Bali': { weather: '29°C Tropical', icon: '🌴', timezone: 'Asia/Makassar', tag: 'Beach & Island' },
  'London': { weather: '17°C Mild', icon: '🎡', timezone: 'Europe/London', tag: 'Culture' },
  'Dubai': { weather: '34°C Sunny', icon: '✨', timezone: 'Asia/Dubai', tag: 'Luxury & Desert' },
  'Sydney': { weather: '22°C Coastal', icon: '🏄‍♂️', timezone: 'Australia/Sydney', tag: 'Adventure' },
  'New Delhi': { weather: '30°C Pleasant', icon: '🕌', timezone: 'Asia/Kolkata', tag: 'Heritage' }
};

// Preset Curated Tour Templates
const CURATED_PACKAGES = [
  {
    id: 'pack-1',
    title: 'European Grand Highlights',
    tagline: 'Paris • Rome • Venice • Barcelona',
    duration: '10 Days',
    baseUSD: 1800,
    cover: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&auto=format&fit=crop&q=80',
    description: 'Experience iconic art, Parisian cafes, Roman architecture, and Mediterranean sunsets.'
  },
  {
    id: 'pack-2',
    title: 'Japan Sakura & Zen Circuit',
    tagline: 'Tokyo • Kyoto • Osaka • Mount Fuji',
    duration: '8 Days',
    baseUSD: 2100,
    cover: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80',
    description: 'High-speed Shinkansen, ancient bamboo forests, vibrant Shibuya night markets & tranquil temples.'
  },
  {
    id: 'pack-3',
    title: 'Incredible India Heritage Circuit',
    tagline: 'New Delhi • Agra Taj • Jaipur Forts',
    duration: '7 Days',
    baseUSD: 950,
    cover: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800&auto=format&fit=crop&q=80',
    description: 'Discover the Taj Mahal, majestic royal palaces, rich spice markets, and vibrant cultural wonders.'
  },
  {
    id: 'pack-4',
    title: 'Tropical Bali Island Bliss',
    tagline: 'Ubud • Seminyak • Nusa Penida',
    duration: '6 Days',
    baseUSD: 850,
    cover: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&auto=format&fit=crop&q=80',
    description: 'Lush terraced waterfalls, pristine turquoise beaches, volcanic sunrise treks & serene retreats.'
  }
];

export default function Dashboard({ user, token, setView, setSelectedTripId, openCreateTripModal, openCurrencyModal }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [cities, setCities] = useState([]);
  const [recentTrips, setRecentTrips] = useState([]);
  const [stats, setStats] = useState({ totalTrips: 0, budgetSum: 0, citiesVisited: 0, totalSpent: 0 });
  const [recommendations, setRecommendations] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [liveTimes, setLiveTimes] = useState({});

  const { currency, activeCurrency, currencies, formatCurrency, convertFromUSD } = useCurrency();

  // Animated counters
  const animTrips = useCountUp(stats.totalTrips);
  const animStops = useCountUp(stats.citiesVisited);
  const animBudget = useCountUp(Math.round(convertFromUSD(stats.budgetSum)));

  // Update live times for cities
  useEffect(() => {
    const updateTimes = () => {
      const times = {};
      Object.entries(CITY_LIVE_META).forEach(([cityName, data]) => {
        try {
          times[cityName] = new Intl.DateTimeFormat('en-US', {
            timeZone: data.timezone,
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
          }).format(new Date());
        } catch (e) {
          times[cityName] = '12:00 PM';
        }
      });
      setLiveTimes(times);
    };

    updateTimes();
    const interval = setInterval(updateTimes, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Fetch popular cities for recommendations
    fetch('http://localhost:5000/api/cities')
      .then(res => res.json())
      .then(data => setRecommendations(data))
      .catch(err => console.error('Error fetching recommendations:', err));

    if (token) {
      // Fetch user trips for stats
      fetch('http://localhost:5000/api/trips', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setRecentTrips(data.slice(0, 4));
            const budgetSum = data.reduce((acc, curr) => acc + (curr.budget_limit || 0), 0);
            const citiesVisited = data.reduce((acc, curr) => acc + (curr.stops_count || 0), 0);
            const totalSpent = data.reduce((acc, curr) => acc + (curr.current_expense || 0), 0);
            setStats({
              totalTrips: data.length,
              budgetSum,
              citiesVisited,
              totalSpent
            });
          }
        })
        .catch(err => console.error('Error fetching trips for stats:', err));
    }
  }, [token]);

  const handleSearch = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (query.trim().length > 1) {
      fetch(`http://localhost:5000/api/cities?q=${encodeURIComponent(query)}`)
        .then(res => res.json())
        .then(data => setCities(data))
        .catch(err => console.error('Error searching cities:', err));
    } else {
      setCities([]);
    }
  };

  // Filter recommendations based on active chip
  const filteredRecommendations = recommendations.filter(city => {
    if (activeCategory === 'All') return true;
    const meta = CITY_LIVE_META[city.name];
    if (activeCategory === 'Heritage' && (meta?.tag?.includes('Heritage') || city.country === 'Italy' || city.country === 'India')) return true;
    if (activeCategory === 'Romantic' && (meta?.tag?.includes('Romantic') || city.name === 'Paris')) return true;
    if (activeCategory === 'Beach' && (meta?.tag?.includes('Beach') || city.name === 'Bali')) return true;
    if (activeCategory === 'Adventure' && (meta?.tag?.includes('Adventure') || city.name === 'Sydney')) return true;
    if (activeCategory === 'Culture' && (meta?.tag?.includes('Culture') || city.name === 'Tokyo' || city.name === 'London')) return true;
    return true;
  });

  return (
    <div className="animate-fade-in" style={{ padding: '1.5rem 0' }}>
      
      {/* Real-Time Currency Rates Ticker Bar */}
      <div 
        className="glass-panel" 
        style={{ 
          padding: '0.6rem 1.25rem', 
          marginBottom: '1.5rem', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          background: 'linear-gradient(90deg, rgba(99,102,241,0.12) 0%, rgba(6,182,212,0.12) 100%)',
          borderRadius: '12px',
          border: '1px solid rgba(99,102,241,0.2)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflowX: 'auto', scrollbarWidth: 'none' }}>
          <span className="badge badge-primary" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <TrendingUp size={13} /> LIVE FX
          </span>
          <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
            <span><strong>1 USD</strong> = 86.50 INR 🇮🇳</span>
            <span style={{ opacity: 0.3 }}>|</span>
            <span><strong>1 USD</strong> = 0.92 EUR 🇪🇺</span>
            <span style={{ opacity: 0.3 }}>|</span>
            <span><strong>1 USD</strong> = 0.78 GBP 🇬🇧</span>
            <span style={{ opacity: 0.3 }}>|</span>
            <span><strong>1 USD</strong> = 1.38 CAD 🇨🇦</span>
            <span style={{ opacity: 0.3 }}>|</span>
            <span><strong>1 USD</strong> = 152.0 JPY 🇯🇵</span>
            <span style={{ opacity: 0.3 }}>|</span>
            <span><strong>1 USD</strong> = 3.67 AED 🇦🇪</span>
          </div>
        </div>
        <button 
          onClick={openCurrencyModal} 
          className="btn btn-sm btn-secondary" 
          style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0, marginLeft: '1rem' }}
        >
          <ArrowRightLeft size={12} /> Convert
        </button>
      </div>

      {/* Hero Welcome Banner */}
      <div 
        className="glass-panel animate-slide-up shine-effect" 
        style={{ 
          padding: '2.5rem', 
          marginBottom: '2rem', 
          background: 'linear-gradient(135deg, rgba(99,102,241,0.18) 0%, rgba(6,182,212,0.12) 50%, rgba(168,85,247,0.08) 100%)', 
          borderLeft: '4px solid var(--accent-primary)',
          position: 'relative'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.3rem 0.8rem', background: 'rgba(255,255,255,0.06)', borderRadius: '9999px', fontSize: '0.8rem', color: 'var(--accent-secondary)', marginBottom: '0.75rem', border: '1px solid rgba(255,255,255,0.08)' }}>
              <Sparkles size={14} /> Next-Gen AI Travel Assistant
            </div>
            <h1 className="welcome-title" style={{ fontFamily: 'var(--font-display)', fontSize: '2.6rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.5px' }}>
              Hello, {user ? user.name : 'Globetrotter'}! ✈️
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', maxWidth: '650px', lineHeight: '1.5' }}>
              Plan multi-city world adventures, track costs in <strong style={{ color: 'var(--text-primary)' }}>{activeCurrency.flag} {activeCurrency.name} ({activeCurrency.symbol})</strong>, and curate real-time day itineraries.
            </p>
          </div>

          <button 
            onClick={() => openCreateTripModal()}
            className="btn btn-primary"
            style={{ padding: '0.75rem 1.5rem', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: 'var(--shadow-glow)' }}
          >
            <Plus size={20} /> Create New Trip
          </button>
        </div>

        {/* Search Bar */}
        <div style={{ position: 'relative', marginTop: '1.75rem', maxWidth: '580px' }}>
          <Search style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-secondary)', width: '20px', height: '20px' }} />
          <input
            type="text"
            placeholder={`Search world destinations (e.g. Paris, Tokyo, Rome, Bali, New Delhi)...`}
            value={searchQuery}
            onChange={handleSearch}
            className="form-input"
            style={{ width: '100%', paddingLeft: '3.2rem', height: '52px', background: 'rgba(10, 15, 29, 0.75)', fontSize: '0.95rem', borderRadius: '12px' }}
          />
          
          {/* Search Dropdown */}
          {searchQuery && cities.length > 0 && (
            <div className="glass-panel animate-scale-up" style={{ position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0, zIndex: 50, overflow: 'hidden', maxHeight: '300px', overflowY: 'auto' }}>
              {cities.map(city => (
                <div 
                  key={city.id} 
                  onClick={() => {
                    openCreateTripModal(city.name);
                    setSearchQuery('');
                    setCities([]);
                  }}
                  style={{ padding: '0.9rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.05)', transition: 'background 0.2s' }}
                  className="search-item"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <MapPin size={18} color="var(--accent-secondary)" />
                    <div>
                      <strong style={{ color: 'var(--text-primary)', fontSize: '0.95rem' }}>{city.name}</strong>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginLeft: '0.5rem' }}>{city.country}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="badge badge-success">{activeCurrency.symbol.repeat(Math.min(city.cost_index || 2, 4))}</span>
                    <span className="badge badge-primary">Plan Trip →</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Stats Overview with Currency formatting */}
      {token && (
        <div className="stats-grid" style={{ marginBottom: '2rem' }}>
          <div className="glass-panel animate-slide-up stagger-1" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ background: 'rgba(99, 102, 241, 0.15)', padding: '0.85rem', borderRadius: '50%', color: 'var(--accent-primary)' }}>
              <Compass className="animate-compass-pulse" style={{ width: '28px', height: '28px' }} />
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Itineraries</div>
              <div className="animate-count" style={{ fontSize: '1.85rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>{animTrips}</div>
            </div>
          </div>

          <div className="glass-panel animate-slide-up stagger-2" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ background: 'rgba(6, 182, 212, 0.15)', padding: '0.85rem', borderRadius: '50%', color: 'var(--accent-secondary)' }}>
              <Calendar style={{ width: '28px', height: '28px' }} />
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Destinations Added</div>
              <div className="animate-count" style={{ fontSize: '1.85rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>{animStops}</div>
            </div>
          </div>

          <div className="glass-panel animate-slide-up stagger-3" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.15)', padding: '0.85rem', borderRadius: '50%', color: 'var(--accent-success)' }}>
              <Wallet style={{ width: '28px', height: '28px' }} />
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Total Budget ({activeCurrency.code})
              </div>
              <div className="animate-count" style={{ fontSize: '1.85rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--accent-success)' }}>
                {activeCurrency.symbol}{animBudget.toLocaleString(activeCurrency.locale)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Curated Pre-Built Itinerary Templates */}
      <div style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>✨ Popular Curated Travel Routes</span>
            </h2>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Start your journey quickly with one-click multi-city templates
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
          {CURATED_PACKAGES.map((pack) => (
            <div 
              key={pack.id} 
              className="preset-tour-card glass-panel-hoverable"
              onClick={() => openCreateTripModal(pack.title)}
            >
              <div>
                <div style={{ height: '130px', borderRadius: '10px', overflow: 'hidden', marginBottom: '0.85rem', position: 'relative' }}>
                  <img src={pack.cover} alt={pack.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <span className="badge badge-primary" style={{ position: 'absolute', top: '0.5rem', right: '0.5rem' }}>
                    {pack.duration}
                  </span>
                </div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.25rem', fontFamily: 'var(--font-display)' }}>
                  {pack.title}
                </h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--accent-secondary)', fontWeight: 600, marginBottom: '0.5rem' }}>
                  {pack.tagline}
                </p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4', marginBottom: '1rem' }}>
                  {pack.description}
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block' }}>EST. BUDGET</span>
                  <span style={{ fontWeight: 800, color: 'var(--accent-success)', fontSize: '0.95rem' }}>
                    {formatCurrency(pack.baseUSD)}
                  </span>
                </div>
                <button className="btn btn-sm btn-primary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
                  Use Template →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Grid: Destinations with Live Weather & Recent Trips */}
      <div className={`dashboard-grid ${!token ? 'single-col' : ''}`}>
        
        {/* Recommended Destinations Section */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>🌍 Explore Global Destinations</span>
              </h2>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Browse top destinations with live weather and real-time local times
              </p>
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="destination-filter-bar">
            {['All', 'Heritage', 'Romantic', 'Beach', 'Adventure', 'Culture'].map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`filter-chip ${activeCategory === cat ? 'active' : ''}`}
              >
                {cat === 'All' ? '🌐 All Cities' : `${cat}`}
              </button>
            ))}
          </div>
          
          <div className="city-cards-grid">
            {filteredRecommendations.slice(0, 6).map((city, index) => {
              const meta = CITY_LIVE_META[city.name];
              const liveTime = liveTimes[city.name] || '12:00 PM';

              return (
                <div 
                  key={city.id} 
                  className={`destination-card animate-stamp stagger-${index + 1}`}
                >
                  <div style={{ position: 'relative', overflow: 'hidden' }}>
                    <img 
                      src={city.image_url} 
                      alt={city.name} 
                      className="card-img"
                    />
                    
                    {/* Live Weather & Time Badge Overlay */}
                    <div style={{ position: 'absolute', top: '0.65rem', left: '0.65rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      {meta && (
                        <div className="weather-time-badge">
                          <span>{meta.icon}</span>
                          <span>{meta.weather}</span>
                        </div>
                      )}
                    </div>

                    <div style={{ position: 'absolute', bottom: '0.65rem', right: '0.65rem' }}>
                      <div className="weather-time-badge" style={{ background: 'rgba(0,0,0,0.75)' }}>
                        <Clock size={12} color="var(--accent-secondary)" />
                        <span>{liveTime}</span>
                      </div>
                    </div>

                    <div style={{ position: 'absolute', bottom: '0.65rem', left: '0.65rem' }}>
                      <span className="badge badge-primary">{city.country}</span>
                    </div>
                  </div>

                  <div className="card-content">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800 }}>{city.name}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <span className="badge" style={{ background: 'rgba(255,255,255,0.06)', color: '#10b981', fontSize: '0.7rem', fontWeight: 700 }}>
                          {city.cost_index <= 1 ? 'Budget' : city.cost_index === 2 ? 'Moderate' : city.cost_index === 3 ? 'Premium' : 'Luxury'}
                        </span>
                        <span style={{ color: '#facc15', fontSize: '0.75rem', display: 'flex' }}>
                          {'★'.repeat(city.popularity || 5)}
                        </span>
                      </div>
                    </div>
                    
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4', marginBottom: '1.2rem' }}>
                      {city.description}
                    </p>

                    <button 
                      onClick={() => openCreateTripModal(city.name)}
                      className="btn btn-primary" 
                      style={{ width: '100%', padding: '0.55rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
                    >
                      <Plus size={16} /> Plan Trip to {city.name}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Trips Sidebar */}
        {token && (
          <div className="animate-slide-left">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.4rem' }}>🧳 My Active Trips</h2>
              <button onClick={() => setView('trips')} className="btn btn-secondary" style={{ padding: '0.3rem 0.7rem', fontSize: '0.8rem' }}>View All</button>
            </div>
            
            {recentTrips.length === 0 ? (
              <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                <Calendar style={{ width: '36px', height: '36px', stroke: 'var(--text-muted)', margin: '0 auto 1rem' }} />
                <p style={{ fontSize: '0.9rem' }}>No trips planned yet.</p>
                <button 
                  onClick={() => openCreateTripModal()}
                  className="btn btn-primary" 
                  style={{ marginTop: '1rem', width: '100%' }}
                >
                  Plan Your First Trip
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {recentTrips.map((trip, index) => {
                  const budgetVal = trip.budget_limit || 1000;
                  const spentVal = trip.current_expense || 0;
                  const percent = budgetVal > 0 ? Math.min(Math.round((spentVal / budgetVal) * 100), 100) : 0;

                  return (
                    <div 
                      key={trip.id} 
                      className={`glass-panel glass-panel-hoverable animate-slide-up stagger-${index + 1}`} 
                      style={{ padding: '1rem', cursor: 'pointer' }}
                      onClick={() => {
                        setSelectedTripId(trip.id);
                        setView('builder');
                      }}
                    >
                      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <img 
                          src={trip.cover_image || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=300&auto=format&fit=crop&q=80'} 
                          alt={trip.name} 
                          style={{ width: '56px', height: '56px', borderRadius: 'var(--radius-sm)', objectFit: 'cover' }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <h4 style={{ fontSize: '0.95rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0 }}>
                            {trip.name}
                          </h4>
                          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0.2rem 0' }}>
                            {trip.start_date || 'No Date'} to {trip.end_date || 'No Date'}
                          </p>
                          <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.75rem' }}>
                            <span style={{ color: 'var(--accent-secondary)' }}>{trip.stops_count || 0} stops</span>
                            <span style={{ color: 'var(--accent-success)', fontWeight: 600 }}>{formatCurrency(spentVal)} spent</span>
                          </div>
                        </div>
                        <ArrowRight style={{ width: '16px', height: '16px', color: 'var(--text-muted)' }} />
                      </div>

                      {/* Mini Budget Bar */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                          <span>Budget: {formatCurrency(budgetVal)}</span>
                          <span style={{ color: percent > 90 ? 'var(--accent-danger)' : 'var(--accent-secondary)' }}>{percent}%</span>
                        </div>
                        <div style={{ height: '4px', background: 'rgba(255,255,255,0.06)', borderRadius: '2px', overflow: 'hidden' }}>
                          <div 
                            style={{ 
                              width: `${percent}%`, 
                              height: '100%', 
                              background: percent > 90 ? 'var(--accent-danger)' : 'var(--accent-gradient)',
                              borderRadius: '2px'
                            }} 
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
