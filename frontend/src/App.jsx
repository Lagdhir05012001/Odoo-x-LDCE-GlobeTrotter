import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ItineraryBuilder from './pages/ItineraryBuilder';
import BudgetView from './pages/BudgetView';
import SidebarLayout from './components/SidebarLayout';
import PublicItinerary from './pages/PublicItinerary';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import { ToastProvider } from './context/ToastContext';
import './App.css';

function App() {
  return (
    <ToastProvider>
      <Router>
        <div className="app-container">
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/shared/:id" element={<PublicItinerary />} />
            
            {/* Authenticated routes with sidebar */}
            <Route element={<SidebarLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/trip/:id" element={<ItineraryBuilder />} />
              <Route path="/trip/:id/budget" element={<BudgetView />} />
            </Route>
          </Routes>
        </div>
      </Router>
    </ToastProvider>
  );
}

export default App;

