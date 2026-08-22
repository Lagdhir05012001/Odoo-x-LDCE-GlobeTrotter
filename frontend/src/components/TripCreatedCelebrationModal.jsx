import React, { useEffect, useRef } from 'react';
import { Sparkles, Calendar, Wallet, CheckCircle, Mail, MapPin, ArrowRight, X } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';

export default function TripCreatedCelebrationModal({ isOpen, tripData, onClose, onGoToBuilder }) {
  const canvasRef = useRef(null);
  const { formatCurrency } = useCurrency();

  useEffect(() => {
    if (!isOpen) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // Confetti particles
    const confettiCount = 120;
    const colors = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#facc15', '#a855f7'];
    
    const particles = Array.from({ length: confettiCount }, () => ({
      x: window.innerWidth / 2 + (Math.random() - 0.5) * 200,
      y: window.innerHeight / 2 - 100,
      radius: Math.random() * 6 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      speedX: (Math.random() - 0.5) * 16,
      speedY: -(Math.random() * 12 + 6),
      gravity: 0.28,
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 12,
      opacity: 1,
      shape: Math.random() > 0.5 ? 'rect' : 'circle'
    }));

    let startTime = Date.now();

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const elapsed = Date.now() - startTime;

      particles.forEach(p => {
        p.speedY += p.gravity;
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;
        if (elapsed > 2000) {
          p.opacity = Math.max(0, p.opacity - 0.015);
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;

        if (p.shape === 'rect') {
          ctx.fillRect(-p.radius, -p.radius / 2, p.radius * 2, p.radius);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.radius / 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      if (elapsed < 4000) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isOpen]);

  if (!isOpen || !tripData) return null;

  return (
    <div className="modal-overlay animate-fade-in" style={{ zIndex: 1000 }}>
      {/* Confetti Particle Canvas */}
      <canvas 
        ref={canvasRef} 
        style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1001 }} 
      />

      <div 
        className="modal-content glass-panel animate-scale-up" 
        style={{ 
          maxWidth: '520px', 
          width: '90%', 
          padding: '2rem', 
          textAlign: 'center', 
          position: 'relative', 
          zIndex: 1002,
          border: '2px solid var(--accent-primary)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.8), 0 0 40px rgba(99,102,241,0.4)'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Close Button */}
        <button 
          onClick={onClose}
          style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'rgba(255,255,255,0.06)', border: 'none', color: 'var(--text-secondary)', padding: '0.4rem', borderRadius: '50%', cursor: 'pointer' }}
        >
          <X size={18} />
        </button>

        {/* Celebration Icon */}
        <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', boxShadow: '0 0 30px rgba(16,185,129,0.5)', animation: 'pulseGlow 2s infinite' }}>
          <Sparkles size={36} color="#ffffff" />
        </div>

        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 800, margin: '0 0 0.5rem 0' }}>
          🎉 Trip Successfully Created!
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
          Your customized itinerary has been generated and initialized.
        </p>

        {/* Trip Overview Box */}
        <div style={{ background: 'rgba(10, 15, 29, 0.75)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '1.25rem', textAlign: 'left', marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0 0 0.75rem 0', color: 'var(--text-primary)' }}>
            🗺️ {tripData.name}
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.85rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>DATES</span>
              <span style={{ fontWeight: 600 }}>{tripData.start_date || 'No start'} to {tripData.end_date || 'No end'}</span>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>BUDGET LIMIT</span>
              <span style={{ fontWeight: 700, color: 'var(--accent-success)' }}>
                {formatCurrency(tripData.budget_limit || 1000)}
              </span>
            </div>
          </div>
        </div>

        {/* Real-Time Email Confirmation Banner */}
        <div style={{ background: 'rgba(99, 102, 241, 0.12)', border: '1px solid rgba(99, 102, 241, 0.3)', borderRadius: '10px', padding: '0.85rem 1rem', display: 'flex', alignItems: 'center', gap: '0.75rem', textAlign: 'left', marginBottom: '1.5rem' }}>
          <Mail size={20} color="var(--accent-secondary)" style={{ flexShrink: 0 }} />
          <div style={{ fontSize: '0.82rem' }}>
            <strong style={{ color: '#fff', display: 'block' }}>✉️ Confirmation Email Dispatched!</strong>
            <span style={{ color: 'var(--text-secondary)' }}>
              A trip itinerary summary has been sent to <strong>{tripData.recipientEmail || 'your registered email'}</strong>.
            </span>
          </div>
        </div>

        {/* Action Button */}
        <button 
          onClick={onGoToBuilder}
          className="btn btn-primary"
          style={{ width: '100%', padding: '0.85rem', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: 700 }}
        >
          <span>Add Destination Stops & Activities</span>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
