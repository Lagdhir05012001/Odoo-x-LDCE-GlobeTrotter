import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import './Login.css';

const Login = () => {
  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const isLogin = mode === 'login';
  const isForgotPassword = mode === 'forgot';

  const handleInputChange = (e) => {
    setFormError('');
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setFormError('');
    setFormData({ name: '', email: '', password: '' });
  };

  const validateForm = () => {
    if (!formData.email.trim()) return 'Please enter your email address.';
    if (!/^\S+@\S+\.\S+$/.test(formData.email)) return 'Please enter a valid email address.';
    if (!isForgotPassword && formData.password.length < 8) return 'Password must be at least 8 characters.';
    if (!isLogin && !isForgotPassword && formData.name.trim().length < 2) return 'Please enter your name.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setLoading(true);
    try {
      const endpoint = isForgotPassword
        ? '/api/auth/forgot-password'
        : isLogin ? '/api/auth/login' : '/api/auth/register';
      const payload = isForgotPassword
        ? { email: formData.email.trim() }
        : { ...formData, name: formData.name.trim(), email: formData.email.trim() };
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}${endpoint}`, payload);
      
      if (res.data.token) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        showToast(`Welcome back, ${res.data.user?.name || 'traveler'}!`, 'success');
        navigate(res.data.user?.role === 'admin' ? '/admin' : '/dashboard');
      } else if (!isLogin && res.status === 201) {
        switchMode('login');
        showToast('Registration successful! Please login with your credentials.', 'success');
      } else if (isForgotPassword) {
        showToast('If an account exists for that email, reset instructions will be sent.', 'success');
        switchMode('login');
      }
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.message || 'Authentication failed. Please check your credentials.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="auth-container animate-fade-in">
      <div className="auth-card glass-panel">
        <h1 className="text-gradient">GlobeTrotter</h1>
        <h2>{isForgotPassword ? 'Reset your password' : isLogin ? 'Welcome Back' : 'Start Your Journey'}</h2>
        <p className="subtitle">
          {isForgotPassword ? 'Enter your email and we will send reset instructions' : isLogin ? 'Login to continue planning' : 'Create an account to build itineraries'}
        </p>
        
        <form onSubmit={handleSubmit} className="auth-form">
          {!isLogin && !isForgotPassword && (
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                name="name"
                className="input-field"
                placeholder="John Doe"
                value={formData.name}
                onChange={handleInputChange}
                required={!isLogin}
              />
            </div>
          )}
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              className="input-field"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleInputChange}
              autoComplete="email"
              required
            />
          </div>
          {!isForgotPassword && <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              className="input-field"
              placeholder="At least 8 characters"
              value={formData.password}
              onChange={handleInputChange}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              minLength="8"
              required
            />
          </div>}

          {formError && <p className="form-error" role="alert">{formError}</p>}
          
          <button type="submit" className="btn-primary w-100" disabled={loading}>
            {loading ? 'Please wait...' : isForgotPassword ? 'Send reset link' : isLogin ? 'Login' : 'Sign Up'}
          </button>
        </form>
        
        {isLogin && (
          <button type="button" className="forgot-btn" onClick={() => switchMode('forgot')}>Forgot Password?</button>
        )}
        {!isForgotPassword && <div className="auth-toggle">
          <span>{isLogin ? "Don't have an account?" : "Already have an account?"}</span>
          <button type="button" className="toggle-btn" onClick={() => switchMode(isLogin ? 'signup' : 'login')}>
            {isLogin ? 'Sign Up' : 'Login'}
          </button>
        </div>}
        {isForgotPassword && <button type="button" className="toggle-btn back-btn" onClick={() => switchMode('login')}>Back to login</button>}
      </div>
    </div>
  );
};

export default Login;
