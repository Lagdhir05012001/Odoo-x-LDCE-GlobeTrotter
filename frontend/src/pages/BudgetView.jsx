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
  const [dailyLimit, setDailyLimit] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { navigate('/'); return; }

    const fetchBudget = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/trips/${id}/budget`, {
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

  const { trip, totalBudget, byActivityType, perStopBreakdown, dailyBreakdown, stats } = budget;
  const total = Number.isFinite(Number(totalBudget)) ? Number(totalBudget) : 0;
  const hasActivities = byActivityType && byActivityType.length > 0;
  const categoryTotals = (byActivityType || []).reduce((totals, item) => {
    const type = (item.activity_type || '').toLowerCase();
    const category = type.includes('transport') || type.includes('travel') ? 'Transport'
      : type.includes('stay') || type.includes('hotel') || type.includes('lodg') ? 'Stay'
        : type.includes('food') || type.includes('meal') ? 'Meals' : 'Activities';
    totals[category] = (totals[category] || 0) + Number(item.total_cost || 0);
    return totals;
  }, {});
  const categories = Object.entries(categoryTotals);

  const tripDays = Number(stats?.total_days) || 0;
  const dailyAvg = tripDays > 0 && total > 0 ? (total / tripDays).toFixed(2) : null;

  return (
    <div className="budget-container animate-fade-in">


      <main className="budget-content">
        <header className="budget-header">
          <h1>💰 Budget Breakdown</h1>
          <p className="subtitle">Real costs for <strong>{trip.name}</strong></p>
          <label className="daily-limit">Daily alert threshold ₹ <input type="number" min="0" value={dailyLimit} onChange={(e) => setDailyLimit(e.target.value)} placeholder="Optional" /></label>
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
            <h2>Cost Breakdown</h2>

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
                <div className="budget-chart-row">
                  <div className="budget-donut" style={{ background: `conic-gradient(${categories.map(([, amount], index) => `${COLORS[index % COLORS.length]} ${categories.slice(0, index).reduce((sum, [, value]) => sum + value, 0) / total * 360}deg ${(categories.slice(0, index + 1).reduce((sum, [, value]) => sum + value, 0) / total) * 360}deg`).join(', ')})` }} aria-label="Budget category chart" />
                  <div className="budget-legend">{categories.map(([category, amount], index) => <span key={category}><i style={{ background: COLORS[index % COLORS.length] }} />{category}: ₹{amount.toLocaleString()}</span>)}</div>
                </div>
                <div className="budget-bars">
                  {categories.map(([category, amount], idx) => {
                    const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
                    return <div key={category} className="budget-category">
                      <div className="category-header"><span>{category}</span><span>₹{amount.toLocaleString()} ({pct}%)</span></div>
                      <div className="progress-bar-bg"><div className="progress-bar-fill" style={{ width: `${pct}%`, backgroundColor: COLORS[idx % COLORS.length] }} /></div>
                    </div>;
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
        {dailyLimit && dailyAvg && Number(dailyAvg) > Number(dailyLimit) && <div className="budget-alert" role="alert">⚠ Your daily average is ₹{Number(dailyAvg).toLocaleString()} which is above your ₹{Number(dailyLimit).toLocaleString()} daily threshold.</div>}
        {dailyBreakdown?.length > 0 && <section className="daily-breakdown glass-panel"><h2>Daily spending</h2>{dailyBreakdown.map((day, index) => { const cost = Number(day.daily_cost || 0); const overLimit = dailyLimit && cost > Number(dailyLimit); return <div className={`daily-row ${overLimit ? 'over-budget' : ''}`} key={`${day.date || 'undated'}-${index}`}><span>{day.date ? new Date(day.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : 'Date not set'}</span><span>{day.activity_count} activit{Number(day.activity_count) === 1 ? 'y' : 'ies'}</span><strong>₹{cost.toLocaleString()}</strong>{overLimit && <b>Over limit</b>}</div>; })}</section>}
      </main>
    </div>
  );
};

export default BudgetView;

