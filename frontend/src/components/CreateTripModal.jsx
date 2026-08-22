import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import './CreateTripModal.css';

const API = 'http://localhost:5000/api';

const CreateTripModal = ({ onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    is_public: false
  });
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleInputChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    if (new Date(formData.end_date) < new Date(formData.start_date)) {
      showToast('End date cannot be earlier than start date.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const res = await axios.post(`${API}/trips`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast('Trip created successfully!', 'success');
      onClose();
      navigate(`/trip/${res.data.id}`);
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.message || 'Failed to create trip.';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay animate-fade-in" onClick={onClose}>
      <div className="modal-content glass-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Plan a New Journey</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        
        <form onSubmit={handleSubmit} className="trip-form">
          <div className="form-group">
            <label>Trip Name</label>
            <input
              type="text"
              name="name"
              className="input-field"
              placeholder="E.g. Summer in Europe"
              value={formData.name}
              onChange={handleInputChange}
              required
            />
          </div>
          
          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              className="input-field"
              placeholder="What is this trip about?"
              value={formData.description}
              onChange={handleInputChange}
              rows="2"
            ></textarea>
          </div>
          
          <div className="form-row">
            <div className="form-group w-50">
              <label>Start Date</label>
              <input
                type="date"
                name="start_date"
                className="input-field"
                value={formData.start_date}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-group w-50">
              <label>End Date</label>
              <input
                type="date"
                name="end_date"
                className="input-field"
                value={formData.end_date}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>

          <div className="form-group checkbox-group">
            <input
              type="checkbox"
              name="is_public"
              id="is_public_modal"
              checked={formData.is_public}
              onChange={handleInputChange}
            />
            <label htmlFor="is_public_modal">Make this trip public</label>
          </div>
          
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Start Planning'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTripModal;
