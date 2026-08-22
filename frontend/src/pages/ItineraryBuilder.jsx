import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import './ItineraryBuilder.css';
import { getMediaUrl } from '../utils/media';

const API = `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api`;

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
  const [activityTypeFilter, setActivityTypeFilter] = useState('');
  const [activityCostFilter, setActivityCostFilter] = useState('');
  const [activityDurationFilter, setActivityDurationFilter] = useState('');
  const [activitySearch, setActivitySearch] = useState('');
  const [expandedActivityId, setExpandedActivityId] = useState(null);
  const [stopActivities, setStopActivities] = useState({});
  const [viewMode, setViewMode] = useState('list');
  const [citySearch, setCitySearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('');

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
  const [draggedActivity, setDraggedActivity] = useState(null);
  const [expandedDays, setExpandedDays] = useState(new Set());
  const [draggedCalendarActivity, setDraggedCalendarActivity] = useState(null);
  const [editingActivity, setEditingActivity] = useState(null);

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
      setStopActivities((previous) => ({ ...previous, [stop.id]: res.data }));
      return res.data;
    } catch {
      setActivities([]);
      setStopActivities((previous) => ({ ...previous, [stop.id]: [] }));
      return [];
    }
  };

  const fetchAllStopActivities = async (stops) => {
    const results = await Promise.all((stops || []).map(async (stop) => {
      try {
        const res = await axios.get(`${API}/trips/${id}/stops/${stop.id}/activities`, authHeader);
        return [stop.id, res.data];
      } catch {
        return [stop.id, []];
      }
    }));
    setStopActivities(Object.fromEntries(results));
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
        const loadedTrip = await fetchTrip();
        await fetchAllStopActivities(loadedTrip.stops);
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

  const countries = [...new Set(cities.map((city) => city.country).filter(Boolean))].sort();
  const filteredCities = cities.filter((city) => {
    const matchesSearch = `${city.name} ${city.country}`.toLowerCase().includes(citySearch.toLowerCase());
    return matchesSearch && (!countryFilter || city.country === countryFilter);
  });
  const filteredActivities = availableActivities.filter((activity) => (
    `${activity.name} ${activity.description || ''}`.toLowerCase().includes(activitySearch.toLowerCase()) &&
    (!activityTypeFilter || activity.activity_type === activityTypeFilter) &&
    (!activityCostFilter || Number(activity.estimated_cost || 0) <= Number(activityCostFilter)) &&
    (!activityDurationFilter || Number(activity.duration_minutes || 0) <= Number(activityDurationFilter))
  ));
  const activityTypes = [...new Set(availableActivities.map((activity) => activity.activity_type).filter(Boolean))].sort();

  // ==========================================
  // 2. TRIP STOP SCHEDULING (From Master Cities)
  // ==========================================
  const handleAddStop = async (e) => {
    e.preventDefault();
    if (!newStop.city_id) {
      showToast('Please select a city from the master list.', 'warning');
      return;
    }

    if (!newStop.arrival_date || !newStop.departure_date) {
      showToast('Please select arrival and departure dates.', 'warning');
      return;
    }
    if (new Date(newStop.departure_date) < new Date(newStop.arrival_date)) {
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

  const handleQuickAddCity = async (city) => {
    if (newStop.arrival_date && newStop.departure_date && new Date(newStop.departure_date) < new Date(newStop.arrival_date)) {
      showToast('Departure date cannot be earlier than arrival date.', 'warning');
      return;
    }
    setAddingStop(true);
    try {
      await axios.post(`${API}/trips/${id}/stops`, {
        city_id: city.id,
        arrival_date: newStop.arrival_date || null,
        departure_date: newStop.departure_date || null,
        stop_order: (trip.stops?.length || 0) + 1
      }, authHeader);
      const updated = await fetchTrip();
      setNewStop({ city_id: '', arrival_date: '', departure_date: '' });
      setCitySearch('');
      setSelectedStop(updated.stops[updated.stops.length - 1]);
      showToast(`${city.name} added to your trip.`, 'success');
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to add city to trip.', 'error');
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

  const handleMoveStop = async (stopIndex, direction, e) => {
    e.stopPropagation();
    const stops = trip.stops || [];
    const targetIndex = stopIndex + direction;
    if (targetIndex < 0 || targetIndex >= stops.length) return;

    const currentStop = stops[stopIndex];
    const targetStop = stops[targetIndex];
    try {
      await Promise.all([
        axios.put(`${API}/trips/${id}/stops/${currentStop.id}`, {
          arrival_date: currentStop.arrival_date || null,
          departure_date: currentStop.departure_date || null,
          stop_order: targetIndex + 1
        }, authHeader),
        axios.put(`${API}/trips/${id}/stops/${targetStop.id}`, {
          arrival_date: targetStop.arrival_date || null,
          departure_date: targetStop.departure_date || null,
          stop_order: stopIndex + 1
        }, authHeader)
      ]);
      await fetchTrip();
      showToast('Destination order updated.', 'success');
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to reorder destinations.', 'error');
    }
  };

  const sharePublicItinerary = async () => {
    const url = `${window.location.origin}/shared/${id}`;
    await navigator.clipboard.writeText(url);
    showToast('Public itinerary link copied.', 'success');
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

  const handleDropActivity = async (targetIndex) => {
    if (draggedActivity === null || draggedActivity === targetIndex) return;
    const reordered = [...activities];
    const [moved] = reordered.splice(draggedActivity, 1);
    reordered.splice(targetIndex, 0, moved);
    setActivities(reordered);
    setDraggedActivity(null);
    try {
      await Promise.all(reordered.map((activity, index) => axios.put(`${API}/trips/${id}/stops/${selectedStop.id}/activities/${activity.id}`, { activity_order: index }, authHeader)));
      setStopActivities((previous) => ({ ...previous, [selectedStop.id]: reordered }));
    } catch { showToast('Could not save activity order.', 'error'); await fetchStopActivities(selectedStop); }
  };

  const toggleDay = (stopId) => setExpandedDays((previous) => {
    const next = new Set(previous);
    if (next.has(stopId)) next.delete(stopId); else next.add(stopId);
    return next;
  });

  const handleCalendarDrop = async (stop, targetIndex) => {
    const sourceIndex = draggedCalendarActivity?.stopId === stop.id ? draggedCalendarActivity.index : null;
    if (sourceIndex === null || sourceIndex === targetIndex) return;
    const reordered = [...(stopActivities[stop.id] || [])];
    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(targetIndex, 0, moved);
    setStopActivities((previous) => ({ ...previous, [stop.id]: reordered }));
    setDraggedCalendarActivity(null);
    try {
      await Promise.all(reordered.map((activity, index) => axios.put(`${API}/trips/${id}/stops/${stop.id}/activities/${activity.id}`, { activity_order: index }, authHeader)));
    } catch { showToast('Could not save activity order.', 'error'); await fetchStopActivities(stop); }
  };

  const saveActivityEdit = async (activity) => {
    try {
      await axios.put(`${API}/trips/${id}/stops/${editingActivity.stopId}/activities/${activity.id}`, { scheduled_time: editingActivity.scheduled_time, actual_cost: editingActivity.actual_cost }, authHeader);
      const updated = { ...activity, scheduled_time: editingActivity.scheduled_time, actual_cost: editingActivity.actual_cost };
      setStopActivities((previous) => ({ ...previous, [editingActivity.stopId]: (previous[editingActivity.stopId] || []).map((item) => item.id === activity.id ? updated : item) }));
      if (selectedStop?.id === editingActivity.stopId) setActivities((previous) => previous.map((item) => item.id === activity.id ? updated : item));
      setEditingActivity(null); showToast('Activity updated.', 'success');
    } catch { showToast('Could not update activity.', 'error'); }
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
          {trip.is_public && <button type="button" className="btn-pill-action" onClick={sharePublicItinerary}>Share Public Itinerary</button>}
        </header>

        {/* Builder Two-Column Grid */}
        <div className="builder-grid">
          {/* LEFT: Stops List & Add Stop Form */}
          <div className="left-panel">
            {/* Timeline Stops */}
            <div className="stops-list glass-panel">
              <div className="section-header-flex">
                <h2>🗺️ Itinerary <span className="stop-count">{trip.stops?.length || 0}</span></h2>
                <div className="view-toggle" aria-label="Itinerary view mode">
                  <button type="button" className={viewMode === 'list' ? 'active' : ''} onClick={() => setViewMode('list')}>List</button>
                  <button type="button" className={viewMode === 'calendar' ? 'active' : ''} onClick={() => setViewMode('calendar')}>Calendar</button>
                </div>
              </div>

              {(!trip.stops || trip.stops.length === 0) ? (
                <p className="empty-stops">No stops yet. Select a city from master data below to add your first destination!</p>
              ) : viewMode === 'calendar' ? (
                <div className="day-list" aria-label="Calendar itinerary">
                  {trip.stops.map((stop) => (
                    <article className="day-card" key={stop.id}>
                      <button type="button" className="day-card-heading" onClick={() => toggleDay(stop.id)} aria-expanded={expandedDays.has(stop.id)}><strong>{expandedDays.has(stop.id) ? '▾' : '▸'} {stop.arrival_date ? new Date(stop.arrival_date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : 'Date TBD'}{stop.departure_date && ` - ${new Date(stop.departure_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`}</strong><span>{stop.city_name}, {stop.country} · {(stopActivities[stop.id] || []).length} activities</span></button>
                      {expandedDays.has(stop.id) && ((stopActivities[stop.id] || []).length > 0 ? (stopActivities[stop.id] || []).map((activity, activityIndex) => (
                        <div className="calendar-activity" key={activity.id} draggable onDragStart={() => setDraggedCalendarActivity({ stopId: stop.id, index: activityIndex })} onDragOver={(event) => event.preventDefault()} onDrop={() => handleCalendarDrop(stop, activityIndex)}>
                          {editingActivity?.activityId === activity.id ? <><input type="datetime-local" value={editingActivity.scheduled_time || ''} onChange={(event) => setEditingActivity({ ...editingActivity, scheduled_time: event.target.value })} /><input type="number" min="0" value={editingActivity.actual_cost ?? ''} onChange={(event) => setEditingActivity({ ...editingActivity, actual_cost: event.target.value })} /><button type="button" onClick={() => saveActivityEdit(activity)}>Save</button></> : <><strong>{activity.name}</strong><span>{activity.scheduled_time ? new Date(activity.scheduled_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Flexible time'}</span>{activity.actual_cost != null && <b>₹{activity.actual_cost}</b>}<button type="button" className="quick-edit" onClick={() => setEditingActivity({ activityId: activity.id, stopId: stop.id, scheduled_time: activity.scheduled_time || '', actual_cost: activity.actual_cost ?? '' })}>Edit</button></>}
                        </div>
                      )) : <p className="empty-day">No activities planned yet.</p>)}
                    </article>
                  ))}
                </div>
              ) : (
                <ul className="timeline">
                  {trip.stops.map((stop, stopIndex) => (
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
                          <div className="stop-order-actions">
                            <button type="button" onClick={(e) => handleMoveStop(stopIndex, -1, e)} disabled={stopIndex === 0} title="Move destination up">↑</button>
                            <button type="button" onClick={(e) => handleMoveStop(stopIndex, 1, e)} disabled={stopIndex === trip.stops.length - 1} title="Move destination down">↓</button>
                          </div>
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
                <div className="form-group city-search-group">
                  <label htmlFor="city-search">Search cities</label>
                  <input id="city-search" className="input-field" placeholder={loadingCities ? 'Loading cities...' : 'Search by city or country'} value={citySearch} onChange={(e) => setCitySearch(e.target.value)} disabled={loadingCities} />
                  <select className="input-field country-filter" value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)}>
                    <option value="">All countries</option>
                    {countries.map((country) => <option key={country} value={country}>{country}</option>)}
                  </select>
                  <div className="city-search-results">
                    {filteredCities.map((city) => <div className={`city-result ${String(newStop.city_id) === String(city.id) ? 'selected' : ''}`} key={city.id}>
                      <div><strong>{city.name}</strong><span>{city.country} · Cost index {city.cost_index ?? 'N/A'} · Popularity {city.popularity ?? 'N/A'}</span></div>
                      <button type="button" className="btn-pill-action" onClick={() => handleQuickAddCity(city)} disabled={addingStop}>{addingStop ? 'Adding...' : 'Add to Trip'}</button>
                    </div>)}
                    {!loadingCities && filteredCities.length === 0 && <p className="empty-stops">No cities match your search.</p>}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group w-50">
                    <label>Arrival Date</label>
                    <input
                      type="date"
                      className="input-field"
                      value={newStop.arrival_date}
                      min={trip.start_date?.slice(0, 10)}
                      max={trip.end_date?.slice(0, 10)}
                      onChange={(e) => setNewStop({ ...newStop, arrival_date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group w-50">
                    <label>Departure Date</label>
                    <input
                      type="date"
                      className="input-field"
                      value={newStop.departure_date}
                      min={newStop.arrival_date || trip.start_date?.slice(0, 10)}
                      max={trip.end_date?.slice(0, 10)}
                      onChange={(e) => setNewStop({ ...newStop, departure_date: e.target.value })}
                      required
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
                    {activities.map((act, activityIndex) => (
                      <li key={act.id} className="activity-item" draggable onDragStart={() => setDraggedActivity(activityIndex)} onDragOver={(e) => e.preventDefault()} onDrop={() => handleDropActivity(activityIndex)}>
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
                      <div className="activity-filters">
                        <input className="input-field activity-search" type="search" placeholder="Search activities" value={activitySearch} onChange={(e) => setActivitySearch(e.target.value)} />
                        <select className="input-field" value={activityTypeFilter} onChange={(e) => setActivityTypeFilter(e.target.value)}>
                          <option value="">All interests</option>{activityTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                        </select>
                        <input className="input-field" type="number" min="0" placeholder="Max cost ₹" value={activityCostFilter} onChange={(e) => setActivityCostFilter(e.target.value)} />
                        <input className="input-field" type="number" min="0" placeholder="Max minutes" value={activityDurationFilter} onChange={(e) => setActivityDurationFilter(e.target.value)} />
                      </div>
                      <div className="activity-catalog">
                        {filteredActivities.map((activity) => <article className={`activity-catalog-card ${String(newActivity.activity_id) === String(activity.id) ? 'selected' : ''}`} key={activity.id}>
                          {activity.image_url && <img src={getMediaUrl(activity.image_url)} alt="" />}
                          <div className="activity-catalog-info"><strong>{activity.name}</strong><span>{activity.activity_type || 'Experience'} · ₹{activity.estimated_cost || 0} · {activity.duration_minutes || 0} min</span>{expandedActivityId === activity.id && activity.description && <p className="activity-details">{activity.description}</p>}</div>
                          {activity.description && <button type="button" className="quick-view" onClick={() => setExpandedActivityId(expandedActivityId === activity.id ? null : activity.id)}>{expandedActivityId === activity.id ? 'Hide' : 'View'}</button>}
                          <button type="button" className="btn-pill-action" onClick={() => setNewActivity({ ...newActivity, activity_id: activity.id })}>{String(newActivity.activity_id) === String(activity.id) ? 'Selected' : 'Add'}</button>
                        </article>)}
                        {filteredActivities.length === 0 && <p className="empty-stops">No activities match these filters.</p>}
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
