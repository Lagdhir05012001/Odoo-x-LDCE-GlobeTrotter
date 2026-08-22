import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import CreateTripModal from '../components/CreateTripModal';
import './Dashboard.css';

const API = 'http://localhost:5000/api';

const Dashboard = () => {
  const [trips, setTrips] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const navigate = useNavigate();
  const { showToast, showConfirm } = useToast();

  const token = localStorage.getItem('token');
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  const fetchTrips = async () => {
    try {
      const res = await axios.get(`${API}/trips`, authHeader);
      setTrips(res.data);
    } catch (error) {
      console.error(error);
      if (error.response?.status === 401) {
        localStorage.removeItem('token');
        showToast('Your session has expired. Please log in again.', 'warning');
        navigate('/');
      } else {
        showToast('Failed to load trips. Please refresh.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) { navigate('/'); return; }
    const storedUser = localStorage.getItem('user');
    if (storedUser) setUser(JSON.parse(storedUser));
    fetchTrips();
  }, []);

  const handleDeleteTrip = async (tripId, e) => {
    e.stopPropagation();
    const confirmed = await showConfirm({
      title: 'Delete Trip?',
      message: 'Are you sure you want to delete this trip and all its stops & activities? This action cannot be undone.',
      confirmText: 'Yes, Delete Trip',
      type: 'danger'
    });

    if (!confirmed) return;

    try {
      await axios.delete(`${API}/trips/${tripId}`, authHeader);
      setTrips(prev => prev.filter(t => t.id !== tripId));
      showToast('Trip deleted successfully.', 'success');
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.message || 'Failed to delete trip';
      showToast(msg, 'error');
    }
  };

  const getTripDuration = (start, end) => {
    const days = Math.ceil((new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24));
    return days > 0 ? `${days} day${days !== 1 ? 's' : ''}` : null;
  };

  return (
    <div className="dashboard-container">
      <main className="dashboard-content animate-fade-in">
        <div className="dashboard-header">
          <div>
            <h1>Welcome, {user?.name || 'Traveler'} 👋</h1>
            {!loading && <p className="subtitle">{trips.length} trip{trips.length !== 1 ? 's' : ''} planned</p>}
          </div>
          <button onClick={() => setIsCreateModalOpen(true)} className="btn-primary">+ Plan New Trip</button>
        </div>

        {loading ? (
          <div className="trips-loading">
            <div className="spinner"></div>
            <p>Loading your trips...</p>
          </div>
        ) : trips.length === 0 ? (
          <div className="empty-state glass-panel">
            <span style={{ fontSize: '3rem' }}>✈️</span>
            <p>You haven't planned any trips yet.</p>
            <p className="subtitle">Start your journey today!</p>
            <button onClick={() => setIsCreateModalOpen(true)} className="btn-primary" style={{ marginTop: '16px' }}>
              + Plan Your First Trip
            </button>
          </div>
        ) : (
          <div className="trips-grid">
            {trips.map(trip => {
              const duration = getTripDuration(trip.start_date, trip.end_date);
              return (
                <div key={trip.id} className="trip-card glass-panel">
                  {trip.cover_photo_url ? (
                    <img src={trip.cover_photo_url} alt={trip.name} className="trip-cover" />
                  ) : (
                    <div className="trip-cover-placeholder"></div>
                  )}
                  <div className="trip-card-body">
                    <div className="trip-card-header">
                      <h3>{trip.name}</h3>
                      <button
                        className="btn-delete-sm"
                        onClick={(e) => handleDeleteTrip(trip.id, e)}
                        title="Delete trip"
                      >✕</button>
                    </div>
                    <p className="trip-dates">
                      📅 {new Date(trip.start_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      {duration && <span className="trip-duration"> · {duration}</span>}
                    </p>
                    {trip.description && <p className="trip-desc">{trip.description}</p>}
                    {trip.is_public && <span className="trip-badge">🌐 Public</span>}
                    <button
                      onClick={() => navigate(`/trip/${trip.id}`)}
                      className="btn-primary w-100"
                      style={{ marginTop: '14px' }}
                    >
                      View Itinerary →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {isCreateModalOpen && (
        <CreateTripModal onClose={() => setIsCreateModalOpen(false)} />
      )}
    </div>
  );
};

export default Dashboard;


