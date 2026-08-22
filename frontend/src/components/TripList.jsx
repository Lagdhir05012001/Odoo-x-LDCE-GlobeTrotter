import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Share2, Trash2, Edit3, Plus, Copy, Check, ExternalLink } from 'lucide-react';

export default function TripList({ token, setView, setSelectedTripId, openCreateTripModal, refreshTrigger, setRefreshTrigger }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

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

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this trip? All stops and activities will be lost.')) return;

    try {
      const res = await fetch(`http://localhost:5000/api/trips/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setRefreshTrigger(prev => prev + 1);
      } else {
        alert('Failed to delete trip');
      }
    } catch (err) {
      console.error('Error deleting trip:', err);
    }
  };

  const handleShare = (shareId, e) => {
    e.stopPropagation();
    const url = `${window.location.origin}/share/${shareId}`;
    setShareUrl(url);
    setShowShareModal(true);
    setCopied(false);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800 }}>My Trips</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage your personal itineraries and travel budgets</p>
        </div>
        <button onClick={() => openCreateTripModal()} className="btn btn-primary">
          <Plus style={{ width: '18px', height: '18px' }} /> Plan New Trip
        </button>
      </div>

      {trips.length === 0 ? (
        <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', marginTop: '2rem' }}>
          <Calendar style={{ width: '48px', height: '48px', color: 'var(--text-muted)', margin: '0 auto 1.5rem' }} />
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '0.5rem' }}>No trips found</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 1.5rem', fontSize: '0.95rem' }}>
            It looks like you haven't started planning any trips yet. Create a new trip to start building your itinerary.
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
                style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
                onClick={() => {
                  setSelectedTripId(trip.id);
                  setView('builder');
                }}
              >
                <div style={{ height: '160px', position: 'relative' }}>
                  <img 
                    src={trip.cover_image} 
                    alt={trip.name} 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                    <button 
                      onClick={(e) => handleShare(trip.share_id, e)}
                      className="btn btn-secondary btn-icon" 
                      style={{ background: 'rgba(10, 15, 29, 0.7)', backdropFilter: 'blur(4px)', border: 'none', color: 'white' }}
                      title="Share trip"
                    >
                      <Share2 style={{ width: '16px', height: '16px' }} />
                    </button>
                    <button 
                      onClick={(e) => handleDelete(trip.id, e)}
                      className="btn btn-danger btn-icon" 
                      style={{ border: 'none' }}
                      title="Delete trip"
                    >
                      <Trash2 style={{ width: '16px', height: '16px' }} />
                    </button>
                  </div>
                  <div style={{ position: 'absolute', bottom: '0.75rem', left: '0.75rem' }}>
                    <span className="badge badge-primary">
                      <MapPin style={{ width: '12px', height: '12px', marginRight: '2px' }} />
                      {trip.stops_count} {trip.stops_count === 1 ? 'Stop' : 'Stops'}
                    </span>
                  </div>
                </div>

                <div style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {trip.name}
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.75rem' }}>
                      <Calendar style={{ width: '14px', height: '14px' }} />
                      {trip.start_date} to {trip.end_date}
                    </p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.4', marginBottom: '1.25rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', height: '2.8em' }}>
                      {trip.description || 'No description provided.'}
                    </p>
                  </div>

                  {/* Budget bar */}
                  <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.4rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Budget Used</span>
                      <span style={{ fontWeight: 'bold', color: isOver ? 'var(--accent-danger)' : 'var(--text-primary)' }}>
                        ${spent} / ${budget} ({percent}%)
                      </span>
                    </div>
                    <div style={{ height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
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

      {/* Share Link Modal */}
      {showShareModal && (
        <div className="modal-overlay" onClick={() => setShowShareModal(false)}>
          <div className="modal-content glass-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>Share Trip</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
              Anyone with this link can view a read-only interactive copy of your trip, including the timeline, activities, and budget graphs.
            </p>
            
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <input 
                type="text" 
                value={shareUrl} 
                readOnly 
                className="form-input" 
                style={{ flex: 1, textOverflow: 'ellipsis' }}
                onClick={(e) => e.target.select()}
              />
              <button onClick={handleCopyLink} className="btn btn-primary" style={{ minWidth: '110px' }}>
                {copied ? (
                  <>
                    <Check style={{ width: '16px', height: '16px' }} /> Copied
                  </>
                ) : (
                  <>
                    <Copy style={{ width: '16px', height: '16px' }} /> Copy Link
                  </>
                )}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
              <a href={shareUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" style={{ textDecoration: 'none' }}>
                <ExternalLink style={{ width: '16px', height: '16px' }} /> Open Link
              </a>
              <button onClick={() => setShowShareModal(false)} className="btn btn-secondary">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
