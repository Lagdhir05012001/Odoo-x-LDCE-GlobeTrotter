import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import './PublicItinerary.css';
import { getMediaUrl } from '../utils/media';

const API = `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api`;

const PublicItinerary = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}/trips/public/${id}`).then((response) => setTrip(response.data)).catch(() => showToast('This itinerary is unavailable.', 'error')).finally(() => setLoading(false));
  }, [id, showToast]);

  const shareTrip = async () => {
    const url = window.location.href;
    if (navigator.share) await navigator.share({ title: trip.name, url });
    else { await navigator.clipboard.writeText(url); showToast('Public link copied.', 'success'); }
  };

  const publicUrl = window.location.href;

  const copyTrip = async () => {
    const token = localStorage.getItem('token');
    if (!token) { navigate('/'); return; }
    try {
      const response = await axios.post(`${API}/trips/${id}/copy`, {}, { headers: { Authorization: `Bearer ${token}` } });
      showToast('Trip copied to your plans.', 'success');
      navigate(`/trip/${response.data.id}`);
    } catch { showToast('Unable to copy this itinerary.', 'error'); }
  };

  if (loading) return <div className="public-loading">Loading itinerary...</div>;
  if (!trip) return <div className="public-loading">This itinerary is not available.</div>;

  return <main className="public-itinerary">
    <header className="public-hero">
      <div><span className="public-kicker">Shared itinerary</span><h1>{trip.name}</h1><p>{new Date(trip.start_date).toLocaleDateString()} → {new Date(trip.end_date).toLocaleDateString()}</p>{trip.description && <span>{trip.description}</span>}</div>
      {trip.cover_photo && <img src={getMediaUrl(trip.cover_photo)} alt="" />}
    </header>
    <div className="public-actions"><button className="btn-primary" onClick={copyTrip}>Copy Trip</button><button className="btn-secondary" onClick={shareTrip}>Share</button><a className="social-link" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(publicUrl)}`} target="_blank" rel="noreferrer">Facebook</a><a className="social-link" href={`https://wa.me/?text=${encodeURIComponent(`${trip.name} ${publicUrl}`)}`} target="_blank" rel="noreferrer">WhatsApp</a></div>
    <section className="public-days">{trip.stops.map((stop) => <article className="public-day" key={stop.id}><header><strong>{stop.arrival_date ? new Date(stop.arrival_date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }) : 'Date TBD'}</strong><h2>{stop.city_name}, {stop.country}</h2></header>{stop.activities?.length ? stop.activities.map((activity) => <div className="public-activity" key={activity.id}><div><strong>{activity.name}</strong>{activity.description && <p>{activity.description}</p>}</div><span>{activity.scheduled_time ? new Date(activity.scheduled_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Flexible'}{activity.actual_cost != null ? ` · ₹${activity.actual_cost}` : ''}</span></div>) : <p className="public-empty">No activities planned.</p>}</article>)}</section>
  </main>;
};

export default PublicItinerary;
