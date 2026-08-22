import React, { useState, useEffect } from 'react';
import { Shield, Users, Compass, BarChart3, Database, TrendingUp, Info } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';

export default function AdminDashboard({ token }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const { formatCurrency, activeCurrency } = useCurrency();

  useEffect(() => {
    fetch('http://localhost:5000/api/admin/stats', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setAnalytics(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching admin stats:', err);
        setLoading(false);
      });
  }, [token]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-secondary)' }}>
        <p>Fetching platform analytics metrics...</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <Info style={{ width: '32px', height: '32px', margin: '0 auto 1rem' }} />
        <p>Failed to load analytics data.</p>
      </div>
    );
  }

  const { stats, topDestinations, costDistribution } = analytics;
  const maxDestinationVisits = Math.max(...topDestinations.map(d => d.visit_count), 1);
  const maxCategoryCost = Math.max(...costDistribution.map(c => c.total_cost), 1);

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 0' }}>
      
      {/* Page Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
        <div style={{ background: 'rgba(99, 102, 241, 0.15)', padding: '0.5rem', borderRadius: '8px', color: 'var(--accent-primary)' }}>
          <Shield style={{ width: '24px', height: '24px' }} />
        </div>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800 }}>Admin & Platform Analytics</h1>
          <p style={{ color: 'var(--text-secondary)' }}>System-wide usage stats and travel trends analysis</p>
        </div>
      </div>

      {/* Stats Counters */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'rgba(99, 102, 241, 0.12)', padding: '0.6rem', borderRadius: '8px', color: 'var(--accent-primary)' }}>
            <Users style={{ width: '22px', height: '22px' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Registered Users</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>{stats.users}</div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'rgba(6, 182, 212, 0.12)', padding: '0.6rem', borderRadius: '8px', color: 'var(--accent-secondary)' }}>
            <Compass style={{ width: '22px', height: '22px' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Total Trips</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>{stats.trips}</div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'rgba(16, 185, 129, 0.12)', padding: '0.6rem', borderRadius: '8px', color: 'var(--accent-success)' }}>
            <BarChart3 style={{ width: '22px', height: '22px' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Stops Tracked</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>{stats.stops}</div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'rgba(245, 158, 11, 0.12)', padding: '0.6rem', borderRadius: '8px', color: 'var(--accent-warning)' }}>
            <Database style={{ width: '22px', height: '22px' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Avg Budget Limit</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--accent-success)' }}>
              {formatCurrency(stats.avgBudget)}
            </div>
          </div>
        </div>

      </div>

      {/* Trends Graphs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        
        {/* Top Cities */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.2rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp style={{ color: 'var(--accent-primary)', width: '20px', height: '20px' }} />
            Top Destinations Added
          </h3>
          
          {topDestinations.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>No stop visits data generated yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {topDestinations.map((dest, i) => {
                const percent = Math.round((dest.visit_count / maxDestinationVisits) * 100);
                return (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                      <span style={{ fontWeight: 'bold' }}>{dest.city}, {dest.country}</span>
                      <span style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>{dest.visit_count} visits</span>
                    </div>
                    <div style={{ height: '14px', background: 'rgba(255,255,255,0.03)', borderRadius: '4px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.05)' }}>
                      <div 
                        style={{ 
                          width: `${percent}%`, 
                          height: '100%', 
                          background: 'linear-gradient(90deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)',
                          borderRadius: '4px',
                          transition: 'width 0.8s ease-out'
                        }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Global Financial Cost Allocation */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.2rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart3 style={{ color: 'var(--accent-secondary)', width: '20px', height: '20px' }} />
            Category Cost Allocation ({activeCurrency.code})
          </h3>
          
          {costDistribution.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>No costs logged on stops yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {costDistribution.map((dist, i) => {
                const percent = Math.round((dist.total_cost / maxCategoryCost) * 100);
                return (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                      <span style={{ textTransform: 'capitalize', fontWeight: 'bold' }}>{dist.category}</span>
                      <span style={{ color: 'var(--accent-success)', fontWeight: 'bold' }}>
                        {formatCurrency(dist.total_cost)} ({dist.count} items)
                      </span>
                    </div>
                    <div style={{ height: '14px', background: 'rgba(255,255,255,0.03)', borderRadius: '4px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.05)' }}>
                      <div 
                        style={{ 
                          width: `${percent}%`, 
                          height: '100%', 
                          background: 'linear-gradient(90deg, #10b981 0%, #06b6d4 100%)',
                          borderRadius: '4px',
                          transition: 'width 0.8s ease-out'
                        }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
