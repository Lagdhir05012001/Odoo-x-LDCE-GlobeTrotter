import { useState } from 'react';
import { NavLink, useLocation, useNavigate, useParams, Outlet } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import './SidebarLayout.css';
import CreateTripModal from './CreateTripModal';

const SidebarLayout = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    showToast('Logged out successfully.', 'info');
    navigate('/');
  };

  // Check if we are inside a trip context
  const pathParts = location.pathname.split('/');
  const isTripRoute = pathParts[1] === 'trip' && pathParts.length >= 3;
  const tripId = isTripRoute ? pathParts[2] : null;

  return (
    <div className="layout-wrapper">
      <aside className="sidebar glass-panel">
        <div className="sidebar-header">
          <h2 className="text-gradient logo">GlobeTrotter</h2>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <h3 className="nav-section-title">Main Menu</h3>
            <NavLink
              to="/dashboard"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              <span className="nav-icon">🏠</span> Dashboard
            </NavLink>
            <button
              className="nav-link btn-link"
              onClick={() => setIsCreateModalOpen(true)}
            >
              <span className="nav-icon">✈️</span> Plan New Trip
            </button>
          </div>

          {isTripRoute && (
            <div className="nav-section animate-fade-in">
              <h3 className="nav-section-title">Active Trip</h3>
              <NavLink
                to={`/trip/${tripId}`}
                end
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                <span className="nav-icon">🗺️</span> Itinerary
              </NavLink>
              <NavLink
                to={`/trip/${tripId}/budget`}
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                <span className="nav-icon">💰</span> Budget
              </NavLink>
            </div>
          )}
        </nav>

        <div className="sidebar-footer">
          <button className="nav-link btn-link logout-btn" onClick={handleLogout}>
            <span className="nav-icon">🚪</span> Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>

      {isCreateModalOpen && (
        <CreateTripModal onClose={() => setIsCreateModalOpen(false)} />
      )}
    </div>
  );
};

export default SidebarLayout;
