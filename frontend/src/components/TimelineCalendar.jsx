import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin, Sparkles, DollarSign } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';

const CATEGORY_COLORS = {
  sightseeing: '#6366f1',
  food: '#10b981',
  adventure: '#06b6d4',
  transport: '#f59e0b',
  stay: '#ec4899',
  shopping: '#8b5cf6',
  other: '#64748b'
};

export default function TimelineCalendar({ trip }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState('');
  const [days, setDays] = useState([]);
  
  const { formatCurrency, activeCurrency } = useCurrency();

  // Set current month/year to the trip's start date initially
  useEffect(() => {
    if (trip && trip.start_date) {
      const tripStart = new Date(trip.start_date);
      if (!isNaN(tripStart)) {
        setCurrentDate(tripStart);
        setSelectedDateStr(trip.start_date);
      }
    }
  }, [trip]);

  useEffect(() => {
    generateCalendar();
  }, [currentDate, trip]);

  const generateCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // First day of the month
    const firstDay = new Date(year, month, 1);
    const startDayOfWeek = firstDay.getDay(); // 0 is Sunday, 6 is Saturday

    // Number of days in the month
    const totalDays = new Date(year, month + 1, 0).getDate();

    const tempDays = [];
    
    // Pad previous month's days
    for (let i = 0; i < startDayOfWeek; i++) {
      tempDays.push({ date: null, isCurrentMonth: false });
    }

    // Current month's days
    for (let d = 1; d <= totalDays; d++) {
      const dayDate = new Date(year, month, d);
      const dateStr = dayDate.toISOString().split('T')[0];
      
      // Find stops matching this date
      const stopsOnDay = (trip.stops || []).filter(stop => stop.arrival_date === dateStr);
      
      // Find activities on this date
      const activitiesOnDay = [];
      (trip.stops || []).forEach(stop => {
        if (stop.arrival_date === dateStr && stop.activities) {
          stop.activities.forEach(act => {
            activitiesOnDay.push({ ...act, stopCity: stop.city_name });
          });
        }
      });

      tempDays.push({
        date: d,
        dateStr,
        isCurrentMonth: true,
        stops: stopsOnDay,
        activities: activitiesOnDay
      });
    }

    setDays(tempDays);
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  // Get selected day details
  const selectedDayData = days.find(d => d.dateStr === selectedDateStr);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="animate-fade-in" style={{ padding: '1.5rem 0' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '2rem', flexWrap: 'wrap' }}>
        
        {/* Calendar View Panel */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          
          {/* Header Controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <CalendarIcon style={{ color: 'var(--accent-primary)', width: '22px', height: '22px' }} />
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.4rem', margin: 0 }}>
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </h2>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={prevMonth} className="btn btn-secondary btn-icon" style={{ padding: '0.4rem' }}>
                <ChevronLeft size={18} />
              </button>
              <button onClick={nextMonth} className="btn btn-secondary btn-icon" style={{ padding: '0.4rem' }}>
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {/* Days of week header */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', fontWeight: 'bold', color: 'var(--text-muted)', fontSize: '0.8rem', paddingBottom: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          {/* Calendar Grid Cells */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginTop: '0.5rem' }}>
            {days.map((day, index) => {
              if (!day.date) {
                return <div key={`empty-${index}`} style={{ height: '75px', background: 'transparent' }} />;
              }

              const isSelected = day.dateStr === selectedDateStr;
              const hasStop = day.stops && day.stops.length > 0;
              const hasActivities = day.activities && day.activities.length > 0;
              const dayCost = hasActivities ? day.activities.reduce((acc, act) => acc + (act.cost || 0), 0) : 0;

              return (
                <div
                  key={`day-${index}`}
                  onClick={() => setSelectedDateStr(day.dateStr)}
                  className={`calendar-day-cell ${day.dateStr ? 'clickable' : ''}`}
                  style={{
                    height: '80px',
                    padding: '0.4rem',
                    background: isSelected 
                      ? 'rgba(99, 102, 241, 0.25)' 
                      : hasStop 
                        ? 'rgba(6, 182, 212, 0.08)' 
                        : 'rgba(255, 255, 255, 0.02)',
                    borderRadius: '8px',
                    border: isSelected 
                      ? '1px solid var(--accent-primary)' 
                      : hasStop 
                        ? '1px solid rgba(6, 182, 212, 0.2)' 
                        : '1px solid rgba(255, 255, 255, 0.04)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: isSelected ? 'bold' : 'normal', color: isSelected ? '#fff' : 'var(--text-secondary)' }}>
                      {day.date}
                    </span>
                    {dayCost > 0 && (
                      <span style={{ fontSize: '0.65rem', color: 'var(--accent-success)', fontWeight: 'bold' }}>
                        {formatCurrency(dayCost)}
                      </span>
                    )}
                  </div>

                  {/* Indicators for stops and activities */}
                  <div>
                    {hasStop && (
                      <div style={{ background: 'var(--accent-primary)', color: '#fff', fontSize: '0.65rem', padding: '1px 4px', borderRadius: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: '2px' }}>
                        📍 {day.stops[0].city_name}
                      </div>
                    )}
                    {hasActivities && (
                      <div style={{ display: 'flex', gap: '2px', overflow: 'hidden' }}>
                        {day.activities.slice(0, 3).map((act, i) => (
                          <div 
                            key={i} 
                            style={{ width: '6px', height: '6px', borderRadius: '50%', background: CATEGORY_COLORS[act.category] || '#64748b' }} 
                            title={`${act.name} (${formatCurrency(act.cost)})`}
                          />
                        ))}
                        {day.activities.length > 3 && (
                          <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', lineHeight: '6px' }}>+{day.activities.length - 3}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

        </div>

        {/* Selected Date Inspector Sidebar */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.2rem', marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '0.5rem' }}>
            Daily Itinerary Inspector
          </h3>

          {!selectedDateStr ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>
              <Clock style={{ width: '36px', height: '36px', color: 'var(--text-muted)', marginBottom: '1rem' }} />
              <p>Click any active date on the calendar to view its schedules.</p>
            </div>
          ) : selectedDayData && (selectedDayData.stops.length > 0 || selectedDayData.activities.length > 0) ? (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* Date details */}
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--accent-secondary)' }}>
                {new Date(selectedDateStr).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </div>

              {/* Stop information */}
              {selectedDayData.stops.map(stop => {
                const tier = {
                  1: 'Budget-friendly',
                  2: 'Moderate',
                  3: 'Premium',
                  4: 'Luxury'
                }[stop.cost_index || 2] || 'Moderate';

                return (
                  <div key={stop.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '8px', borderLeft: '3px solid var(--accent-primary)' }}>
                    <MapPin style={{ width: '16px', height: '16px', color: 'var(--accent-primary)', flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>City Stop: {stop.city_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
                        <span>Tier: {tier}</span>
                        <span>•</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '1px' }}>
                          {Array.from({ length: Math.max(1, Math.min(5, stop.popularity || 5)) }).map((_, idx) => (
                            <span key={idx} style={{ color: '#facc15' }}>★</span>
                          ))}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Activities list */}
              <div>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                  Activities Planned ({selectedDayData.activities.length})
                </h4>
                
                {selectedDayData.activities.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No activities listed for this stop yet. Add them in the builder tab.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {selectedDayData.activities.map(act => (
                      <div key={act.id} style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', borderLeft: `3px solid ${CATEGORY_COLORS[act.category] || '#64748b'}` }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{act.name}</span>
                          <span style={{ fontWeight: 'bold', fontSize: '0.85rem', color: 'var(--accent-success)' }}>
                            {formatCurrency(act.cost)}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          <span style={{ textTransform: 'capitalize' }}>Category: {act.category}</span>
                          <span>Time: {act.time_of_day}</span>
                          <span>Dur: {act.duration_hours}h</span>
                        </div>
                        {act.notes && (
                          <div style={{ marginTop: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)', borderTop: '1px dashed rgba(255,255,255,0.05)', paddingTop: '0.25rem' }}>
                            Note: {act.notes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>
              <p>No stops or scheduled activities for this date.</p>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
