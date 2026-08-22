import React, { useState, useEffect, useRef } from 'react';
import { Search, Compass, Calendar, Wallet, ArrowRight, Star, Plus } from 'lucide-react';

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

export default function Dashboard({ user, token, setView, setSelectedTripId, openCreateTripModal }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [cities, setCities] = useState([]);
  const [recentTrips, setRecentTrips] = useState([]);
  const [stats, setStats] = useState({ totalTrips: 0, budgetSum: 0, citiesVisited: 0 });
  const [recommendations, setRecommendations] = useState([]);

  // Animated counters
  const animTrips = useCountUp(stats.totalTrips);
  const animStops = useCountUp(stats.citiesVisited);
  const animBudget = useCountUp(stats.budgetSum);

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
            setRecentTrips(data.slice(0, 3));
            const budgetSum = data.reduce((acc, curr) => acc + (curr.budget_limit || 0), 0);
            const citiesVisited = data.reduce((acc, curr) => acc + (curr.stops_count || 0), 0);
            setStats({
              totalTrips: data.length,
              budgetSum,
              citiesVisited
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

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 0' }}>
      {/* Welcome Banner */}
      <div className="glass-panel animate-slide-up" style={{ padding: '2.5rem', marginBottom: '2rem', background: 'linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(6,182,212,0.1) 100%)', borderLeft: '4px solid var(--accent-primary)' }}>
        <h1 className="welcome-title" style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.5px' }}>
          Hello, {user ? user.name : 'Adventurer'}! 👋
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', maxWidth: '600px' }}>
          Where will your next journey take you? Plan itineraries, manage budgets, and map your activities dynamically.
        </p>

        {/* Search Bar */}
        <div style={{ position: 'relative', marginTop: '1.5rem', maxWidth: '500px' }}>
          <Search style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', width: '20px', height: '20px' }} />
          <input
            type="text"
            placeholder="Search destinations (e.g. Paris, Tokyo, Rome)..."
            value={searchQuery}
            onChange={handleSearch}
            className="form-input"
            style={{ width: '100%', paddingLeft: '3rem', height: '50px', background: 'rgba(10, 15, 29, 0.6)' }}
          />
          
          {/* Search Dropdown */}
          {searchQuery && cities.length > 0 && (
            <div className="glass-panel" style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '0.5rem', zIndex: 10, overflow: 'hidden' }}>
              {cities.map(city => (
                <div 
                  key={city.id} 
                  onClick={() => {
                    openCreateTripModal(city.name);
                    setSearchQuery('');
                    setCities([]);
                  }}
                  style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                  className="search-item"
                >
                  <div>
                    <strong style={{ color: 'var(--text-primary)' }}>{city.name}</strong>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginLeft: '0.5rem' }}>{city.country}</span>
                  </div>
                  <span className="badge badge-primary">Plan Trip</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Stats Cards with animated counters */}
      {token && (
        <div className="stats-grid">
          <div className="glass-panel animate-slide-up stagger-1" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ background: 'rgba(99, 102, 241, 0.15)', padding: '0.75rem', borderRadius: '50%', color: 'var(--accent-primary)' }}>
              <Compass className="animate-compass-pulse" style={{ width: '28px', height: '28px' }} />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Trips</div>
              <div className="animate-count" style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>{animTrips}</div>
            </div>
          </div>

          <div className="glass-panel animate-slide-up stagger-2" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ background: 'rgba(6, 182, 212, 0.15)', padding: '0.75rem', borderRadius: '50%', color: 'var(--accent-secondary)' }}>
              <Calendar style={{ width: '28px', height: '28px' }} />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Stops Added</div>
              <div className="animate-count" style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>{animStops}</div>
            </div>
          </div>

          <div className="glass-panel animate-slide-up stagger-3" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.15)', padding: '0.75rem', borderRadius: '50%', color: 'var(--accent-success)' }}>
              <Wallet style={{ width: '28px', height: '28px' }} />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Budget</div>
              <div className="animate-count" style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>${animBudget}</div>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid: Recommended & Recent */}
      <div className={`dashboard-grid ${!token ? 'single-col' : ''}`}>
        
        {/* Recommended Destinations */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.5rem' }}>🌍 Explore Recommended Cities</h2>
            <Compass className="animate-compass-pulse" style={{ color: 'var(--text-muted)', width: '20px', height: '20px' }} />
          </div>
          
          <div className="city-cards-grid">
            {recommendations.slice(0, 6).map((city, index) => (
              <div 
                key={city.id} 
                className={`glass-panel glass-panel-hoverable animate-stamp stagger-${index + 1}`} 
                style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
              >
                <div style={{ height: '140px', position: 'relative', overflow: 'hidden' }}>
                  <img 
                    src={city.image_url} 
                    alt={city.name} 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    className="city-image"
                  />
                  <div style={{ position: 'absolute', bottom: '0.5rem', left: '0.5rem', display: 'flex', gap: '0.25rem' }}>
                    <span className="badge badge-primary">{city.country}</span>
                    <span className="badge badge-success">{'$'.repeat(city.cost_index)}</span>
                  </div>
                </div>
                <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>{city.name}</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4', marginBottom: '1rem' }}>{city.description}</p>
                  </div>
                  <button 
                    onClick={() => openCreateTripModal(city.name)}
                    className="btn btn-primary" 
                    style={{ width: '100%', padding: '0.5rem' }}
                  >
                    <Plus style={{ width: '16px', height: '16px' }} /> Plan Trip
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Trips sidebar */}
        {token && (
          <div className="animate-slide-left">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.5rem' }}>🧳 My Recent Trips</h2>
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
                {recentTrips.map((trip, index) => (
                  <div 
                    key={trip.id} 
                    className={`glass-panel glass-panel-hoverable animate-slide-up stagger-${index + 1}`} 
                    style={{ padding: '1rem', display: 'flex', gap: '1rem', cursor: 'pointer', alignItems: 'center' }}
                    onClick={() => {
                      setSelectedTripId(trip.id);
                      setView('builder');
                    }}
                  >
                    <img 
                      src={trip.cover_image} 
                      alt={trip.name} 
                      style={{ width: '60px', height: '60px', borderRadius: 'var(--radius-sm)', objectFit: 'cover' }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h4 style={{ fontSize: '0.95rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{trip.name}</h4>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.2rem 0' }}>
                        {trip.start_date} to {trip.end_date}
                      </p>
                      <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.75rem' }}>
                        <span style={{ color: 'var(--accent-secondary)' }}>{trip.stops_count} stops</span>
                        <span style={{ color: 'var(--accent-success)' }}>${trip.current_expense} spent</span>
                      </div>
                    </div>
                    <ArrowRight style={{ width: '16px', height: '16px', color: 'var(--text-muted)' }} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
