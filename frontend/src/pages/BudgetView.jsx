import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import './BudgetView.css';

const COLORS = [
  '#6366f1', '#ec4899', '#f59e0b', '#10b981',
  '#3b82f6', '#ef4444', '#8b5cf6', '#14b8a6'
];

const BudgetView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [budget, setBudget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { navigate('/'); return; }

    const fetchBudget = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/trips/${id}/budget`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setBudget(res.data);
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401) {
          showToast('Session expired. Please log in again.', 'warning');
          navigate('/');
        } else {
          setError('Failed to load budget data.');
          showToast('Failed to load budget breakdown.', 'error');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchBudget();
  }, [id, navigate]);


  if (loading) return (
    <div className="loading">
      <div className="spinner"></div>
      <p>Loading budget...</p>
    </div>
  );

  if (error) return (
    <div className="loading"><p style={{ color: '#ef4444' }}>{error}</p></div>
  );

  const { trip, totalBudget, byActivityType, perStopBreakdown, stats } = budget;
  const total = parseFloat(totalBudget);
  const hasActivities = byActivityType && byActivityType.length > 0;

  const tripDays = stats?.total_days || 0;
  const dailyAvg = tripDays > 0 && total > 0 ? (total / tripDays).toFixed(2) : null;

  return (
    <div className="budget-container animate-fade-in">


      <main className="budget-content">
        <header className="budget-header">
          <h1>💰 Budget Breakdown</h1>
          <p className="subtitle">Real costs for <strong>{trip.name}</strong></p>
        </header>

        {/* Stats Row */}
        <div className="stats-row">
          <div className="stat-card glass-panel">
            <span className="stat-icon">📍</span>
            <div>
              <p className="stat-label">Total Stops</p>
              <p className="stat-value">{stats?.total_stops || 0}</p>
            </div>
          </div>
          <div className="stat-card glass-panel">
            <span className="stat-icon">📅</span>
            <div>
              <p className="stat-label">Total Days</p>
              <p className="stat-value">{tripDays}</p>
            </div>
          </div>
          <div className="stat-card glass-panel">
            <span className="stat-icon">💵</span>
            <div>
              <p className="stat-label">Total Budget</p>
              <p className="stat-value">₹{total.toLocaleString()}</p>
            </div>
          </div>
          {dailyAvg && (
            <div className="stat-card glass-panel">
              <span className="stat-icon">📊</span>
              <div>
                <p className="stat-label">Daily Average</p>
                <p className="stat-value">₹{parseFloat(dailyAvg).toLocaleString()}</p>
              </div>
            </div>
          )}
        </div>

        <div className="budget-grid">
          {/* Activity Type Breakdown */}
          <div className="budget-summary glass-panel">
            <h2>By Activity Type</h2>

            {!hasActivities ? (
              <div className="no-data">
                <p>🎯 No activities added yet.</p>
                <p className="sub">Add activities to your stops to see budget breakdown.</p>
                <button onClick={() => navigate(`/trip/${id}`)} className="btn-primary" style={{ marginTop: '16px' }}>
                  Go to Itinerary Builder
                </button>
              </div>
            ) : (
              <>
                <div className="total-amount">₹{total.toLocaleString()}</div>
                <div className="budget-bars">
                  {byActivityType.map((cat, idx) => {
                    const amt = parseFloat(cat.total_cost || 0);
                    const pct = total > 0 ? Math.round((amt / total) * 100) : 0;
                    const color = COLORS[idx % COLORS.length];
                    return (
                      <div key={cat.activity_type || idx} className="budget-category">
                        <div className="category-header">
                          <span>{cat.activity_type || 'Uncategorized'}</span>
                          <span>₹{amt.toLocaleString()} ({pct}%) · {cat.activity_count} item{cat.activity_count !== 1 ? 's' : ''}</span>
                        </div>
                        <div className="progress-bar-bg">
                          <div
                            className="progress-bar-fill"
                            style={{ width: `${pct}%`, backgroundColor: color }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Per-Stop Breakdown */}
          <div className="budget-tips glass-panel">
            <h2>Per Destination</h2>
            {(!perStopBreakdown || perStopBreakdown.length === 0) ? (
              <div className="no-data">
                <p>No stops added yet.</p>
              </div>
            ) : (
              <ul className="stop-budget-list">
                {perStopBreakdown.map((stop, idx) => {
                  const stopCost = parseFloat(stop.activities_cost || 0);
                  const stopPct = total > 0 ? Math.round((stopCost / total) * 100) : 0;
                  return (
                    <li key={idx} className="stop-budget-item">
                      <div className="stop-budget-header">
                        <span className="stop-budget-city">📍 {stop.city_name}, {stop.country}</span>
                        <span className="stop-budget-cost">₹{stopCost.toLocaleString()}</span>
                      </div>
                      <div className="stop-budget-meta">
                        <span>{stop.days} day{stop.days !== 1 ? 's' : ''}</span>
                        {stop.cost_index && <span>· City Index: {stop.cost_index}</span>}
                        {total > 0 && <span>· {stopPct}% of total</span>}
                      </div>
                      <div className="progress-bar-bg" style={{ marginTop: '8px' }}>
                        <div
                          className="progress-bar-fill"
                          style={{ width: `${stopPct}%`, backgroundColor: COLORS[idx % COLORS.length] }}
                        ></div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Dynamic Insights */}
            {hasActivities && (
              <div className="insights-section">
                <h3>💡 Insights</h3>
                <ul className="tips-list">
                  {dailyAvg && <li>Your daily average spend is <strong>₹{parseFloat(dailyAvg).toLocaleString()}</strong>.</li>}
                  {byActivityType.length > 0 && (() => {
                    const top = [...byActivityType].sort((a, b) => b.total_cost - a.total_cost)[0];
                    return <li><strong>{top.activity_type}</strong> is your biggest expense category.</li>;
                  })()}
                  {perStopBreakdown.length > 0 && (() => {
                    const topStop = [...perStopBreakdown].sort((a, b) => b.activities_cost - a.activities_cost)[0];
                    return <li><strong>{topStop.city_name}</strong> is your most expensive destination.</li>;
                  })()}
                </ul>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default BudgetView;

