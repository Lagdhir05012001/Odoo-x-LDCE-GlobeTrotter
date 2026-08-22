import React, { useState } from 'react';
import { MapPin, Calendar, Clock, Award, Landmark, LayoutList, Columns, Star } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';

const CATEGORY_ICONS = {
  sightseeing: '🏛️',
  food: '🍕',
  adventure: '🧗',
  transport: '✈️',
  stay: '🏨',
  shopping: '🛍️',
  other: '✨'
};

const COST_TIER_LABELS = {
  1: { label: 'Budget-friendly', color: '#10b981' },
  2: { label: 'Moderate', color: '#06b6d4' },
  3: { label: 'Premium', color: '#f59e0b' },
  4: { label: 'Luxury', color: '#ec4899' }
};

const renderStars = (rating = 5) => {
  const count = Math.max(1, Math.min(5, rating || 5));
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
      {Array.from({ length: count }).map((_, i) => (
        <Star key={i} size={13} fill="#facc15" color="#eab308" />
      ))}
    </span>
  );
};

export default function ItineraryView({ trip }) {
  const [viewMode, setViewMode] = useState('timeline'); // 'timeline' or 'grid'
  const { formatCurrency } = useCurrency();

  const stops = trip.stops || [];

  // Sort stops by order index
  const sortedStops = [...stops].sort((a, b) => a.order_index - b.order_index);

  if (sortedStops.length === 0) {
    return (
      <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <MapPin style={{ width: '40px', height: '40px', color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
        <p>No stops added to this trip yet. Go to the Builder to add your first destination.</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ padding: '1.5rem 0' }}>
      
      {/* Header and Toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.5rem' }}>Itinerary Preview</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Review your complete journey and daily schedules</p>
        </div>

        <div className="nav-tabs">
          <button 
            onClick={() => setViewMode('timeline')} 
            className={`nav-tab ${viewMode === 'timeline' ? 'active' : ''}`}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <LayoutList style={{ width: '16px', height: '16px' }} /> Timeline
          </button>
          <button 
            onClick={() => setViewMode('grid')} 
            className={`nav-tab ${viewMode === 'grid' ? 'active' : ''}`}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Columns style={{ width: '16px', height: '16px' }} /> City Cards
          </button>
        </div>
      </div>

      {/* Render Timeline View */}
      {viewMode === 'timeline' && (
        <div className="timeline-track">
          {sortedStops.map((stop, index) => {
            const hasActivities = stop.activities && stop.activities.length > 0;
            const tier = COST_TIER_LABELS[stop.cost_index || 2] || COST_TIER_LABELS[2];

            return (
              <div key={stop.id} className="timeline-item">
                
                {/* Timeline Dot with number */}
                <div className="timeline-dot">
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'white' }}>{index + 1}</span>
                </div>

                <div className="glass-panel" style={{ padding: '1.5rem', background: 'rgba(255,255,255,0.02)' }}>
                  
                  {/* Stop header details */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <MapPin style={{ color: 'var(--accent-primary)', width: '20px', height: '20px' }} />
                      <div>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.25rem', margin: 0 }}>{stop.city_name}</h3>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{stop.country}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      <span className="badge badge-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Calendar style={{ width: '12px', height: '12px' }} />
                        {stop.arrival_date || 'No Date'} {stop.departure_date ? `to ${stop.departure_date}` : ''}
                      </span>
                      <span className="badge" style={{ background: 'rgba(255,255,255,0.06)', color: tier.color, fontWeight: 700 }}>
                        {tier.label}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        {renderStars(stop.popularity || 5)}
                      </div>
                    </div>
                  </div>

                  {/* Activities list */}
                  <div>
                    <h4 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem', letterSpacing: '0.5px' }}>
                      Activities Planned
                    </h4>

                    {!hasActivities ? (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>
                        No activities scheduled for this stop yet.
                      </p>
                    ) : (
                      <div style={{ display: 'grid', gap: '0.75rem' }}>
                        {stop.activities.map(act => (
                          <div 
                            key={act.id} 
                            style={{ 
                              display: 'flex', 
                              justifyContent: 'space-between', 
                              alignItems: 'center', 
                              background: 'rgba(255,255,255,0.03)', 
                              padding: '0.75rem 1rem', 
                              borderRadius: '8px',
                              borderLeft: '3px solid rgba(255,255,255,0.1)'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <span style={{ fontSize: '1.25rem' }}>
                                {CATEGORY_ICONS[act.category] || '✨'}
                              </span>
                              <div>
                                <div style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>{act.name}</div>
                                <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                                  <span style={{ textTransform: 'capitalize' }}>{act.time_of_day}</span>
                                  <span style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                                    <Clock style={{ width: '12px', height: '12px' }} /> {act.duration_hours}h
                                  </span>
                                </div>
                                {act.notes && (
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                                    Note: {act.notes}
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            <div style={{ fontWeight: 'bold', color: 'var(--accent-success)', fontSize: '0.95rem' }}>
                              {formatCurrency(act.cost)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Render Grid Cards View */}
      {viewMode === 'grid' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {sortedStops.map((stop, index) => {
            const hasActivities = stop.activities && stop.activities.length > 0;
            const tier = COST_TIER_LABELS[stop.cost_index || 2] || COST_TIER_LABELS[2];

            return (
              <div key={stop.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary)', fontWeight: 'bold', textTransform: 'uppercase' }}>Stop {index + 1}</span>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.25rem', marginTop: '0.1rem' }}>{stop.city_name}</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{stop.country}</p>
                  </div>
                  <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
                    {stop.arrival_date || 'No Date'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem' }}>
                  <span className="badge" style={{ background: 'rgba(255,255,255,0.06)', color: tier.color, fontWeight: 700 }}>
                    {tier.label}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    {renderStars(stop.popularity || 5)}
                  </div>
                </div>

                <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.75rem', flex: 1 }}>
                  <h4 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Schedules</h4>
                  {!hasActivities ? (
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No activities planned.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {stop.activities.map(act => (
                        <div key={act.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', background: 'rgba(255,255,255,0.02)', padding: '0.4rem 0.6rem', borderRadius: '4px' }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '180px' }}>
                            {CATEGORY_ICONS[act.category] || '✨'} {act.name}
                          </span>
                          <span style={{ fontWeight: 'bold', color: 'var(--accent-success)' }}>{formatCurrency(act.cost)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
