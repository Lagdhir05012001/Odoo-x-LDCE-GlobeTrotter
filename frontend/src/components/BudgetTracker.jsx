import React from 'react';
import { ShieldAlert, Info, TrendingUp, DollarSign, PieChart, Sparkles, CheckCircle, Lightbulb } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';

const CATEGORY_COLORS = {
  sightseeing: '#6366f1', // Indigo
  food: '#10b981',        // Emerald
  adventure: '#06b6d4',   // Cyan
  transport: '#f59e0b',   // Amber
  stay: '#ec4899',        // Pink
  shopping: '#8b5cf6',    // Purple
  other: '#64748b'        // Slate
};

export default function BudgetTracker({ trip }) {
  const { formatCurrency, activeCurrency } = useCurrency();

  const budget = trip.budget_limit || 1000;
  
  // Calculate total duration in days
  const start = new Date(trip.start_date);
  const end = new Date(trip.end_date);
  const totalDays = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1);

  // Flatten all activities across stops
  const allActivities = [];
  if (trip.stops) {
    trip.stops.forEach(stop => {
      if (stop.activities) {
        stop.activities.forEach(act => {
          allActivities.push({
            ...act,
            cityName: stop.city_name,
            arrivalDate: stop.arrival_date
          });
        });
      }
    });
  }

  const totalSpent = allActivities.reduce((acc, curr) => acc + (curr.cost || 0), 0);
  const isOverBudget = totalSpent > budget;
  const avgCostPerDay = Math.round(totalSpent / totalDays);
  const remainingBudget = Math.max(0, budget - totalSpent);

  // Group by category
  const categories = ['sightseeing', 'food', 'adventure', 'transport', 'stay', 'shopping', 'other'];
  const categoryData = categories.map(cat => {
    const cost = allActivities
      .filter(act => act.category === cat)
      .reduce((acc, curr) => acc + (curr.cost || 0), 0);
    return { name: cat, cost, color: CATEGORY_COLORS[cat] || '#64748b' };
  }).filter(c => c.cost > 0);

  // Group by day for daily costs
  const dailyCosts = Array.from({ length: totalDays }, (_, i) => {
    const currentDay = new Date(start);
    currentDay.setDate(start.getDate() + i);
    const dateStr = currentDay.toISOString().split('T')[0];

    const cost = allActivities.reduce((acc, act) => {
      if (act.arrivalDate === dateStr) {
        return acc + (act.cost || 0);
      }
      return acc;
    }, 0);

    return { day: `Day ${i + 1}`, cost, date: dateStr };
  });

  // Calculate SVG Donut chart dimensions
  const radius = 50;
  const circumference = 2 * Math.PI * radius; // ~314.16
  let accumulatedPercent = 0;

  const donutSlices = categoryData.map(cat => {
    const percent = totalSpent > 0 ? cat.cost / totalSpent : 0;
    const strokeDash = `${percent * circumference} ${circumference}`;
    const strokeOffset = circumference - (accumulatedPercent * circumference);
    accumulatedPercent += percent;
    return { ...cat, strokeDash, strokeOffset };
  });

  // Max daily cost for scaling bar chart
  const maxDailyCost = Math.max(...dailyCosts.map(d => d.cost), 100);

  return (
    <div className="animate-fade-in" style={{ padding: '1.5rem 0' }}>
      
      {/* Alert Banner */}
      {isOverBudget ? (
        <div className="glass-panel animate-slide-up" style={{ padding: '1.25rem', marginBottom: '2rem', display: 'flex', gap: '1rem', alignItems: 'center', borderColor: 'var(--accent-danger)', background: 'rgba(239,68,68,0.08)' }}>
          <ShieldAlert style={{ color: 'var(--accent-danger)', flexShrink: 0, width: '28px', height: '28px' }} />
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f87171', marginBottom: '0.2rem' }}>
              Budget Alert: Spending Exceeded!
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Your planned expenses are <strong style={{ color: '#fff' }}>{formatCurrency(totalSpent)}</strong>, which exceeds your budget limit of <strong style={{ color: '#fff' }}>{formatCurrency(budget)}</strong> by <strong style={{ color: 'var(--accent-danger)' }}>{formatCurrency(totalSpent - budget)}</strong> in {activeCurrency.code}.
            </p>
          </div>
        </div>
      ) : (
        <div className="glass-panel animate-slide-up" style={{ padding: '1.25rem', marginBottom: '2rem', display: 'flex', gap: '1rem', alignItems: 'center', borderColor: 'var(--accent-success)', background: 'rgba(16,185,129,0.08)' }}>
          <CheckCircle style={{ color: 'var(--accent-success)', flexShrink: 0, width: '28px', height: '28px' }} />
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--accent-success)', marginBottom: '0.2rem' }}>
              Budget On Track!
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              You have <strong style={{ color: '#fff' }}>{formatCurrency(remainingBudget)}</strong> remaining out of your total {formatCurrency(budget)} allocation.
            </p>
          </div>
        </div>
      )}

      {/* Stats summary row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Spent</span>
          <span style={{ fontSize: '1.75rem', fontWeight: 800, color: isOverBudget ? 'var(--accent-danger)' : 'var(--accent-success)' }}>
            {formatCurrency(totalSpent)}
          </span>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Budget Limit</span>
          <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {formatCurrency(budget)}
          </span>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Avg. Cost / Day</span>
          <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-secondary)' }}>
            {formatCurrency(avgCostPerDay)}
          </span>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Trip Length</span>
          <span style={{ fontSize: '1.75rem', fontWeight: 800 }}>
            {totalDays} {totalDays === 1 ? 'Day' : 'Days'}
          </span>
        </div>
      </div>

      {/* Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        
        {/* Category Breakdown (Donut Chart) */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, marginBottom: '1.5rem', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <PieChart size={20} color="var(--accent-primary)" /> Expenses by Category ({activeCurrency.code})
          </h3>
          
          {categoryData.length === 0 ? (
            <div style={{ padding: '3rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <Info style={{ width: '32px', height: '32px', color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
              <p>No activities added yet to generate charts.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '2rem', justifyContent: 'center' }}>
              
              {/* SVG Donut */}
              <div style={{ position: 'relative', width: '160px', height: '160px' }}>
                <svg width="100%" height="100%" viewBox="0 0 120 120" style={{ transform: 'rotate(-90deg)' }}>
                  <circle cx="60" cy="60" r={radius} fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="12" />
                  {donutSlices.map((slice, index) => (
                    <circle
                      key={index}
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="transparent"
                      stroke={slice.color}
                      strokeWidth="12"
                      strokeDasharray={slice.strokeDash}
                      strokeDashoffset={slice.strokeOffset}
                      strokeLinecap="round"
                      style={{ transition: 'stroke-dashoffset 0.5s ease-in-out' }}
                    />
                  ))}
                </svg>
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Total</span>
                  <strong style={{ fontSize: '1rem', fontWeight: 800 }}>{formatCurrency(totalSpent)}</strong>
                </div>
              </div>

              {/* Legends */}
              <div style={{ flex: 1, minWidth: '150px', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {categoryData.map((cat, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem' }}>
                      <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: cat.color, display: 'inline-block' }} />
                      <span style={{ textTransform: 'capitalize' }}>{cat.name}</span>
                    </div>
                    <span style={{ fontSize: '0.88rem', fontWeight: 'bold' }}>
                      {formatCurrency(cat.cost)} ({Math.round((cat.cost / totalSpent) * 100)}%)
                    </span>
                  </div>
                ))}
              </div>

            </div>
          )}
        </div>

        {/* Daily Spending (Bar Chart) */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, marginBottom: '1.5rem', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={20} color="var(--accent-secondary)" /> Daily Spending Breakdown
          </h3>
          
          {totalSpent === 0 ? (
            <div style={{ padding: '3rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <TrendingUp style={{ width: '32px', height: '32px', color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
              <p>Add activities with costs to build a daily timeline.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginTop: '0.5rem' }}>
              {dailyCosts.map((dayData, index) => {
                const percent = Math.round((dayData.cost / maxDailyCost) * 100);
                return (
                  <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '55px', fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {dayData.day}
                    </div>
                    
                    {/* Horizontal Bar */}
                    <div style={{ flex: 1, height: '24px', background: 'rgba(255,255,255,0.03)', borderRadius: '6px', overflow: 'hidden', position: 'relative', border: '1px solid rgba(255,255,255,0.05)' }}>
                      <div 
                        style={{ 
                          width: `${Math.max(2, percent)}%`, 
                          height: '100%', 
                          background: 'var(--accent-gradient)', 
                          borderRadius: '6px',
                          transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)'
                        }} 
                      />
                      {dayData.cost > 0 && (
                        <span style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%)', fontSize: '0.78rem', fontWeight: 'bold' }}>
                          {formatCurrency(dayData.cost)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Smart Budget Advice Tips */}
      <div className="glass-panel" style={{ padding: '1.5rem', background: 'linear-gradient(135deg, rgba(99,102,241,0.08) 0%, rgba(6,182,212,0.05) 100%)' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.15rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-secondary)' }}>
          <Lightbulb size={20} /> Smart Multi-Country Budget Tips ({activeCurrency.flag} {activeCurrency.code})
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          <div style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)' }}>
            <strong style={{ color: '#fff', display: 'block', marginBottom: '0.2rem' }}>💡 Local FX Buffering</strong>
            Keep a ~10-15% buffer for live card exchange markups and ATM foreign transaction fees when traveling abroad.
          </div>
          <div style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)' }}>
            <strong style={{ color: '#fff', display: 'block', marginBottom: '0.2rem' }}>🚆 Off-Peak Transport</strong>
            Booking high-speed rail passes and intercity buses in advance can reduce your transport category cost by up to 35%.
          </div>
          <div style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)' }}>
            <strong style={{ color: '#fff', display: 'block', marginBottom: '0.2rem' }}>🎟️ City Pass Savings</strong>
            Bundle museum entries and public transit passes in destinations like Paris, Rome, and Tokyo for maximum savings.
          </div>
        </div>
      </div>

    </div>
  );
}
