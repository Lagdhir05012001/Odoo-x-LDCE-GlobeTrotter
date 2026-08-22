import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import './ItineraryBuilder.css';

const API = 'http://localhost:5000/api';

const ACTIVITY_TYPES = [
  'Sightseeing', 'Culture', 'Food', 'Adventure', 
  'Entertainment', 'Nature', 'Shopping', 'Cruise', 'Art'
];

const ItineraryBuilder = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast, showConfirm } = useToast();

  const [trip, setTrip] = useState(null);
  const [cities, setCities] = useState([]);
  const [loadingCities, setLoadingCities] = useState(true);
  const [selectedStop, setSelectedStop] = useState(null);
  const [activities, setActivities] = useState([]);
  const [availableActivities, setAvailableActivities] = useState([]);

  // Trip Stop scheduling form
  const [newStop, setNewStop] = useState({ city_id: '', arrival_date: '', departure_date: '' });
  const [addingStop, setAddingStop] = useState(false);

  // Master City Modal state
  const [showCityModal, setShowCityModal] = useState(false);
  const [masterCityForm, setMasterCityForm] = useState({ name: '', country: '', cost_index: '100', description: '' });
  const [savingCity, setSavingCity] = useState(false);

  // Stop Activity scheduling form
  const [newActivity, setNewActivity] = useState({ activity_id: '', scheduled_time: '', actual_cost: '' });
  const [addingActivity, setAddingActivity] = useState(false);

  // Master Activity Modal state
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [masterActivityForm, setMasterActivityForm] = useState({
    name: '',
    activity_type: 'Sightseeing',
    estimated_cost: '',
    duration_minutes: 60,
    description: ''
  });
  const [savingActivity, setSavingActivity] = useState(false);

  const token = localStorage.getItem('token');
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  // Fetch full trip with its stops
  const fetchTrip = async () => {
    const res = await axios.get(`${API}/trips/${id}`, authHeader);
    setTrip(res.data);
    return res.data;
  };

  // Fetch all cities from master data
  const fetchCities = async () => {
    try {
      setLoadingCities(true);
      const citiesRes = await axios.get(`${API}/cities`);
      setCities(citiesRes.data);
      return citiesRes.data;
    } catch {
      showToast('Failed to load cities catalog.', 'error');
      return [];
    } finally {
      setLoadingCities(false);
    }
  };

  // Fetch activities scheduled for a specific stop
  const fetchStopActivities = async (stop) => {
    try {
      const res = await axios.get(`${API}/trips/${id}/stops/${stop.id}/activities`, authHeader);
      setActivities(res.data);
    } catch {
      setActivities([]);
    }
  };

  // Fetch master activities available for a city
  const fetchAvailableActivities = async (cityId) => {
    if (!cityId) return;
    try {
      const res = await axios.get(`${API}/activities?city_id=${cityId}`);
      setAvailableActivities(res.data);
    } catch {
      setAvailableActivities([]);
    }
  };

  useEffect(() => {
    if (!token) { navigate('/'); return; }

    const init = async () => {
      try {
        await fetchTrip();
        await fetchCities();
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401) {
          showToast('Session expired. Please log in again.', 'warning');
          navigate('/');
        } else {
          showToast('Failed to load trip details.', 'error');
        }
      }
    };
    init();
  }, [id]);

  useEffect(() => {
    if (!selectedStop) return;
    fetchStopActivities(selectedStop);
    fetchAvailableActivities(selectedStop.city_id);
  }, [selectedStop]);

  // ==========================================
  // 1. MASTER CITY CREATION (Does NOT add to stop)
  // ==========================================
  const handleSaveMasterCity = async (e) => {
    e.preventDefault();
    if (!masterCityForm.name.trim() || !masterCityForm.country.trim()) {
      showToast('Please provide both City Name and Country.', 'warning');
      return;
    }

    setSavingCity(true);
    try {
      const cityRes = await axios.post(`${API}/cities`, {
        name: masterCityForm.name.trim(),
        country: masterCityForm.country.trim(),
        cost_index: masterCityForm.cost_index ? parseFloat(masterCityForm.cost_index) : 100,
        description: masterCityForm.description.trim() || null
      });

      const newCityId = cityRes.data.id;
      showToast(`City "${masterCityForm.name}" added to Master Catalog! 🌆`, 'success');
      
      // Refresh city master list
      await fetchCities();
      
      // Auto-select this newly created city in the Stop creation dropdown for user convenience
      setNewStop(prev => ({ ...prev, city_id: newCityId }));
      
      // Reset form and close modal
      setMasterCityForm({ name: '', country: '', cost_index: '100', description: '' });
      setShowCityModal(false);
      
      showToast('You can now select arrival/departure dates and click "+ Add Stop to Trip".', 'info');
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to save city to master catalog';
      showToast(msg, 'error');
    } finally {
      setSavingCity(false);
    }
  };

  // ==========================================
  // 2. TRIP STOP SCHEDULING (From Master Cities)
  // ==========================================
  const handleAddStop = async (e) => {
    e.preventDefault();
    if (!newStop.city_id) {
      showToast('Please select a city from the master list.', 'warning');
      return;
    }

    if (newStop.arrival_date && newStop.departure_date && new Date(newStop.departure_date) < new Date(newStop.arrival_date)) {
      showToast('Departure date cannot be earlier than arrival date.', 'warning');
      return;
    }

    setAddingStop(true);
    try {
      await axios.post(`${API}/trips/${id}/stops`, {
        city_id: newStop.city_id,
        arrival_date: newStop.arrival_date || null,
        departure_date: newStop.departure_date || null,
        stop_order: (trip.stops?.length || 0) + 1
      }, authHeader);

      const updated = await fetchTrip();
      setNewStop({ city_id: '', arrival_date: '', departure_date: '' });

      if (updated.stops?.length > 0) {
        setSelectedStop(updated.stops[updated.stops.length - 1]);
      }
      showToast('Destination stop added to your itinerary! 📍', 'success');
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to add stop';
      showToast(msg, 'error');
    } finally {
      setAddingStop(false);
    }
  };

  const handleDeleteStop = async (stopId, e) => {
    e.stopPropagation();
    const confirmed = await showConfirm({
      title: 'Delete Destination Stop?',
      message: 'Are you sure you want to delete this stop and all scheduled activities? This cannot be undone.',
      confirmText: 'Yes, Delete Stop',
      type: 'danger'
    });

    if (!confirmed) return;

    try {
      await axios.delete(`${API}/trips/${id}/stops/${stopId}`, authHeader);
      if (selectedStop?.id === stopId) { setSelectedStop(null); setActivities([]); }
      await fetchTrip();
      showToast('Stop removed from itinerary.', 'success');
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to delete stop';
      showToast(msg, 'error');
    }
  };

  // ==========================================
  // 3. MASTER ACTIVITY CREATION (Does NOT add to stop)
  // ==========================================
  const handleSaveMasterActivity = async (e) => {
    e.preventDefault();
    if (!selectedStop) return;

    if (!masterActivityForm.name.trim()) {
      showToast('Please provide an activity name.', 'warning');
      return;
    }

    setSavingActivity(true);
    try {
      const actRes = await axios.post(`${API}/activities`, {
        city_id: selectedStop.city_id,
        name: masterActivityForm.name.trim(),
        activity_type: masterActivityForm.activity_type || 'Sightseeing',
        estimated_cost: masterActivityForm.estimated_cost ? parseFloat(masterActivityForm.estimated_cost) : 0,
        duration_minutes: masterActivityForm.duration_minutes ? parseInt(masterActivityForm.duration_minutes) : 60,
        description: masterActivityForm.description.trim() || null
      });

      const newActivityId = actRes.data.id;
      showToast(`Activity "${masterActivityForm.name}" added to City Master! 🌟`, 'success');
      
      // Refresh available master activities for this city
      await fetchAvailableActivities(selectedStop.city_id);

      // Pre-select the newly created activity in the Stop Scheduling dropdown
      setNewActivity(prev => ({ ...prev, activity_id: newActivityId }));

      // Reset form and close modal
      setMasterActivityForm({
        name: '',
        activity_type: 'Sightseeing',
        estimated_cost: '',
        duration_minutes: 60,
        description: ''
      });
      setShowActivityModal(false);

      showToast('Now choose scheduled time/cost below and click "+ Add to Stop".', 'info');
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to save activity to master catalog';
      showToast(msg, 'error');
    } finally {
      setSavingActivity(false);
    }
  };

  // ==========================================
  // 4. STOP ACTIVITY SCHEDULING (From Master Activities)
  // ==========================================
  const handleScheduleActivity = async (e) => {
    e.preventDefault();
    if (!selectedStop) return;

    if (!newActivity.activity_id) {
      showToast('Please select an activity from the catalog dropdown.', 'warning');
      return;
    }

    setAddingActivity(true);
    try {
      await axios.post(
        `${API}/trips/${id}/stops/${selectedStop.id}/activities`,
        {
          activity_id: newActivity.activity_id,
          actual_cost: newActivity.actual_cost ? parseFloat(newActivity.actual_cost) : null,
          scheduled_time: newActivity.scheduled_time || null
        },
        authHeader
      );

      await fetchStopActivities(selectedStop);
      setNewActivity({ activity_id: '', scheduled_time: '', actual_cost: '' });
      showToast('Activity scheduled for this stop! ✨', 'success');
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to schedule activity';
      showToast(msg, 'error');
    } finally {
      setAddingActivity(false);
    }
  };

  const handleDeleteActivity = async (activityId) => {
    const confirmed = await showConfirm({
      title: 'Remove Scheduled Activity?',
      message: 'Are you sure you want to remove this activity from your itinerary stop?',
      confirmText: 'Remove',
      type: 'danger'
    });

    if (!confirmed) return;

    try {
      await axios.delete(`${API}/trips/${id}/stops/${selectedStop.id}/activities/${activityId}`, authHeader);
      await fetchStopActivities(selectedStop);
      showToast('Activity removed from stop schedule.', 'info');
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to remove activity';
      showToast(msg, 'error');
    }
  };

  if (!trip) return (
    <div className="loading">
      <div className="spinner"></div>
      <p>Loading trip...</p>
    </div>
  );

  return (
    <div className="itinerary-container animate-fade-in">

      <main className="itinerary-content">
        {/* Trip Header Banner */}
        <header className="itinerary-header glass-panel">
          <h1>{trip.name}</h1>
          <p className="trip-dates">
            📅 {new Date(trip.start_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            &nbsp;→&nbsp;
            {new Date(trip.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          {trip.description && <p className="trip-desc">{trip.description}</p>}
        </header>

        {/* Builder Two-Column Grid */}
        <div className="builder-grid">
          {/* LEFT: Stops List & Add Stop Form */}
          <div className="left-panel">
            {/* Timeline Stops */}
            <div className="stops-list glass-panel">
              <h2>
                🗺️ Itinerary Stops
                <span className="stop-count">{trip.stops?.length || 0}</span>
              </h2>

              {(!trip.stops || trip.stops.length === 0) ? (
                <p className="empty-stops">No stops yet. Select a city from master data below to add your first destination!</p>
              ) : (
                <ul className="timeline">
                  {trip.stops.map((stop) => (
                    <li
                      key={stop.id}
                      className={`timeline-item ${selectedStop?.id === stop.id ? 'selected' : ''}`}
                      onClick={() => setSelectedStop(stop)}
                    >
                      <div className="timeline-marker"></div>
                      <div className="timeline-content">
                        <div className="stop-header">
                          <h3>📍 {stop.city_name}, {stop.country}</h3>
                          <button
                            className="btn-delete"
                            onClick={(e) => handleDeleteStop(stop.id, e)}
                            title="Delete stop"
                          >✕</button>
                        </div>
                        <p className="stop-dates">
                          {stop.arrival_date ? new Date(stop.arrival_date).toLocaleDateString() : 'TBD'} → {stop.departure_date ? new Date(stop.departure_date).toLocaleDateString() : 'TBD'}
                        </p>
                        {selectedStop?.id === stop.id && (
                          <span className="selected-badge">✓ Active Stop</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Add Destination Stop Card */}
            <div className="add-stop glass-panel">
              <div className="section-header-flex">
                <h2>➕ Add Destination Stop</h2>
                <button
                  type="button"
                  className="btn-pill-action"
                  onClick={() => setShowCityModal(true)}
                  title="Create a new City in Master Catalog"
                >
                  🏙️ + Master City
                </button>
              </div>

              <form onSubmit={handleAddStop} className="trip-form">
                <div className="form-group">
                  <label>Select City from Master Data</label>
                  <select
                    className="input-field"
                    value={newStop.city_id}
                    onChange={(e) => setNewStop({ ...newStop, city_id: e.target.value })}
                    required
                    disabled={loadingCities}
                  >
                    <option value="">{loadingCities ? 'Loading cities...' : 'Choose a destination city...'}</option>
                    {cities.map(city => (
                      <option key={city.id} value={city.id}>{city.name}, {city.country}</option>
                    ))}
                  </select>
                </div>

                <div className="form-row">
                  <div className="form-group w-50">
                    <label>Arrival Date</label>
                    <input
                      type="date"
                      className="input-field"
                      value={newStop.arrival_date}
                      onChange={(e) => setNewStop({ ...newStop, arrival_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group w-50">
                    <label>Departure Date</label>
                    <input
                      type="date"
                      className="input-field"
                      value={newStop.departure_date}
                      onChange={(e) => setNewStop({ ...newStop, departure_date: e.target.value })}
                    />
                  </div>
                </div>

                <button type="submit" className="btn-primary w-100" disabled={addingStop}>
                  {addingStop ? 'Adding Stop...' : '+ Add Stop to Trip'}
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT: Activities for Selected Stop */}
          <div className="right-panel">
            {selectedStop ? (
              <div className="activities-panel glass-panel">
                <div className="section-header-flex">
                  <div>
                    <h2>🎯 Scheduled Activities</h2>
                    <p className="subtitle" style={{ margin: 0 }}>📍 {selectedStop.city_name}, {selectedStop.country}</p>
                  </div>
                  <button
                    type="button"
                    className="btn-pill-action"
                    onClick={() => setShowActivityModal(true)}
                    title="Add new Activity to City Master Catalog"
                  >
                    ✨ + Master Activity
                  </button>
                </div>

                {activities.length === 0 ? (
                  <p className="empty-stops">No activities scheduled yet for this stop. Choose from master activities below!</p>
                ) : (
                  <ul className="activity-list">
                    {activities.map(act => (
                      <li key={act.id} className="activity-item">
                        <div className="activity-info">
                          <div>
                            <h4>{act.name}</h4>
                            <span className="activity-type">{act.activity_type}</span>
                            {act.scheduled_time && (
                              <p className="activity-meta">🕐 {new Date(act.scheduled_time).toLocaleString()}</p>
                            )}
                            {act.actual_cost && (
                              <p className="activity-meta">💵 ₹{act.actual_cost}</p>
                            )}
                          </div>
                        </div>
                        <button
                          className="btn-delete"
                          onClick={() => handleDeleteActivity(act.id)}
                          title="Remove activity from stop"
                        >✕</button>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Schedule Activity Form */}
                <form onSubmit={handleScheduleActivity} className="trip-form activity-form">
                  <h3>Schedule Activity for Stop</h3>

                  {availableActivities.length > 0 ? (
                    <>
                      <div className="form-group">
                        <label>Select Activity from {selectedStop.city_name} Master</label>
                        <select
                          className="input-field"
                          value={newActivity.activity_id}
                          onChange={(e) => setNewActivity({ ...newActivity, activity_id: e.target.value })}
                          required
                        >
                          <option value="">Choose an activity...</option>
                          {availableActivities.map(a => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.activity_type}){a.estimated_cost ? ` ~₹${a.estimated_cost}` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="form-row">
                        <div className="form-group w-50">
                          <label>Scheduled Time (optional)</label>
                          <input
                            type="datetime-local"
                            className="input-field"
                            value={newActivity.scheduled_time}
                            onChange={(e) => setNewActivity({ ...newActivity, scheduled_time: e.target.value })}
                          />
                        </div>
                        <div className="form-group w-50">
                          <label>Actual Cost ₹ (optional)</label>
                          <input
                            type="number"
                            className="input-field"
                            placeholder="e.g. 500"
                            value={newActivity.actual_cost}
                            onChange={(e) => setNewActivity({ ...newActivity, actual_cost: e.target.value })}
                          />
                        </div>
                      </div>

                      <button type="submit" className="btn-primary w-100" disabled={addingActivity}>
                        {addingActivity ? 'Scheduling...' : '+ Add Activity to Stop'}
                      </button>
                    </>
                  ) : (
                    <div className="no-catalog-banner">
                      <p>No master activities found for <strong>{selectedStop.city_name}</strong>.</p>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ marginTop: '10px' }}
                        onClick={() => setShowActivityModal(true)}
                      >
                        ✨ + Add Activity to Master Data
                      </button>
                    </div>
                  )}
                </form>
              </div>
            ) : (
              <div className="activities-panel glass-panel placeholder-panel">
                <div className="placeholder-content">
                  <span className="placeholder-icon">👈</span>
                  <h3>Select a Stop</h3>
                  <p>Click on any destination stop on the left to schedule its activities.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ======================================================== */}
      {/* MODAL 1: ADD CITY TO MASTER CATALOG (Independent Master Data) */}
      {/* ======================================================== */}
      {showCityModal && (
        <div className="modal-backdrop animate-fade-in" onClick={() => setShowCityModal(false)}>
          <div className="modal-content glass-panel animate-scale-up" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-icon">🏙️</span>
              <h3>Add City to Master Data</h3>
            </div>
            <p className="modal-subtitle">
              Saves a new destination into the Master Catalog. Once saved, it will be selectable for any trip stops.
            </p>

            <form onSubmit={handleSaveMasterCity} className="trip-form">
              <div className="form-row">
                <div className="form-group w-50">
                  <label>City Name *</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Zurich"
                    value={masterCityForm.name}
                    onChange={(e) => setMasterCityForm({ ...masterCityForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group w-50">
                  <label>Country *</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Switzerland"
                    value={masterCityForm.country}
                    onChange={(e) => setMasterCityForm({ ...masterCityForm, country: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Cost Index (optional)</label>
                <input
                  type="number"
                  className="input-field"
                  placeholder="e.g. 150 (Benchmark: 100)"
                  value={masterCityForm.cost_index}
                  onChange={(e) => setMasterCityForm({ ...masterCityForm, cost_index: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Description (optional)</label>
                <textarea
                  className="input-field"
                  rows="2"
                  placeholder="Brief description of the destination..."
                  value={masterCityForm.description}
                  onChange={(e) => setMasterCityForm({ ...masterCityForm, description: e.target.value })}
                ></textarea>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowCityModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={savingCity}>
                  {savingCity ? 'Saving...' : '💾 Save to Master Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: ADD ACTIVITY TO CITY MASTER CATALOG */}
      {/* ======================================================== */}
      {showActivityModal && selectedStop && (
        <div className="modal-backdrop animate-fade-in" onClick={() => setShowActivityModal(false)}>
          <div className="modal-content glass-panel animate-scale-up" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-icon">✨</span>
              <h3>Add Activity to {selectedStop.city_name} Master</h3>
            </div>
            <p className="modal-subtitle">
              Saves a new activity into the Master Catalog for {selectedStop.city_name}. Once saved, it can be scheduled for any stop in this city.
            </p>

            <form onSubmit={handleSaveMasterActivity} className="trip-form">
              <div className="form-group">
                <label>Activity Name *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Lake Boat Cruise / Food Tasting Tour"
                  value={masterActivityForm.name}
                  onChange={(e) => setMasterActivityForm({ ...masterActivityForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group w-50">
                  <label>Category</label>
                  <select
                    className="input-field"
                    value={masterActivityForm.activity_type}
                    onChange={(e) => setMasterActivityForm({ ...masterActivityForm, activity_type: e.target.value })}
                  >
                    {ACTIVITY_TYPES.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group w-50">
                  <label>Estimated Cost ₹</label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="e.g. 1500"
                    value={masterActivityForm.estimated_cost}
                    onChange={(e) => setMasterActivityForm({ ...masterActivityForm, estimated_cost: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Duration (minutes)</label>
                <input
                  type="number"
                  className="input-field"
                  placeholder="60"
                  value={masterActivityForm.duration_minutes}
                  onChange={(e) => setMasterActivityForm({ ...masterActivityForm, duration_minutes: e.target.value })}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowActivityModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={savingActivity}>
                  {savingActivity ? 'Saving...' : '💾 Save to Master Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ItineraryBuilder;
