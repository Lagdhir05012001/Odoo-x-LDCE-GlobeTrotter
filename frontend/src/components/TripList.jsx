import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Share2, Trash2, Edit3, Plus, Copy, Check, ExternalLink, Sparkles, TrendingUp } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';

export default function TripList({ token, setView, setSelectedTripId, openCreateTripModal, refreshTrigger, setRefreshTrigger }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const { formatCurrency, activeCurrency } = useCurrency();
  const { addToast } = useToast();

  useEffect(() => {
    fetchTrips();
  }, [token, refreshTrigger]);

  const fetchTrips = () => {
    setLoading(true);
    fetch('http://localhost:5000/api/trips', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setTrips(data);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching trips:', err);
        setLoading(false);
      });
  };

  const handleDelete = async (id, tripName, e) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete "${tripName || 'this trip'}"? All stops and activities will be lost.`)) return;

    try {
      const res = await fetch(`http://localhost:5000/api/trips/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        addToast('Trip deleted successfully.', 'info');
        setRefreshTrigger(prev => prev + 1);
      } else {
        addToast('Failed to delete trip', 'error');
      }
    } catch (err) {
      console.error('Error deleting trip:', err);
    }
  };

  const handleShare = (shareId, e) => {
    e.stopPropagation();
    const url = `${window.location.origin}/?share=${shareId}`;
    setShareUrl(url);
    setShowShareModal(true);
    setCopied(false);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    addToast('Public trip link copied to clipboard! 📋', 'sparkle');
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-secondary)' }}>
        <p>Loading your journeys...</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 800 }}>My Saved Trips</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Manage your personal itineraries, stops, and budgets in <strong style={{ color: 'var(--text-primary)' }}>{activeCurrency.flag} {activeCurrency.code} ({activeCurrency.symbol})</strong>
          </p>
        </div>
        <button onClick={() => openCreateTripModal()} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={18} /> Plan New Trip
        </button>
      </div>

      {trips.length === 0 ? (
        <div className="glass-panel animate-scale-up" style={{ padding: '4rem 2rem', textAlign: 'center', marginTop: '2rem' }}>
          <Calendar style={{ width: '48px', height: '48px', color: 'var(--accent-secondary)', margin: '0 auto 1.5rem' }} />
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '0.5rem' }}>No journeys planned yet</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '440px', margin: '0 auto 1.5rem', fontSize: '0.95rem', lineHeight: '1.5' }}>
            Ready for your next adventure? Create your first custom itinerary to start organizing stops, day activities, and live multi-country budgets.
          </p>
          <button onClick={() => openCreateTripModal()} className="btn btn-primary">
            Plan a Trip Now
          </button>
        </div>
      ) : (
        <div className="grid-cols-responsive">
          {trips.map(trip => {
            const budget = trip.budget_limit || 1000;
            const spent = trip.current_expense || 0;
            const percent = Math.min(100, Math.round((spent / budget) * 100));
            const isOver = spent > budget;

            return (
              <div 
                key={trip.id} 
                className="glass-panel glass-panel-hoverable" 
                style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer', borderRadius: '16px' }}
                onClick={() => {
                  setSelectedTripId(trip.id);
                  setView('builder');
                }}
              >
                <div style={{ height: '170px', position: 'relative' }}>
                  <img 
                    src={trip.cover_image || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&auto=format&fit=crop&q=80'} 
                    alt={trip.name} 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                    <button 
                      onClick={(e) => handleShare(trip.share_id, e)}
                      className="btn btn-secondary btn-icon" 
                      style={{ background: 'rgba(10, 15, 29, 0.75)', backdropFilter: 'blur(6px)', border: 'none', color: 'white', padding: '0.45rem' }}
                      title="Share trip publicly"
                    >
                      <Share2 style={{ width: '16px', height: '16px' }} />
                    </button>
                    <button 
                      onClick={(e) => handleDelete(trip.id, trip.name, e)}
                      className="btn btn-danger btn-icon" 
                      style={{ border: 'none', padding: '0.45rem' }}
                      title="Delete trip"
                    >
                      <Trash2 style={{ width: '16px', height: '16px' }} />
                    </button>
                  </div>
                  <div style={{ position: 'absolute', bottom: '0.75rem', left: '0.75rem' }}>
                    <span className="badge badge-primary" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin style={{ width: '12px', height: '12px' }} />
                      {trip.stops_count} {trip.stops_count === 1 ? 'Stop' : 'Stops'}
                    </span>
                  </div>
                </div>

                <div style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.35rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {trip.name}
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.75rem' }}>
                      <Calendar style={{ width: '14px', height: '14px', color: 'var(--accent-secondary)' }} />
                      {trip.start_date || 'No start date'} to {trip.end_date || 'No end date'}
                    </p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: '1.4', marginBottom: '1.25rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', height: '2.8em' }}>
                      {trip.description || 'No description provided.'}
                    </p>
                  </div>

                  {/* Multi-Currency Budget Bar */}
                  <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.06)', paddingTop: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.4rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Budget Health ({activeCurrency.code})</span>
                      <span style={{ fontWeight: 'bold', color: isOver ? 'var(--accent-danger)' : 'var(--accent-success)' }}>
                        {formatCurrency(spent)} / {formatCurrency(budget)} ({percent}%)
                      </span>
                    </div>
                    <div style={{ height: '6px', background: 'rgba(255,255,255,0.06)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div 
                        style={{ 
                          height: '100%', 
                          width: `${percent}%`, 
                          background: isOver ? 'var(--danger-gradient)' : 'var(--accent-gradient)',
                          borderRadius: '3px',
                          transition: 'width 0.5s ease-out'
                        }} 
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className="modal-overlay animate-fade-in" onClick={() => setShowShareModal(false)}>
          <div className="modal-content glass-panel animate-scale-up" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Share2 size={20} color="var(--accent-secondary)" /> Share Itinerary Publicly
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Anyone with this link can view your itinerary, stops, activities, and copy it into their personal trips.
            </p>

            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <input 
                type="text" 
                readOnly 
                value={shareUrl} 
                className="form-input" 
                style={{ flex: 1, fontSize: '0.85rem' }} 
              />
              <button 
                onClick={handleCopyLink} 
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowShareModal(false)} className="btn btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
