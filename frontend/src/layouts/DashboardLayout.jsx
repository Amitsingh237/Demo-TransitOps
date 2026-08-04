import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, 
  Truck, 
  Users, 
  Compass, 
  Wrench, 
  Coins, 
  BarChart3, 
  Settings as SettingsIcon, 
  LogOut, 
  Bell, 
  Search, 
  Sun, 
  Moon, 
  Menu, 
  X, 
  ChevronDown, 
  AlertTriangle,
  CheckCircle,
  FileText,
  User
} from 'lucide-react';
import { logout, toggleTheme, setNotifications, markNotificationRead } from '../redux/slices/authSlice';
import api from '../services/api';
import toast from 'react-hot-toast';

const DashboardLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const { user, theme, notifications, unreadCount } = useSelector((state) => state.auth);
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  
  // Global Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  // Sync window resize for responsiveness
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize(); // trigger once on mount
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      if (res.data.success) {
        dispatch(setNotifications(res.data.notifications));
      }
    } catch (err) {
      console.error('Failed to load notifications', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll notifications every 20 seconds for simulated real-time refresh
    const interval = setInterval(fetchNotifications, 20000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      const res = await api.patch(`/notifications/${id}/read`);
      if (res.data.success) {
        dispatch(markNotificationRead(id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    toast.success('Logged out successfully');
    navigate('/login');
  };

  // Perform Global Search
  useEffect(() => {
    const performSearch = async () => {
      if (!searchQuery.trim()) {
        setSearchResults(null);
        return;
      }
      setIsSearching(true);
      try {
        // Query vehicles, drivers, and trips concurrently
        const [vehiclesRes, driversRes, tripsRes] = await Promise.all([
          api.get(`/vehicles?search=${searchQuery}&limit=3`),
          api.get(`/drivers?search=${searchQuery}&limit=3`),
          api.get(`/trips?search=${searchQuery}&limit=3`)
        ]);

        setSearchResults({
          vehicles: vehiclesRes.data.vehicles || [],
          drivers: driversRes.data.drivers || [],
          trips: tripsRes.data.trips || []
        });
      } catch (err) {
        console.error('Global search error:', err);
      } finally {
        setIsSearching(false);
      }
    };

    const delayDebounce = setTimeout(performSearch, 300);
    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Fleet', path: '/fleet', icon: Truck },
    { name: 'Drivers', path: '/drivers', icon: Users },
    { name: 'Trips', path: '/trips', icon: Compass },
    { name: 'Maintenance', path: '/maintenance', icon: Wrench },
    { name: 'Fuel & Expenses', path: '/expenses', icon: Coins },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Settings', path: '/settings', icon: SettingsIcon },
  ];

  return (
    <div className={`min-h-screen flex ${theme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* SIDEBAR */}
      <aside 
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-slate-900 text-slate-300 border-r border-slate-800 transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-brand-600 p-2 rounded-lg glow-brand text-white">
              <Truck size={20} />
            </div>
            <span className="font-outfit font-bold text-xl text-white tracking-wide">TransitOps</span>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(false)} 
            className="lg:hidden text-slate-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* User Role Tag */}
        <div className="p-4 mx-4 my-3 rounded-xl bg-slate-800/40 border border-slate-800">
          <p className="text-xs text-slate-500 font-semibold tracking-wider uppercase">Active Session</p>
          <h4 className="text-sm font-bold text-white mt-1 truncate">{user?.name}</h4>
          <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-500/20 text-brand-400 border border-brand-500/30">
            {user?.role}
          </span>
        </div>

        <nav className="mt-4 px-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  isActive 
                    ? 'bg-brand-600 text-white font-bold glow-brand' 
                    : 'hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <item.icon size={18} className={isActive ? 'text-white' : 'text-slate-400'} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-4 left-0 right-0 px-4">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${isSidebarOpen ? 'lg:pl-64' : ''}`}>
        
        {/* TOP NAVBAR */}
        <header className="h-16 flex items-center justify-between px-6 sticky top-0 z-30 bg-white/70 dark:bg-slate-950/70 backdrop-blur-md border-b border-slate-200/60 dark:border-slate-800/60">
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="text-slate-500 dark:text-slate-400 hover:text-brand-500 dark:hover:text-brand-400 transition-colors"
            >
              <Menu size={22} />
            </button>

            {/* Global Search Bar */}
            <div className="relative max-w-md w-48 md:w-80">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input
                type="text"
                placeholder="Search vehicles, drivers, trips..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-900/50 focus:outline-none focus:ring-2 focus:ring-brand-500/50 dark:focus:ring-brand-400/50 text-sm transition-all"
              />

              {/* Global Search Overlay Dropdown */}
              <AnimatePresence>
                {searchQuery.trim().length > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl rounded-xl max-h-96 overflow-y-auto p-4 z-50"
                  >
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-xs font-bold text-slate-400 uppercase">Search Results</span>
                      <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-600"><X size={14} /></button>
                    </div>

                    {isSearching ? (
                      <div className="flex justify-center py-4">
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-brand-500 border-t-transparent"></div>
                      </div>
                    ) : searchResults && (
                      <div className="space-y-4">
                        {/* Vehicles */}
                        {searchResults.vehicles.length > 0 && (
                          <div>
                            <h5 className="text-xs font-bold text-brand-500 mb-1">Vehicles</h5>
                            {searchResults.vehicles.map(v => (
                              <Link 
                                key={v._id} 
                                to="/fleet" 
                                onClick={() => setSearchQuery('')}
                                className="block text-sm p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition"
                              >
                                {v.name} ({v.registrationNumber}) - <span className="text-xs text-slate-400">{v.status}</span>
                              </Link>
                            ))}
                          </div>
                        )}

                        {/* Drivers */}
                        {searchResults.drivers.length > 0 && (
                          <div>
                            <h5 className="text-xs font-bold text-brand-500 mb-1">Drivers</h5>
                            {searchResults.drivers.map(d => (
                              <Link 
                                key={d._id} 
                                to="/drivers" 
                                onClick={() => setSearchQuery('')}
                                className="block text-sm p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition"
                              >
                                {d.name} - <span className="text-xs text-slate-400">{d.status}</span>
                              </Link>
                            ))}
                          </div>
                        )}

                        {/* Trips */}
                        {searchResults.trips.length > 0 && (
                          <div>
                            <h5 className="text-xs font-bold text-brand-500 mb-1">Trips</h5>
                            {searchResults.trips.map(t => (
                              <Link 
                                key={t._id} 
                                to="/trips" 
                                onClick={() => setSearchQuery('')}
                                className="block text-sm p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition"
                              >
                                {t.source} → {t.destination} - <span className="text-xs text-slate-400">{t.status}</span>
                              </Link>
                            ))}
                          </div>
                        )}

                        {searchResults.vehicles.length === 0 && searchResults.drivers.length === 0 && searchResults.trips.length === 0 && (
                          <p className="text-sm text-slate-400 text-center py-2">No matching records found.</p>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Dark Mode Toggle */}
            <button 
              onClick={() => dispatch(toggleTheme())}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Notifications Dropdown Trigger */}
            <div className="relative">
              <button 
                onClick={() => {
                  setIsNotificationsOpen(!isNotificationsOpen);
                  setIsProfileOpen(false);
                }}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors relative"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500 animate-ping"></span>
                )}
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500"></span>
                )}
              </button>

              {/* Notifications Dropdown List */}
              <AnimatePresence>
                {isNotificationsOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 15 }}
                    className="absolute right-0 mt-3 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl rounded-xl overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
                      <span className="text-sm font-bold">System Alerts</span>
                      {unreadCount > 0 && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 font-semibold">
                          {unreadCount} New
                        </span>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-400">No recent alerts.</div>
                      ) : (
                        notifications.map((n) => (
                          <div 
                            key={n._id} 
                            onClick={() => !n.read && handleMarkAsRead(n._id)}
                            className={`p-4 transition cursor-pointer text-left ${n.read ? 'opacity-65 hover:bg-slate-50 dark:hover:bg-slate-850' : 'bg-brand-500/5 dark:bg-brand-500/10 hover:bg-brand-500/10'}`}
                          >
                            <div className="flex items-start space-x-2">
                              {n.type === 'License Expiry' || n.type === 'Insurance Expiry' ? (
                                <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={16} />
                              ) : n.type === 'Maintenance Due' ? (
                                <Wrench className="text-rose-500 shrink-0 mt-0.5" size={16} />
                              ) : (
                                <CheckCircle className="text-emerald-500 shrink-0 mt-0.5" size={16} />
                              )}
                              <div>
                                <h6 className="text-xs font-bold">{n.title}</h6>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-normal">{n.message}</p>
                                <span className="text-[10px] text-slate-400 mt-2 block">{new Date(n.date).toLocaleString()}</span>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button 
                onClick={() => {
                  setIsProfileOpen(!isProfileOpen);
                  setIsNotificationsOpen(false);
                }}
                className="flex items-center space-x-2 p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              >
                <div className="h-7 w-7 rounded-lg bg-brand-500 text-white font-bold flex items-center justify-center text-xs shadow-sm capitalize">
                  {user?.name?.substring(0, 2)}
                </div>
                <span className="hidden md:inline-block text-xs font-bold">{user?.name}</span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>

              <AnimatePresence>
                {isProfileOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 15 }}
                    className="absolute right-0 mt-3 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl rounded-xl py-1 z-50 text-left"
                  >
                    <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-xs text-slate-400">Signed in as</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{user?.email}</p>
                      <p className="text-[10px] uppercase font-extrabold text-brand-500 tracking-wider mt-0.5">{user?.role}</p>
                    </div>

                    <Link 
                      to="/settings" 
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center space-x-2 px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <User size={15} className="text-slate-400" />
                      <span>My Profile</span>
                    </Link>
                    <Link 
                      to="/settings" 
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center space-x-2 px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <SettingsIcon size={15} className="text-slate-400" />
                      <span>Security Settings</span>
                    </Link>

                    <hr className="border-slate-100 dark:border-slate-800 my-1" />
                    
                    <button 
                      onClick={handleLogout}
                      className="w-full flex items-center space-x-2 px-4 py-2 text-sm hover:bg-rose-500/10 text-rose-500 text-left"
                    >
                      <LogOut size={15} />
                      <span>Sign Out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* VIEW AREA */}
        <main className="flex-1 p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
