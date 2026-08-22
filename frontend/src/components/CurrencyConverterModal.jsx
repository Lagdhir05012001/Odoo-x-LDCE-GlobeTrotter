import React, { useState } from 'react';
import { useCurrency } from '../context/CurrencyContext';
import { ArrowRightLeft, DollarSign, Globe, Check, X, Sparkles } from 'lucide-react';

export default function CurrencyConverterModal({ isOpen, onClose }) {
  const { currency, setCurrency, currencies, convertBetween } = useCurrency();
  const [fromCurr, setFromCurr] = useState(currency || 'USD');
  const [toCurr, setToCurr] = useState('INR');
  const [amount, setAmount] = useState('100');

  if (!isOpen) return null;

  const numericAmount = parseFloat(amount) || 0;
  const convertedResult = convertBetween(numericAmount, fromCurr, toCurr);
  
  const fromInfo = currencies[fromCurr] || currencies.USD;
  const toInfo = currencies[toCurr] || currencies.INR;

  const handleSwap = () => {
    const temp = fromCurr;
    setFromCurr(toCurr);
    setToCurr(temp);
  };

  const handleApplyAsDefault = (selected) => {
    setCurrency(selected);
  };

  return (
    <div className="modal-backdrop animate-fade-in" onClick={onClose}>
      <div 
        className="glass-panel modal-container animate-scale-up" 
        style={{ maxWidth: '560px', width: '90%', padding: '2rem', position: 'relative' }} 
        onClick={e => e.stopPropagation()}
      >
        <button 
          onClick={onClose} 
          className="modal-close-btn"
          style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'rgba(255,255,255,0.06)', border: 'none', color: 'var(--text-secondary)', padding: '0.4rem', borderRadius: '50%', cursor: 'pointer' }}
        >
          <X size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
          <div style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.2) 0%, rgba(6,182,212,0.2) 100%)', padding: '0.75rem', borderRadius: '12px', color: 'var(--accent-secondary)' }}>
            <Globe size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-display)', margin: 0 }}>
              Live Multi-Country FX Converter
            </h2>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Real-time travel budget exchange calculator
            </p>
          </div>
        </div>

        {/* Converter Card */}
        <div style={{ background: 'rgba(10, 15, 29, 0.65)', border: '1px solid var(--border-glass)', borderRadius: '16px', padding: '1.25rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: '0.75rem' }}>
            {/* From Input */}
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>FROM</label>
              <select 
                value={fromCurr} 
                onChange={e => setFromCurr(e.target.value)}
                className="form-input"
                style={{ width: '100%', padding: '0.5rem', marginBottom: '0.5rem', fontWeight: 600 }}
              >
                {Object.values(currencies).map(c => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.code} ({c.symbol})
                  </option>
                ))}
              </select>
              <input 
                type="number" 
                min="0"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="form-input"
                style={{ width: '100%', fontSize: '1.1rem', fontWeight: 700, padding: '0.6rem' }}
                placeholder="Amount"
              />
            </div>

            {/* Swap Button */}
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '1.2rem' }}>
              <button 
                onClick={handleSwap}
                className="btn btn-secondary"
                style={{ padding: '0.6rem', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title="Swap Currencies"
              >
                <ArrowRightLeft size={18} />
              </button>
            </div>

            {/* To Output */}
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>TO</label>
              <select 
                value={toCurr} 
                onChange={e => setToCurr(e.target.value)}
                className="form-input"
                style={{ width: '100%', padding: '0.5rem', marginBottom: '0.5rem', fontWeight: 600 }}
              >
                {Object.values(currencies).map(c => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.code} ({c.symbol})
                  </option>
                ))}
              </select>
              <div 
                className="form-input"
                style={{ 
                  width: '100%', 
                  fontSize: '1.1rem', 
                  fontWeight: 700, 
                  padding: '0.6rem', 
                  background: 'rgba(255,255,255,0.03)',
                  display: 'flex',
                  alignItems: 'center',
                  color: 'var(--accent-success)',
                  overflow: 'hidden'
                }}
              >
                {toInfo.symbol} {new Intl.NumberFormat(toInfo.locale, { maximumFractionDigits: 2 }).format(convertedResult)}
              </div>
            </div>
          </div>

          {/* Rate ticker */}
          <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <span>1 {fromInfo.code} = {(toInfo.rate / fromInfo.rate).toFixed(4)} {toInfo.code}</span>
            <button 
              onClick={() => handleApplyAsDefault(toCurr)}
              className="btn btn-sm"
              style={{ background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', border: '1px solid rgba(99,102,241,0.3)', padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
            >
              Set {toInfo.code} as App Currency
            </button>
          </div>
        </div>

        {/* Quick Rate Matrix */}
        <h4 style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.75rem' }}>
          Major Global Currencies (Base 100 USD)
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '0.5rem', maxHeight: '180px', overflowY: 'auto' }}>
          {Object.values(currencies).map(c => {
            const isCurrent = currency === c.code;
            const converted100 = (100 * c.rate).toLocaleString(c.locale, { maximumFractionDigits: 1 });
            return (
              <div 
                key={c.code}
                onClick={() => setCurrency(c.code)}
                className={`currency-pill ${isCurrent ? 'active' : ''}`}
                style={{
                  padding: '0.6rem 0.5rem',
                  borderRadius: '10px',
                  background: isCurrent ? 'linear-gradient(135deg, rgba(99,102,241,0.25) 0%, rgba(6,182,212,0.2) 100%)' : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${isCurrent ? 'var(--accent-primary)' : 'rgba(255,255,255,0.06)'}`,
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{ fontSize: '1.2rem', marginBottom: '0.1rem' }}>{c.flag}</div>
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{c.code}</div>
                <div style={{ fontSize: '0.75rem', color: isCurrent ? 'var(--accent-secondary)' : 'var(--text-muted)' }}>
                  {c.symbol}{converted100}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button onClick={onClose} className="btn btn-primary" style={{ width: '100%' }}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
