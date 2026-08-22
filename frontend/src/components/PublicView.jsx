import React, { useState, useEffect } from 'react';
import { Compass, Calendar, MapPin, Copy, Clock, LogIn, Sparkles, AlertCircle, Wallet } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';

export default function PublicView({ shareId, token, setView, setSelectedTripId, openLoginModal }) {
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copying, setCopying] = useState(false);

  const { formatCurrency, activeCurrency } = useCurrency();
  const { addToast } = useToast();

  useEffect(() => {
    if (shareId) {
      fetchTripDetails();
    }
  }, [shareId]);

  const fetchTripDetails = () => {
    setLoading(true);
    fetch(`http://localhost:5000/api/public/trips/${shareId}`)
      .then(res => res.json())
      .then(data => {
        if (data && data.id) {
          setTrip(data);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching public trip:', err);
        setLoading(false);
      });
  };

  const handleCopyTrip = async () => {
    if (!token) {
      addToast('Please sign in first to clone this trip!', 'info');
      openLoginModal();
      return;
    }

    setCopying(true);
    try {
      const res = await fetch(`http://localhost:5000/api/public/trips/${shareId}/copy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.ok) {
        const data = await res.json();
        addToast('Trip successfully copied to your dashboard! 🚀', 'success');
        setSelectedTripId(data.id);
        setView('builder');
      } else {
        addToast('Failed to copy trip.', 'error');
      }
    } catch (err) {
      console.error('Error copying trip:', err);
      addToast('Network error while copying trip', 'error');
    } finally {
      setCopying(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '6rem 0', color: 'var(--text-secondary)' }}>
        <h2>Loading shared itinerary...</h2>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', maxWidth: '500px', margin: '4rem auto' }}>
        <AlertCircle style={{ width: '48px', height: '48px', color: 'var(--accent-danger)', margin: '0 auto 1rem' }} />
        <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '0.5rem' }}>Itinerary Not Found</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
          This shared link may have expired or is invalid. Double check the address and try again.
        </p>
        <button onClick={() => setView('dashboard')} className="btn btn-primary">Go to Homepage</button>
      </div>
    );
  }

  const budget = trip.budget_limit || 1000;
  const stops = trip.stops || [];
  const sortedStops = [...stops].sort((a, b) => a.order_index - b.order_index);
  const totalSpent = sortedStops.reduce((sum, stop) => {
    return sum + (stop.activities || []).reduce((subSum, act) => subSum + (act.cost || 0), 0);
  }, 0);

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 0', maxWidth: '850px', margin: '0 auto' }}>
      
      {/* Top action bar */}
      <div className="glass-panel animate-float" style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', background: 'rgba(99, 102, 241, 0.12)', borderColor: 'var(--accent-primary)', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>
          <Sparkles style={{ color: 'var(--accent-secondary)', width: '18px', height: '18px' }} />
          <span>Viewing shared journey. Want to clone and customize it?</span>
        </div>
        <button onClick={handleCopyTrip} disabled={copying} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Copy style={{ width: '16px', height: '16px' }} /> {copying ? 'Copying...' : 'Copy Trip to Dashboard'}
        </button>
      </div>

      {/* Main Cover Banner */}
      <div className="glass-panel" style={{ overflow: 'hidden', marginBottom: '2rem', borderRadius: '16px' }}>
        <div style={{ height: '240px', position: 'relative' }}>
          <img 
            src={trip.cover_image || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&auto=format&fit=crop&q=80'} 
            alt={trip.name} 
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div style={{ position: 'absolute', bottom: '1.25rem', left: '1.25rem', right: '1.25rem', background: 'linear-gradient(transparent, rgba(0,0,0,0.85))', padding: '1rem', borderRadius: '8px' }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 800, margin: 0, textShadow: '0 2px 4px rgba(0,0,0,0.6)' }}>
              {trip.name}
            </h1>
            <p style={{ color: 'white', textShadow: '0 1px 2px rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.9rem', marginTop: '0.25rem', margin: 0 }}>
              <Calendar style={{ width: '14px', height: '14px' }} /> {trip.start_date || 'No Date'} to {trip.end_date || 'No Date'}
            </p>
          </div>
        </div>
        <div style={{ padding: '1.5rem' }}>
          <p style={{ color: 'var(--text-secondary)', lineHeight: '1.5', fontSize: '0.95rem' }}>
            {trip.description || 'No description provided for this shared travel plan.'}
          </p>
          <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '1rem', fontSize: '0.88rem', flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--accent-secondary)' }}><strong>Stops:</strong> {stops.length} Cities</span>
            <span style={{ color: 'var(--accent-success)' }}><strong>Estimated Cost:</strong> {formatCurrency(totalSpent)}</span>
            <span style={{ color: 'var(--text-muted)' }}><strong>Budget Cap:</strong> {formatCurrency(budget)}</span>
          </div>
        </div>
      </div>

      {/* Stops Timeline list */}
      <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.4rem', marginBottom: '1.5rem' }}>
        Travel Stops & Daily Activities
      </h3>
      
      <div className="timeline-track">
        {sortedStops.map((stop, index) => (
          <div key={stop.id} className="timeline-item">
            
            <div className="timeline-dot">
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'white' }}>{index + 1}</span>
            </div>

            <div className="glass-panel" style={{ padding: '1.25rem', background: 'rgba(255,255,255,0.02)' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem', marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <MapPin style={{ width: '16px', height: '16px', color: 'var(--accent-primary)' }} />
                  <div>
                    <strong style={{ fontSize: '1.1rem' }}>{stop.city_name}</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginLeft: '0.4rem' }}>{stop.country}</span>
                  </div>
                </div>
                
                {stop.arrival_date && (
                  <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
                    {stop.arrival_date}
                  </span>
                )}
              </div>

              {/* Stop activities */}
              <div>
                {(!stop.activities || stop.activities.length === 0) ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontStyle: 'italic' }}>No activities logged for this stop.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {stop.activities.map(act => (
                      <div key={act.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '0.5rem 0.75rem', borderRadius: '6px' }}>
                        <div>
                          <div style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>{act.name}</div>
                          <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                            <span style={{ textTransform: 'capitalize' }}>{act.category}</span>
                            <span>•</span>
                            <span>{act.time_of_day}</span>
                            <span>•</span>
                            <span>{act.duration_hours}h</span>
                          </div>
                        </div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 'bold', color: 'var(--accent-success)' }}>
                          {formatCurrency(act.cost)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
