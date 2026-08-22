import React, { useState, useEffect } from 'react';
import { MapPin, Calendar, Plus, Trash2, ArrowUp, ArrowDown, Sparkles, Star, Clock, LayoutGrid, Check, Info, Wallet, Globe, Search, Layers } from 'lucide-react';
import ItineraryView from './ItineraryView';
import TimelineCalendar from './TimelineCalendar';
import BudgetTracker from './BudgetTracker';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { DESTINATIONS_CATALOG, REGIONS_LIST } from '../data/destinationsCatalog';

const COST_TIER_LABELS = {
  1: { label: 'Budget-friendly', color: '#10b981' },
  2: { label: 'Moderate', color: '#06b6d4' },
  3: { label: 'Premium', color: '#f59e0b' },
  4: { label: 'Luxury', color: '#ec4899' }
};

// Render gold stars helper
const renderStars = (rating = 5) => {
  const count = Math.max(1, Math.min(5, rating || 5));
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
      {Array.from({ length: count }).map((_, i) => (
        <Star key={i} size={14} fill="#facc15" color="#eab308" />
      ))}
      {Array.from({ length: 5 - count }).map((_, i) => (
        <Star key={`empty-${i}`} size={14} fill="none" color="rgba(255,255,255,0.2)" />
      ))}
    </span>
  );
};

export default function ItineraryBuilder({ token, tripId, setView }) {
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('builder'); // 'builder', 'timeline', 'calendar', 'budget'
  const [selectedStopId, setSelectedStopId] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  
  // Destination Browse Modal / Quick Selector states
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [selectedRegionFilter, setSelectedRegionFilter] = useState('All Destinations');
  const [catalogSearch, setCatalogSearch] = useState('');

  // Form states
  const [citySearch, setCitySearch] = useState('');
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [selectedCity, setSelectedCity] = useState(null);
  const [arrivalDate, setArrivalDate] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [costIndex, setCostIndex] = useState(2);
  const [popularity, setPopularity] = useState(5);

  const [actName, setActName] = useState('');
  const [actCategory, setActCategory] = useState('sightseeing');
  const [actCost, setActCost] = useState('');
  const [actDuration, setActDuration] = useState('1');
  const [actTime, setActTime] = useState('morning');
  const [actNotes, setActNotes] = useState('');

  const { formatCurrency, activeCurrency, convertToUSD } = useCurrency();
  const { addToast } = useToast();

  useEffect(() => {
    if (tripId) {
      fetchTripDetails();
    }
  }, [tripId]);

  const fetchTripDetails = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/trips/${tripId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setTrip(data);
        if (data.stops && data.stops.length > 0) {
          const activeExists = data.stops.some(s => s.id === selectedStopId);
          if (!activeExists) {
            setSelectedStopId(data.stops[0].id);
          }
        } else {
          setSelectedStopId(null);
        }
      }
      setLoading(false);
    } catch (err) {
      console.error('Error fetching trip:', err);
      setLoading(false);
    }
  };

  // Fetch recommended activities for selected stop
  useEffect(() => {
    if (selectedStopId && trip) {
      const activeStop = trip.stops.find(s => s.id === selectedStopId);
      if (activeStop) {
        fetch(`http://localhost:5000/api/activities/recommend?city=${encodeURIComponent(activeStop.city_name)}`)
          .then(res => res.json())
          .then(data => setRecommendations(data))
          .catch(err => console.error('Error recommendations:', err));
      }
    } else {
      setRecommendations([]);
    }
  }, [selectedStopId, trip]);

  // Search Cities via API + local catalog fallback
  const handleCitySearch = (e) => {
    const q = e.target.value;
    setCitySearch(q);
    if (q.trim().length > 0) {
      // Find matches in local rich catalog
      const localMatches = DESTINATIONS_CATALOG.filter(c => 
        c.name.toLowerCase().includes(q.toLowerCase()) || 
        c.country.toLowerCase().includes(q.toLowerCase()) ||
        c.region.toLowerCase().includes(q.toLowerCase())
      ).slice(0, 8);

      setCitySuggestions(localMatches.map(c => ({
        id: c.name,
        name: c.name,
        country: `${c.country} (${c.state || c.region})`,
        cost_index: c.costIndex,
        popularity: c.popularity,
        description: c.description,
        image_url: c.image
      })));
    } else {
      setCitySuggestions([]);
    }
  };

  // Select destination directly from catalog
  const handleSelectFromCatalog = (dest) => {
    setSelectedCity({
      name: dest.name,
      country: `${dest.country} (${dest.state || dest.region})`
    });
    setCitySearch(`${dest.name}, ${dest.country}`);
    setCostIndex(dest.costIndex);
    setPopularity(dest.popularity);
    setShowCatalogModal(false);
    setCitySuggestions([]);
    addToast(`Selected ${dest.name} (${dest.country}) 📍`, 'info');
  };

  // Add Stop
  const handleAddStop = async (e) => {
    e.preventDefault();
    if (!selectedCity && !citySearch.trim()) {
      addToast('Please select or search a destination city', 'error');
      return;
    }

    const cityName = selectedCity ? selectedCity.name : citySearch.split(',')[0].trim();
    const countryName = selectedCity ? selectedCity.country : (citySearch.split(',')[1] || 'India').trim();

    try {
      const res = await fetch(`http://localhost:5000/api/trips/${tripId}/stops`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          city_name: cityName,
          country: countryName,
          arrival_date: arrivalDate,
          departure_date: departureDate,
          cost_index: costIndex,
          popularity: popularity
        })
      });

      if (res.ok) {
        const newStop = await res.json();
        // Reset form
        setCitySearch('');
        setSelectedCity(null);
        setArrivalDate('');
        setDepartureDate('');
        setCitySuggestions([]);
        
        await fetchTripDetails();
        setSelectedStopId(newStop.id);
        addToast(`Destination "${newStop.city_name}" added to route! 📍`, 'success');
      }
    } catch (err) {
      console.error(err);
      addToast('Failed to add destination stop', 'error');
    }
  };

  // Delete Stop
  const handleDeleteStop = async (stopId, stopCity, e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete ${stopCity || 'this stop'}? All associated activities will be deleted.`)) return;

    try {
      const res = await fetch(`http://localhost:5000/api/trips/${tripId}/stops/${stopId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        if (selectedStopId === stopId) {
          setSelectedStopId(null);
        }
        fetchTripDetails();
        addToast('Stop removed.', 'info');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Reorder Stops (Up/Down)
  const handleReorderStop = async (index, direction) => {
    const newStops = [...trip.stops].sort((a, b) => a.order_index - b.order_index);
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === newStops.length - 1) return;

    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    
    const temp = newStops[index].order_index;
    newStops[index].order_index = newStops[swapIndex].order_index;
    newStops[swapIndex].order_index = temp;

    try {
      const res = await fetch(`http://localhost:5000/api/trips/${tripId}/stops/reorder`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          stops: newStops.map(s => ({ id: s.id, order_index: s.order_index }))
        })
      });

      if (res.ok) {
        fetchTripDetails();
        addToast('Stops reordered! 🔄', 'info');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Add Custom Activity (converting from active currency to USD)
  const handleAddActivity = async (e) => {
    e.preventDefault();
    if (!actName.trim()) return;

    const enteredCost = parseFloat(actCost) || 0.0;
    const usdCost = convertToUSD(enteredCost);

    try {
      const res = await fetch(`http://localhost:5000/api/stops/${selectedStopId}/activities`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: actName,
          category: actCategory,
          cost: Math.round(usdCost * 100) / 100,
          duration_hours: parseFloat(actDuration) || 1.0,
          time_of_day: actTime,
          notes: actNotes
        })
      });

      if (res.ok) {
        setActName('');
        setActCost('');
        setActDuration('1');
        setActNotes('');
        fetchTripDetails();
        addToast(`Activity "${actName}" scheduled! 🎯`, 'success');
      }
    } catch (err) {
      console.error(err);
      addToast('Failed to add activity', 'error');
    }
  };

  // Add Recommended Activity to selected stop
  const handleAddRecommendedActivity = async (rec) => {
    try {
      const res = await fetch(`http://localhost:5000/api/stops/${selectedStopId}/activities`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: rec.name,
          category: rec.category,
          cost: rec.cost,
          duration_hours: rec.duration_hours,
          time_of_day: rec.time_of_day,
          notes: rec.description
        })
      });

      if (res.ok) {
        fetchTripDetails();
        addToast(`Added "${rec.name}" to stop! ✨`, 'sparkle');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Activity
  const handleDeleteActivity = async (actId, actName) => {
    if (!window.confirm(`Delete activity "${actName || 'this activity'}"?`)) return;
    try {
      const res = await fetch(`http://localhost:5000/api/activities/${actId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchTripDetails();
        addToast('Activity removed.', 'info');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-secondary)' }}>
        <p>Loading itinerary workspace...</p>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center' }}>
        <h2>Trip not found</h2>
        <button onClick={() => setView('trips')} className="btn btn-primary" style={{ marginTop: '1rem' }}>
          Back to Trips
        </button>
      </div>
    );
  }

  // Filtered Catalog List
  const filteredCatalog = DESTINATIONS_CATALOG.filter(item => {
    const matchesRegion = selectedRegionFilter === 'All Destinations' || item.region === selectedRegionFilter;
    const matchesSearch = !catalogSearch || 
      item.name.toLowerCase().includes(catalogSearch.toLowerCase()) || 
      item.country.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      (item.state && item.state.toLowerCase().includes(catalogSearch.toLowerCase()));
    return matchesRegion && matchesSearch;
  });

  const activeStop = trip.stops ? trip.stops.find(s => s.id === selectedStopId) : null;
  const sortedStops = trip.stops ? [...trip.stops].sort((a, b) => a.order_index - b.order_index) : [];

  const totalSpent = trip.current_expense || 0;
  const budgetLimit = trip.budget_limit || 1000;

  return (
    <div className="animate-fade-in" style={{ padding: '1.5rem 0' }}>
      
      {/* Trip Info Header with Multi-Currency Budget Summary */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '1.5rem', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.35rem' }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.85rem', fontWeight: 800, margin: 0 }}>
              {trip.name}
            </h1>
            <span className="badge badge-primary" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Wallet size={12} /> {formatCurrency(totalSpent)} / {formatCurrency(budgetLimit)}
            </span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'flex', gap: '0.5rem', alignItems: 'center', margin: 0 }}>
            <Calendar style={{ width: '14px', height: '14px', color: 'var(--accent-secondary)' }} />
            {trip.start_date || 'No Date'} to {trip.end_date || 'No Date'} • {sortedStops.length} {sortedStops.length === 1 ? 'Destination' : 'Destinations'}
          </p>
        </div>
        
        {/* Navigation sub-tabs */}
        <div className="nav-tabs">
          <button onClick={() => setActiveTab('builder')} className={`nav-tab ${activeTab === 'builder' ? 'active' : ''}`}>Builder & Stops</button>
          <button onClick={() => setActiveTab('timeline')} className={`nav-tab ${activeTab === 'timeline' ? 'active' : ''}`}>Day-by-Day View</button>
          <button onClick={() => setActiveTab('calendar')} className={`nav-tab ${activeTab === 'calendar' ? 'active' : ''}`}>Calendar</button>
          <button onClick={() => setActiveTab('budget')} className={`nav-tab ${activeTab === 'budget' ? 'active' : ''}`}>Budget Analysis</button>
        </div>
      </div>

      {/* Render sub-tabs content */}
      {activeTab === 'timeline' && <ItineraryView trip={trip} />}
      {activeTab === 'calendar' && <TimelineCalendar trip={trip} />}
      {activeTab === 'budget' && <BudgetTracker trip={trip} />}

      {activeTab === 'builder' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1.85fr', gap: '2rem', flexWrap: 'wrap' }}>
          
          {/* Left Column: Stops List & Add Stop Form */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Add Stop Form */}
            <div className="glass-panel" style={{ padding: '1.25rem', borderLeft: '4px solid var(--accent-primary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                  <Plus style={{ color: 'var(--accent-primary)', width: '18px', height: '18px' }} /> Add Destination Stop
                </h3>
                <button 
                  type="button"
                  onClick={() => setShowCatalogModal(true)}
                  className="btn btn-sm btn-secondary"
                  style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(99,102,241,0.15)', color: 'var(--accent-secondary)', border: '1px solid rgba(99,102,241,0.3)' }}
                >
                  <Globe size={13} /> Browse Indian & Global Cities
                </button>
              </div>

              {/* Quick Preset Indian State Destination Chips */}
              <div style={{ marginBottom: '0.85rem' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>
                  POPULAR INDIAN & GLOBAL DESTINATIONS:
                </span>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {['Ahmedabad', 'Mumbai', 'Goa', 'Jaipur', 'Munnar', 'Manali', 'Paris', 'Tokyo', 'Dubai'].map(cityName => (
                    <button
                      key={cityName}
                      type="button"
                      onClick={() => {
                        const found = DESTINATIONS_CATALOG.find(d => d.name.toLowerCase().includes(cityName.toLowerCase()));
                        if (found) handleSelectFromCatalog(found);
                      }}
                      className="filter-chip"
                      style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                    >
                      {cityName}
                    </button>
                  ))}
                </div>
              </div>
              
              <form onSubmit={handleAddStop} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                
                {/* City Search Bar with Instant Autocomplete */}
                <div style={{ position: 'relative' }}>
                  <label className="form-label" style={{ fontSize: '0.7rem' }}>Destination City / State</label>
                  <input
                    type="text"
                    required
                    placeholder="Type city (e.g. Ahmedabad, Mumbai, Jaipur, Paris)..."
                    value={citySearch}
                    onChange={handleCitySearch}
                    className="form-input"
                    style={{ width: '100%', fontSize: '0.85rem', padding: '0.55rem 0.75rem' }}
                  />
                  {/* City search autocomplete dropdown */}
                  {citySearch && citySuggestions.length > 0 && (
                    <div className="glass-panel animate-scale-up" style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, overflow: 'hidden', maxHeight: '200px', overflowY: 'auto' }}>
                      {citySuggestions.map(city => (
                        <div 
                          key={city.name} 
                          onClick={() => {
                            setSelectedCity(city);
                            setCitySearch(`${city.name}, ${city.country}`);
                            setCitySuggestions([]);
                            setCostIndex(city.cost_index || 2);
                            setPopularity(city.popularity || 5);
                          }}
                          style={{ padding: '0.65rem 0.85rem', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                        >
                          <div>
                            <strong>{city.name}</strong>, <span style={{ color: 'var(--text-secondary)' }}>{city.country}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span className="badge" style={{ background: 'rgba(255,255,255,0.06)', color: COST_TIER_LABELS[city.cost_index || 2]?.color, fontSize: '0.68rem' }}>
                              {COST_TIER_LABELS[city.cost_index || 2]?.label}
                            </span>
                            {renderStars(city.popularity || 5)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.7rem' }}>Arrival Date</label>
                    <input 
                      type="date" 
                      required
                      value={arrivalDate} 
                      onChange={(e) => setArrivalDate(e.target.value)} 
                      className="form-input" 
                      style={{ padding: '0.4rem', fontSize: '0.8rem' }}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.7rem' }}>Departure Date</label>
                    <input 
                      type="date" 
                      value={departureDate} 
                      min={arrivalDate}
                      onChange={(e) => setDepartureDate(e.target.value)} 
                      className="form-input" 
                      style={{ padding: '0.4rem', fontSize: '0.8rem' }}
                    />
                  </div>
                </div>

                {/* Clean Cost Tier & Yellow Star Popularity Controls */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.7rem' }}>Cost Index Tier</label>
                    <select 
                      value={costIndex} 
                      onChange={(e) => setCostIndex(Number(e.target.value))} 
                      className="form-input" 
                      style={{ padding: '0.4rem', fontSize: '0.8rem', background: 'var(--bg-primary)' }}
                    >
                      <option value={1}>🏷️ Tier 1 (Budget)</option>
                      <option value={2}>🏷️ Tier 2 (Moderate)</option>
                      <option value={3}>🏷️ Tier 3 (Premium)</option>
                      <option value={4}>🏷️ Tier 4 (Luxury)</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.7rem' }}>Popularity Rating</label>
                    <select 
                      value={popularity} 
                      onChange={(e) => setPopularity(Number(e.target.value))} 
                      className="form-input" 
                      style={{ padding: '0.4rem', fontSize: '0.8rem', background: 'var(--bg-primary)' }}
                    >
                      <option value={5}>⭐⭐⭐⭐⭐ (5/5 Top Iconic)</option>
                      <option value={4}>⭐⭐⭐⭐ (4/5 Very Popular)</option>
                      <option value={3}>⭐⭐⭐ (3/5 Standard)</option>
                      <option value={2}>⭐⭐ (2/5 Hidden Gem)</option>
                      <option value={1}>⭐ (1/5 Off-path)</option>
                    </select>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" style={{ padding: '0.55rem', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                  Add Destination to Route 📍
                </button>
              </form>
            </div>

            {/* List of stops with Reorder and Gold Stars */}
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Itinerary Route Stops ({sortedStops.length})</span>
              </h3>

              {sortedStops.length === 0 ? (
                <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  No destination stops added yet. Use the form above or browse the catalog to add stops.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {sortedStops.map((stop, index) => {
                    const isActive = stop.id === selectedStopId;
                    const stopExpense = stop.activities ? stop.activities.reduce((acc, act) => acc + (act.cost || 0), 0) : 0;
                    const tier = COST_TIER_LABELS[stop.cost_index || 2] || COST_TIER_LABELS[2];

                    return (
                      <div 
                        key={stop.id} 
                        onClick={() => setSelectedStopId(stop.id)}
                        className={`glass-panel ${isActive ? 'active' : ''}`}
                        style={{ 
                          padding: '1rem', 
                          cursor: 'pointer', 
                          borderLeft: isActive ? '4px solid var(--accent-primary)' : '1px solid var(--border-glass)',
                          background: isActive ? 'rgba(99, 102, 241, 0.12)' : 'var(--bg-glass)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '50%', width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 'bold' }}>
                              {index + 1}
                            </span>
                            <strong style={{ fontSize: '0.98rem' }}>{stop.city_name}</strong>
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{stop.country}</span>
                            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              {renderStars(stop.popularity || 5)}
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem', marginLeft: '1.9rem', alignItems: 'center' }}>
                            <span>{stop.arrival_date || 'No Date'}</span>
                            <span>•</span>
                            <span style={{ color: tier.color, fontWeight: 600 }}>{tier.label}</span>
                            <span>•</span>
                            <span style={{ color: 'var(--accent-success)', fontWeight: 600 }}>{formatCurrency(stopExpense)}</span>
                          </div>
                        </div>

                        {/* Reorder and Delete */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginLeft: '0.5rem' }} onClick={e => e.stopPropagation()}>
                          <button 
                            disabled={index === 0}
                            onClick={() => handleReorderStop(index, 'up')}
                            style={{ background: 'transparent', border: 'none', cursor: index === 0 ? 'default' : 'pointer', color: index === 0 ? 'rgba(255,255,255,0.1)' : 'var(--text-secondary)', padding: '2px' }}
                            title="Move Stop Up"
                          >
                            <ArrowUp size={15} />
                          </button>
                          <button 
                            disabled={index === sortedStops.length - 1}
                            onClick={() => handleReorderStop(index, 'down')}
                            style={{ background: 'transparent', border: 'none', cursor: index === sortedStops.length - 1 ? 'default' : 'pointer', color: index === sortedStops.length - 1 ? 'rgba(255,255,255,0.1)' : 'var(--text-secondary)', padding: '2px' }}
                            title="Move Stop Down"
                          >
                            <ArrowDown size={15} />
                          </button>
                          <button 
                            onClick={(e) => handleDeleteStop(stop.id, stop.city_name, e)}
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--accent-danger)', padding: '2px', marginLeft: '4px' }}
                            title="Remove Stop"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>

          {/* Right Column: Activities for the selected stop */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {activeStop ? (
              <>
                <div className="glass-panel" style={{ padding: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--accent-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>Selected Stop</span>
                      <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.5rem', margin: 0 }}>
                        {activeStop.city_name}, {activeStop.country}
                      </h2>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span className="badge badge-primary">{activeStop.arrival_date || 'No Date'}</span>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        {renderStars(activeStop.popularity || 5)}
                      </div>
                    </div>
                  </div>

                  {/* Add Custom Activity form */}
                  <form onSubmit={handleAddActivity} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', background: 'rgba(255,255,255,0.02)', padding: '1.25rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '1.5rem' }}>
                    <h4 style={{ gridColumn: '1 / -1', fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', margin: 0 }}>
                      Schedule Activity & Expenses
                    </h4>
                    
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.7rem' }}>Activity Title</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="e.g. Sabarmati Ashram Tour / Boat Ride..." 
                        value={actName} 
                        onChange={(e) => setActName(e.target.value)} 
                        className="form-input" 
                        style={{ padding: '0.45rem', fontSize: '0.82rem' }}
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.7rem' }}>Category</label>
                      <select 
                        value={actCategory} 
                        onChange={(e) => setActCategory(e.target.value)} 
                        className="form-input" 
                        style={{ padding: '0.45rem', fontSize: '0.82rem', background: 'var(--bg-primary)' }}
                      >
                        <option value="sightseeing">🏛️ Sightseeing</option>
                        <option value="food">🍕 Food & Dining</option>
                        <option value="adventure">🏄‍♂️ Adventure/Sports</option>
                        <option value="transport">🚆 Transport</option>
                        <option value="stay">🏨 Accommodation</option>
                        <option value="shopping">🛍️ Shopping</option>
                        <option value="other">✨ Other</option>
                      </select>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.7rem' }}>
                        Cost ({activeCurrency.flag} {activeCurrency.code} {activeCurrency.symbol})
                      </label>
                      <input 
                        type="number" 
                        step="any"
                        placeholder={`0.00 ${activeCurrency.symbol}`} 
                        value={actCost} 
                        onChange={(e) => setActCost(e.target.value)} 
                        className="form-input" 
                        style={{ padding: '0.45rem', fontSize: '0.82rem' }}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: 0 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.7rem' }}>Duration (h)</label>
                        <input 
                          type="number" 
                          step="0.5"
                          value={actDuration} 
                          onChange={(e) => setActDuration(e.target.value)} 
                          className="form-input" 
                          style={{ padding: '0.45rem', fontSize: '0.82rem' }}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.7rem' }}>Time</label>
                        <select 
                          value={actTime} 
                          onChange={(e) => setActTime(e.target.value)} 
                          className="form-input" 
                          style={{ padding: '0.45rem', fontSize: '0.82rem', background: 'var(--bg-primary)' }}
                        >
                          <option value="morning">Morning</option>
                          <option value="afternoon">Afternoon</option>
                          <option value="evening">Evening</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-group" style={{ gridColumn: '1 / -1', marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.7rem' }}>Notes & Booking Details</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Guided heritage walk, camera pass included..." 
                        value={actNotes} 
                        onChange={(e) => setActNotes(e.target.value)} 
                        className="form-input" 
                        style={{ padding: '0.45rem', fontSize: '0.82rem' }}
                      />
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ gridColumn: '1 / -1', padding: '0.55rem', fontSize: '0.85rem' }}>
                      Add Activity to {activeStop.city_name}
                    </button>
                  </form>

                  {/* List of current activities */}
                  <div>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                      Planned Schedule ({activeStop.activities ? activeStop.activities.length : 0})
                    </h4>
                    
                    {(!activeStop.activities || activeStop.activities.length === 0) ? (
                      <div style={{ padding: '2rem 0', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        No activities scheduled yet. Add one above or pick from suggestions below.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {activeStop.activities.map(act => (
                          <div 
                            key={act.id} 
                            style={{ 
                              display: 'flex', 
                              justifyContent: 'space-between', 
                              alignItems: 'center', 
                              background: 'rgba(255,255,255,0.03)', 
                              padding: '0.75rem 1rem', 
                              borderRadius: '8px',
                              borderLeft: '3px solid var(--accent-primary)'
                            }}
                          >
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{act.name}</span>
                                <span className="badge badge-primary" style={{ fontSize: '0.65rem', padding: '1px 5px' }}>{act.category}</span>
                              </div>
                              <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                                <span style={{ textTransform: 'capitalize' }}>{act.time_of_day}</span>
                                <span>•</span>
                                <span>{act.duration_hours}h duration</span>
                                {act.notes && <span>• {act.notes}</span>}
                              </div>
                            </div>
                            
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                              <span style={{ fontWeight: 'bold', color: 'var(--accent-success)', fontSize: '0.92rem' }}>
                                {formatCurrency(act.cost)}
                              </span>
                              <button 
                                onClick={() => handleDeleteActivity(act.id, act.name)} 
                                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--accent-danger)' }}
                                title="Delete Activity"
                              >
                                <Trash2 style={{ width: '15px', height: '15px' }} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Recommendations panel */}
                {recommendations.length > 0 && (
                  <div className="glass-panel" style={{ padding: '1.25rem' }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--accent-secondary)' }}>
                      <Sparkles style={{ width: '18px', height: '18px' }} /> Curated Suggestions for {activeStop.city_name}
                    </h3>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {recommendations.map(rec => (
                        <div 
                          key={rec.id} 
                          style={{ 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'center', 
                            padding: '0.75rem', 
                            background: 'rgba(255,255,255,0.02)', 
                            borderRadius: '8px', 
                            border: '1px dashed rgba(255,255,255,0.08)' 
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{rec.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>
                              {rec.description}
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                              <span style={{ textTransform: 'capitalize' }}>{rec.category}</span>
                              <span>•</span>
                              <span>{rec.time_of_day}</span>
                              <span>•</span>
                              <span>{rec.duration_hours}h</span>
                            </div>
                          </div>
                          
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <span style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--accent-success)' }}>
                              {formatCurrency(rec.cost)}
                            </span>
                            <button 
                              onClick={() => handleAddRecommendedActivity(rec)}
                              className="btn btn-secondary" 
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                            >
                              <Plus style={{ width: '12px', height: '12px' }} /> Add
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                <Info style={{ width: '36px', height: '36px', color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
                <h4 style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>No Stop Selected</h4>
                <p style={{ fontSize: '0.85rem' }}>Select a destination from the left route stops to manage its activities, schedules, and view recommended events.</p>
              </div>
            )}

          </div>

        </div>
      )}

      {/* Direct Browse Indian States & Global Cities Catalog Modal */}
      {showCatalogModal && (
        <div className="modal-overlay animate-fade-in" onClick={() => setShowCatalogModal(false)} style={{ zIndex: 900 }}>
          <div 
            className="modal-content glass-panel animate-scale-up" 
            style={{ maxWidth: '820px', width: '92%', maxHeight: '85vh', display: 'flex', flexDirection: 'column', padding: '1.75rem', position: 'relative' }} 
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Globe size={22} color="var(--accent-secondary)" /> All Indian States & Global Cities
                </h2>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  1-Click to select any destination stop for your itinerary
                </p>
              </div>
              <button onClick={() => setShowCatalogModal(false)} className="btn btn-secondary btn-icon">
                ✕
              </button>
            </div>

            {/* Region Filter Bar & Search */}
            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
                <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="text"
                  placeholder="Filter destinations by name or state..."
                  value={catalogSearch}
                  onChange={e => setCatalogSearch(e.target.value)}
                  className="form-input"
                  style={{ width: '100%', paddingLeft: '2.3rem', fontSize: '0.85rem' }}
                />
              </div>

              <select 
                value={selectedRegionFilter} 
                onChange={e => setSelectedRegionFilter(e.target.value)}
                className="form-input"
                style={{ width: 'auto', minWidth: '200px', fontWeight: 600, fontSize: '0.85rem' }}
              >
                {REGIONS_LIST.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            {/* Destination Grid */}
            <div style={{ flex: 1, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '0.85rem', paddingRight: '4px' }}>
              {filteredCatalog.map(dest => {
                const tier = COST_TIER_LABELS[dest.costIndex] || COST_TIER_LABELS[2];
                return (
                  <div 
                    key={dest.name}
                    className="glass-panel glass-panel-hoverable"
                    style={{ padding: '0.85rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRadius: '10px' }}
                    onClick={() => handleSelectFromCatalog(dest)}
                  >
                    <div>
                      <div style={{ height: '100px', borderRadius: '6px', overflow: 'hidden', marginBottom: '0.6rem', position: 'relative' }}>
                        <img src={dest.image} alt={dest.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <span className="badge badge-primary" style={{ position: 'absolute', top: '0.35rem', left: '0.35rem', fontSize: '0.68rem' }}>
                          {dest.flag} {dest.state || dest.country}
                        </span>
                      </div>
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                        <strong style={{ fontSize: '0.95rem' }}>{dest.name}</strong>
                      </div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: '1.3', marginBottom: '0.5rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {dest.description}
                      </p>
                    </div>

                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.45rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.7rem', color: tier.color, fontWeight: 700 }}>
                        {tier.label}
                      </span>
                      {renderStars(dest.popularity)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: '1rem', textAlign: 'right' }}>
              <button onClick={() => setShowCatalogModal(false)} className="btn btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
