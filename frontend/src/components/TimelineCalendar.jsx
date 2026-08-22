import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin, Sparkles } from 'lucide-react';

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
        
        {/* Left Side: Calendar Grid */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CalendarIcon style={{ color: 'var(--accent-primary)', width: '20px', height: '20px' }} />
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h3>
            
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={prevMonth} className="btn btn-secondary" style={{ padding: '0.4rem' }}>
                <ChevronLeft style={{ width: '16px', height: '16px' }} />
              </button>
              <button onClick={nextMonth} className="btn btn-secondary" style={{ padding: '0.4rem' }}>
                <ChevronRight style={{ width: '16px', height: '16px' }} />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', fontWeight: 'bold', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', pb: '0.5rem' }}>
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Days Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.5rem' }}>
            {days.map((day, idx) => {
              const isSelected = day.dateStr === selectedDateStr;
              const hasStop = day.stops && day.stops.length > 0;
              const hasActivities = day.activities && day.activities.length > 0;

              return (
                <div 
                  key={idx}
                  onClick={() => day.dateStr && setSelectedDateStr(day.dateStr)}
                  className={`calendar-day-cell ${day.dateStr ? 'clickable' : ''}`}
                  style={{
                    minHeight: '80px',
                    padding: '0.5rem',
                    background: isSelected 
                      ? 'var(--bg-glass-active)' 
                      : day.date 
                        ? 'rgba(255, 255, 255, 0.02)' 
                        : 'transparent',
                    border: isSelected 
                      ? '1px solid var(--accent-primary)' 
                      : day.date 
                        ? '1px solid rgba(255, 255, 255, 0.05)' 
                        : 'none',
                    borderRadius: '8px',
                    cursor: day.dateStr ? 'pointer' : 'default',
                    opacity: day.date ? 1 : 0.2,
                    position: 'relative',
                    transition: 'all 0.2s',
                    boxShadow: isSelected ? 'var(--shadow-glow)' : 'none'
                  }}
                >
                  {day.date && (
                    <>
                      <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: isSelected ? 'white' : 'var(--text-secondary)' }}>
                        {day.date}
                      </div>

                      {/* City Stop Tag */}
                      {hasStop && (
                        <div style={{ 
                          fontSize: '0.7rem', 
                          background: 'rgba(99, 102, 241, 0.15)', 
                          color: '#818cf8', 
                          padding: '2px 4px', 
                          borderRadius: '4px', 
                          border: '1px solid rgba(99,102,241,0.2)',
                          marginTop: '4px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {day.stops[0].city_name}
                        </div>
                      )}

                      {/* Activities Indicators */}
                      {hasActivities && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', marginTop: '6px' }}>
                          {day.activities.slice(0, 3).map((act, index) => (
                            <span 
                              key={index} 
                              style={{ 
                                width: '6px', 
                                height: '6px', 
                                borderRadius: '50%', 
                                background: CATEGORY_COLORS[act.category] || '#64748b' 
                              }} 
                              title={act.name}
                            />
                          ))}
                          {day.activities.length > 3 && (
                            <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>+{day.activities.length - 3}</span>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>

        </div>

        {/* Right Side: Day Details Inspector */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.2rem', marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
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
              <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--accent-secondary)' }}>
                {new Date(selectedDateStr).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </div>

              {/* Stop information */}
              {selectedDayData.stops.map(stop => (
                <div key={stop.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '8px', borderLeft: '3px solid var(--accent-primary)' }}>
                  <MapPin style={{ width: '16px', height: '16px', color: 'var(--accent-primary)' }} />
                  <div>
                    <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>City Stop: {stop.city_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Cost Index: {'$'.repeat(stop.cost_index)} | Popularity: {stop.popularity}/5</div>
                  </div>
                </div>
              ))}

              {/* Activities list */}
              <div>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                  Activities Planned ({selectedDayData.activities.length})
                </h4>
                
                {selectedDayData.activities.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', italic: true }}>No activities listed for this stop yet. Add them in the builder.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {selectedDayData.activities.map(act => (
                      <div key={act.id} style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', borderLeft: `3px solid ${CATEGORY_COLORS[act.category] || '#64748b'}` }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{act.name}</span>
                          <span style={{ fontWeight: 'bold', fontSize: '0.85rem', color: 'var(--accent-success)' }}>${act.cost}</span>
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
              <Sparkles style={{ width: '36px', height: '36px', color: 'var(--text-muted)', marginBottom: '1rem' }} />
              <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                {new Date(selectedDateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
              <p style={{ fontSize: '0.85rem' }}>No stop or activities planned for this day.</p>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
