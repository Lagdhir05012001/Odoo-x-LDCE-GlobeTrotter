import React, { useState, useEffect } from 'react';
import { MapPin, Calendar, Plus, Trash2, ArrowUp, ArrowDown, Sparkles, DollarSign, Clock, LayoutGrid, Check, Info } from 'lucide-react';
import ItineraryView from './ItineraryView';
import TimelineCalendar from './TimelineCalendar';
import BudgetTracker from './BudgetTracker';

export default function ItineraryBuilder({ token, tripId, setView }) {
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('builder'); // 'builder', 'timeline', 'calendar', 'budget'
  const [selectedStopId, setSelectedStopId] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  
  // Forms states
  const [citySearch, setCitySearch] = useState('');
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [selectedCity, setSelectedCity] = useState(null);
  const [arrivalDate, setArrivalDate] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [costIndex, setCostIndex] = useState(3);
  const [popularity, setPopularity] = useState(3);

  const [actName, setActName] = useState('');
  const [actCategory, setActCategory] = useState('sightseeing');
  const [actCost, setActCost] = useState('');
  const [actDuration, setActDuration] = useState('1');
  const [actTime, setActTime] = useState('morning');
  const [actNotes, setActNotes] = useState('');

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
          // Keep active stop or fallback to first stop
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

  // Search Cities
  const handleCitySearch = (e) => {
    const q = e.target.value;
    setCitySearch(q);
    if (q.trim().length > 1) {
      fetch(`http://localhost:5000/api/cities?q=${encodeURIComponent(q)}`)
        .then(res => res.json())
        .then(data => setCitySuggestions(data))
        .catch(err => console.error(err));
    } else {
      setCitySuggestions([]);
    }
  };

  // Add Stop
  const handleAddStop = async (e) => {
    e.preventDefault();
    if (!selectedCity) {
      alert('Please select a city from the list');
      return;
    }

    try {
      const res = await fetch(`http://localhost:5000/api/trips/${tripId}/stops`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          city_name: selectedCity.name,
          country: selectedCity.country,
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
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Stop
  const handleDeleteStop = async (stopId, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this stop? All associated activities will be deleted.')) return;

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
    
    // Swap order_index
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
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Add Custom Activity
  const handleAddActivity = async (e) => {
    e.preventDefault();
    if (!actName.trim()) return;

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
          cost: parseFloat(actCost) || 0.0,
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
      }
    } catch (err) {
      console.error(err);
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
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Activity
  const handleDeleteActivity = async (actId) => {
    if (!window.confirm('Delete this activity?')) return;
    try {
      const res = await fetch(`http://localhost:5000/api/activities/${actId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchTripDetails();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-secondary)' }}>Loading trip details builder...</div>;
  }

  if (!trip) {
    return <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-secondary)' }}>Trip not found.</div>;
  }

  // Find active stop object
  const activeStop = trip.stops ? trip.stops.find(s => s.id === selectedStopId) : null;
  const sortedStops = trip.stops ? [...trip.stops].sort((a, b) => a.order_index - b.order_index) : [];

  return (
    <div className="animate-fade-in" style={{ padding: '1.5rem 0' }}>
      
      {/* Trip Info Header */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '1.5rem', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.25rem' }}>{trip.name}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <Calendar style={{ width: '14px', height: '14px' }} />
            {trip.start_date} to {trip.end_date} | {trip.description || 'No description'}
          </p>
        </div>
        
        {/* Navigation sub-tabs */}
        <div className="nav-tabs">
          <button onClick={() => setActiveTab('builder')} className={`nav-tab ${activeTab === 'builder' ? 'active' : ''}`}>Builder</button>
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
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '2rem', flexWrap: 'wrap' }}>
          
          {/* Left Column: Stops List & Add Stop Form */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Add Stop Form */}
            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Plus style={{ color: 'var(--accent-primary)', width: '18px', height: '18px' }} /> Add Stop
              </h3>
              
              <form onSubmit={handleAddStop} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                
                {/* City Search Bar */}
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    required
                    placeholder="Search city (e.g. Paris)..."
                    value={citySearch}
                    onChange={handleCitySearch}
                    className="form-input"
                    style={{ width: '100%', fontSize: '0.85rem', padding: '0.5rem 0.75rem' }}
                  />
                  {/* City search autocomplete dropdown */}
                  {citySearch && citySuggestions.length > 0 && (
                    <div className="glass-panel" style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10, overflow: 'hidden', maxHeight: '180px', overflowY: 'auto' }}>
                      {citySuggestions.map(city => (
                        <div 
                          key={city.id} 
                          onClick={() => {
                            setSelectedCity(city);
                            setCitySearch(`${city.name}, ${city.country}`);
                            setCitySuggestions([]);
                            setCostIndex(city.cost_index);
                            setPopularity(city.popularity);
                          }}
                          style={{ padding: '0.6rem 0.8rem', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}
                        >
                          <strong>{city.name}</strong>, {city.country}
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
                      min={trip.start_date}
                      max={trip.end_date}
                      value={arrivalDate} 
                      onChange={(e) => setArrivalDate(e.target.value)} 
                      className="form-input" 
                      style={{ padding: '0.4rem', fontSize: '0.8rem' }}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.7rem' }}>Departure</label>
                    <input 
                      type="date" 
                      min={arrivalDate || trip.start_date}
                      max={trip.end_date}
                      value={departureDate} 
                      onChange={(e) => setDepartureDate(e.target.value)} 
                      className="form-input" 
                      style={{ padding: '0.4rem', fontSize: '0.8rem' }}
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem', width: '100%', fontSize: '0.85rem' }}>
                  Add Stop
                </button>
              </form>
            </div>

            {/* Stops list container */}
            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
                Stops Timeline ({sortedStops.length})
              </h3>
              
              {sortedStops.length === 0 ? (
                <div style={{ padding: '1.5rem 0', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  No stops added. Add a stop above.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {sortedStops.map((stop, index) => {
                    const isActive = stop.id === selectedStopId;
                    return (
                      <div 
                        key={stop.id}
                        onClick={() => setSelectedStopId(stop.id)}
                        className={`glass-panel ${isActive ? 'active' : ''}`}
                        style={{
                          padding: '0.85rem',
                          cursor: 'pointer',
                          background: isActive ? 'var(--bg-glass-active)' : 'rgba(255,255,255,0.02)',
                          borderColor: isActive ? 'var(--accent-primary)' : 'var(--border-glass)',
                          borderLeft: isActive ? '4px solid var(--accent-primary)' : '1px solid var(--border-glass)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          justifyContent: 'space-between',
                          transition: 'all 0.2s'
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.9rem', fontWeight: 'bold' }}>
                            <MapPin style={{ width: '14px', height: '14px', color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)' }} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{stop.city_name}</span>
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                            {stop.arrival_date}
                          </div>
                        </div>

                        {/* Reordering and deleting buttons */}
                        <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                          <button 
                            disabled={index === 0} 
                            onClick={() => handleReorderStop(index, 'up')}
                            style={{ padding: '0.2rem', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                            title="Move Stop Up"
                          >
                            <ArrowUp style={{ width: '14px', height: '14px' }} />
                          </button>
                          <button 
                            disabled={index === sortedStops.length - 1} 
                            onClick={() => handleReorderStop(index, 'down')}
                            style={{ padding: '0.2rem', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                            title="Move Stop Down"
                          >
                            <ArrowDown style={{ width: '14px', height: '14px' }} />
                          </button>
                          <button 
                            onClick={(e) => handleDeleteStop(stop.id, e)}
                            style={{ padding: '0.2rem', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--accent-danger)' }}
                            title="Delete Stop"
                          >
                            <Trash2 style={{ width: '14px', height: '14px' }} />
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--accent-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>Selected Stop</span>
                      <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.4rem' }}>{activeStop.city_name}, {activeStop.country}</h2>
                    </div>
                    <span className="badge badge-primary">{activeStop.arrival_date}</span>
                  </div>

                  {/* Add Custom Activity form */}
                  <form onSubmit={handleAddActivity} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)', marginBottom: '1.5rem' }}>
                    <h4 style={{ gridColumn: '1 / -1', fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Add Activity Schedule
                    </h4>
                    
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.7rem' }}>Activity Name</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="Visit Louvre Museum..." 
                        value={actName} 
                        onChange={(e) => setActName(e.target.value)} 
                        className="form-input" 
                        style={{ padding: '0.4rem', fontSize: '0.8rem' }}
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.7rem' }}>Category</label>
                      <select 
                        value={actCategory} 
                        onChange={(e) => setActCategory(e.target.value)} 
                        className="form-input" 
                        style={{ padding: '0.4rem', fontSize: '0.8rem', background: 'var(--bg-primary)' }}
                      >
                        <option value="sightseeing">Sightseeing</option>
                        <option value="food">Food & Dining</option>
                        <option value="adventure">Adventure/Sports</option>
                        <option value="transport">Transport</option>
                        <option value="stay">Accommodation</option>
                        <option value="shopping">Shopping</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.7rem' }}>Cost ($)</label>
                      <input 
                        type="number" 
                        placeholder="0.00" 
                        value={actCost} 
                        onChange={(e) => setActCost(e.target.value)} 
                        className="form-input" 
                        style={{ padding: '0.4rem', fontSize: '0.8rem' }}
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
                          style={{ padding: '0.4rem', fontSize: '0.8rem' }}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.7rem' }}>Time</label>
                        <select 
                          value={actTime} 
                          onChange={(e) => setActTime(e.target.value)} 
                          className="form-input" 
                          style={{ padding: '0.4rem', fontSize: '0.8rem', background: 'var(--bg-primary)' }}
                        >
                          <option value="morning">Morning</option>
                          <option value="afternoon">Afternoon</option>
                          <option value="evening">Evening</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-group" style={{ gridColumn: '1 / -1', marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.7rem' }}>Notes / Description</label>
                      <input 
                        type="text" 
                        placeholder="Optional notes (e.g. entry ticket pre-booked)..." 
                        value={actNotes} 
                        onChange={(e) => setActNotes(e.target.value)} 
                        className="form-input" 
                        style={{ padding: '0.4rem', fontSize: '0.8rem' }}
                      />
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ gridColumn: '1 / -1', padding: '0.5rem', fontSize: '0.85rem' }}>
                      Add Activity
                    </button>
                  </form>

                  {/* List of current activities */}
                  <div>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                      Schedules Planned ({activeStop.activities ? activeStop.activities.length : 0})
                    </h4>
                    
                    {(!activeStop.activities || activeStop.activities.length === 0) ? (
                      <div style={{ padding: '2rem 0', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        No activities scheduled yet. Formulate them above or pick one from suggestions below.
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
                              borderLeft: '3px solid rgba(255, 255, 255, 0.15)'
                            }}
                          >
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{act.name}</span>
                                <span className="badge badge-primary" style={{ fontSize: '0.65rem', padding: '1px 4px' }}>{act.category}</span>
                              </div>
                              <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                                <span style={{ textTransform: 'capitalize' }}>{act.time_of_day}</span>
                                <span>•</span>
                                <span>{act.duration_hours}h duration</span>
                                {act.notes && <span>• {act.notes}</span>}
                              </div>
                            </div>
                            
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                              <span style={{ fontWeight: 'bold', color: 'var(--accent-success)', fontSize: '0.9rem' }}>
                                ${act.cost}
                              </span>
                              <button 
                                onClick={() => handleDeleteActivity(act.id)} 
                                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--accent-danger)' }}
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
                      <Sparkles style={{ width: '18px', height: '18px' }} /> Recommended Activities in {activeStop.city_name}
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
                            background: 'rgba(255,255,255,0.01)', 
                            borderRadius: '8px', 
                            border: '1px dashed rgba(255,255,255,0.05)' 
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
                            <span style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--accent-success)' }}>${rec.cost}</span>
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
                <p style={{ fontSize: '0.85rem' }}>Select a stop from the left timeline panel to manage its activities, schedules, and view recommended events.</p>
              </div>
            )}

          </div>

        </div>
      )}

    </div>
  );
}
