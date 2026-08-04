import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import { ShieldAlert, RefreshCw } from 'lucide-react';

// Layout
import DashboardLayout from './layouts/DashboardLayout';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Fleet from './pages/Fleet';
import Drivers from './pages/Drivers';
import Trips from './pages/Trips';
import Maintenance from './pages/Maintenance';
import Expenses from './pages/Expenses';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';

// Redux bindings
import { loginSuccess, logout } from './redux/slices/authSlice';
import api from './services/api';

// 1. Session Guard (Redirect if not logged in)
const AuthGuard = ({ children }) => {
  const { isAuthenticated } = useSelector((state) => state.auth);
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// 2. Role Guard (Redirect/Block if user role is not authorized)
const RoleGuard = ({ children, allowedRoles }) => {
  const { user } = useSelector((state) => state.auth);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-8 text-center bg-white dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="p-4 bg-rose-500/10 text-rose-500 rounded-full mb-4">
          <ShieldAlert size={48} />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white font-outfit">Access Denied</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-md">
          Your active profile role (<strong>{user.role}</strong>) does not possess permission rights to access this dashboard module.
        </p>
        <Navigate to="/" replace={false} state={{ denied: true }} />
      </div>
    );
  }

  return children;
};

function App() {
  const dispatch = useDispatch();
  const [initializing, setInitializing] = useState(true);

  // Hydrate session on app boot
  useEffect(() => {
    const checkSession = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setInitializing(false);
        return;
      }
      try {
        const res = await api.get('/auth/me');
        if (res.data.success) {
          dispatch(loginSuccess({ token, user: res.data.user }));
        } else {
          dispatch(logout());
        }
      } catch (err) {
        console.error('Session restoration failed:', err);
        dispatch(logout());
      } finally {
        setInitializing(false);
      }
    };

    checkSession();
  }, [dispatch]);

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="flex flex-col items-center space-y-4">
          <RefreshCw className="animate-spin text-brand-500" size={36} />
          <p className="font-outfit text-sm text-slate-400 font-semibold tracking-wide">Syncing Security Credentials...</p>
        </div>
      </div>
    );
  }

  // Define authorization groups
  const allRoles = ['Fleet Manager', 'Dispatcher', 'Safety Officer', 'Financial Analyst'];
  const managerOnly = ['Fleet Manager'];
  const managerOrSafety = ['Fleet Manager', 'Safety Officer'];
  const managerOrDispatcher = ['Fleet Manager', 'Dispatcher'];
  const managerOrFinance = ['Fleet Manager', 'Financial Analyst'];

  return (
    <Router>
      <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
      <Routes>
        <Route path="/login" element={<Login />} />
        
        {/* Protected Dashboard Views */}
        <Route path="/" element={<AuthGuard><DashboardLayout /></AuthGuard>}>
          <Route index element={<Dashboard />} />
          
          <Route path="fleet" element={
            <RoleGuard allowedRoles={allRoles}><Fleet /></RoleGuard>
          } />
          
          <Route path="drivers" element={
            <RoleGuard allowedRoles={allRoles}><Drivers /></RoleGuard>
          } />
          
          <Route path="trips" element={
            <RoleGuard allowedRoles={allRoles}><Trips /></RoleGuard>
          } />
          
          <Route path="maintenance" element={
            <RoleGuard allowedRoles={allRoles}><Maintenance /></RoleGuard>
          } />
          
          <Route path="expenses" element={
            <RoleGuard allowedRoles={allRoles}><Expenses /></RoleGuard>
          } />
          
          <Route path="analytics" element={
            <RoleGuard allowedRoles={allRoles}><Analytics /></RoleGuard>
          } />
          
          <Route path="settings" element={
            <RoleGuard allowedRoles={allRoles}><Settings /></RoleGuard>
          } />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
