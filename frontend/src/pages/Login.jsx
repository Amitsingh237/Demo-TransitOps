import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Truck, Shield, Key, Eye, EyeOff, Loader2, ArrowRight } from 'lucide-react';
import { loginStart, loginSuccess, loginFailure } from '../redux/slices/authSlice';
import api from '../services/api';
import toast from 'react-hot-toast';

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { loading, error } = useSelector((state) => state.auth);
  
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('Dispatcher');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  // Seed credentials list for easy hackathon evaluation
  const demoCredentials = [
    { role: 'Fleet Manager', email: 'manager@transitops.com', label: 'Sarah Jenkins (Full Ops Control)' },
    { role: 'Dispatcher', email: 'dispatcher@transitops.com', label: 'Alex Rivera (Trip Dispatching)' },
    { role: 'Safety Officer', email: 'safety@transitops.com', label: 'Captain Vance (Safety Ratings & Driver Expiries)' },
    { role: 'Financial Analyst', email: 'finance@transitops.com', label: 'Elena Rostova (Fuel Logs & Cost Ledgers)' }
  ];

  const handleFillCredentials = (demo) => {
    setIsSignUp(false);
    setEmail(demo.email);
    setPassword('password123');
    toast.success(`Credentials loaded for ${demo.role}!`);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter both email and password');
      return;
    }
    if (isSignUp && !name) {
      toast.error('Please enter your full name');
      return;
    }

    dispatch(loginStart());
    try {
      if (isSignUp) {
        const res = await api.post('/auth/register', { name, email, password, role });
        if (res.data.success) {
          dispatch(loginSuccess({ token: res.data.token, user: res.data.user }));
          toast.success(`Welcome to the platform, ${res.data.user.name}!`);
          navigate('/');
        }
      } else {
        const res = await api.post('/auth/login', { email, password, rememberMe });
        if (res.data.success) {
          dispatch(loginSuccess({ token: res.data.token, user: res.data.user }));
          toast.success(`Welcome back, ${res.data.user.name}!`);
          navigate('/');
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Authentication failed. Please verify credentials.';
      dispatch(loginFailure(msg));
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-slate-950 font-sans">
      
      {/* LEFT SIDE: Brand & Role Seeder */}
      <div className="lg:col-span-7 flex flex-col justify-between p-8 md:p-12 relative overflow-hidden bg-slate-900 border-r border-slate-800">
        {/* Glow Spheres */}
        <div className="absolute top-[-20%] left-[-20%] h-[70%] w-[70%] rounded-full bg-brand-600/10 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-20%] h-[70%] w-[70%] rounded-full bg-indigo-600/10 blur-[120px]" />

        {/* Top Header */}
        <div className="flex items-center space-x-3 z-10">
          <div className="bg-brand-600 p-2.5 rounded-xl text-white glow-brand">
            <Truck size={24} />
          </div>
          <span className="font-outfit font-extrabold text-2xl text-white tracking-wide">TransitOps</span>
        </div>

        {/* Main Content Info */}
        <div className="my-auto py-12 max-w-xl z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-brand-500/10 text-brand-400 border border-brand-500/20 mb-4 uppercase tracking-wider">
              Hackathon Live Demo
            </span>
            <h1 className="text-4xl md:text-5xl font-outfit font-extrabold text-white leading-tight">
              Unified Logistics, <br />
              <span className="text-brand-500">Autonomous Operations.</span>
            </h1>
            <p className="text-slate-400 text-base mt-4 leading-relaxed">
              TransitOps is a next-generation smart transport operations dashboard designed to monitor vehicle compliance, manage driver availability, and dispatch logistics payloads.
            </p>
          </motion.div>

          {/* Quick Login Role Cards */}
          <div className="mt-10">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">Click to Fill Credentials</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {demoCredentials.map((demo, idx) => (
                <motion.div
                  key={demo.role}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * idx, duration: 0.5 }}
                  whileHover={{ scale: 1.02 }}
                  onClick={() => handleFillCredentials(demo)}
                  className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 hover:border-brand-500/50 hover:bg-slate-800/80 cursor-pointer transition text-left"
                >
                  <div className="flex items-center space-x-2">
                    <div className="h-2 w-2 rounded-full bg-brand-500"></div>
                    <span className="text-xs font-bold text-white uppercase">{demo.role}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2 truncate font-medium">{demo.label}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-xs text-slate-500 z-10 font-medium">
          TransitOps Platform &copy; 2026. Made for Live Evaluation.
        </div>
      </div>

      {/* RIGHT SIDE: Authentication Form */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 md:p-12 relative bg-slate-950">
        
        {/* Glow Spheres */}
        <div className="absolute top-[40%] right-[-10%] h-[50%] w-[50%] rounded-full bg-brand-500/5 blur-[80px]" />

        <div className="w-full max-w-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-xl shadow-2xl relative"
          >
            <h2 className="text-2xl font-bold font-outfit text-white">{isSignUp ? 'Create Account' : 'Sign In'}</h2>
            <p className="text-slate-400 text-xs mt-1.5 font-medium">
              {isSignUp ? 'Register a new transport operations profile' : 'Enter your credentials to access the platform'}
            </p>

            <form onSubmit={handleAuthSubmit} className="mt-8 space-y-5 text-left">
              {/* Full Name (if Sign Up) */}
              {isSignUp && (
                <div>
                  <label className="text-xs font-semibold text-slate-400">Full Name</label>
                  <div className="mt-1.5 relative rounded-lg shadow-sm">
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Sarah Jenkins"
                      className="w-full pl-3 pr-4 py-2.5 rounded-lg border border-slate-800 bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm text-white"
                    />
                  </div>
                </div>
              )}

              {/* Email */}
              <div>
                <label className="text-xs font-semibold text-slate-400">Email Address</label>
                <div className="mt-1.5 relative rounded-lg shadow-sm">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@transitops.com"
                    className="w-full pl-3 pr-4 py-2.5 rounded-lg border border-slate-800 bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm text-white"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold text-slate-400">Password</label>
                  {!isSignUp && (
                    <a href="#" onClick={(e) => { e.preventDefault(); toast.success('Demo Password is: password123'); }} className="text-xs text-brand-400 hover:text-brand-300 font-medium">Forgot Password?</a>
                  )}
                </div>
                <div className="mt-1.5 relative rounded-lg shadow-sm">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-3 pr-10 py-2.5 rounded-lg border border-slate-800 bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-500 hover:text-white"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Role dropdown (if Sign Up) */}
              {isSignUp && (
                <div>
                  <label className="text-xs font-semibold text-slate-400">Platform Role Group</label>
                  <div className="mt-1.5 relative rounded-lg shadow-sm">
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm text-white font-bold"
                    >
                      <option value="Dispatcher">Dispatcher</option>
                      <option value="Fleet Manager">Fleet Manager</option>
                      <option value="Safety Officer">Safety Officer</option>
                      <option value="Financial Analyst">Financial Analyst</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Remember Me */}
              {!isSignUp && (
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-800 bg-slate-950 text-brand-600 focus:ring-brand-500 cursor-pointer"
                  />
                  <label htmlFor="remember-me" className="ml-2 text-xs text-slate-400 font-medium cursor-pointer">
                    Remember my profile session
                  </label>
                </div>
              )}

              {/* Submit Button */}
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                type="submit"
                disabled={loading}
                className="w-full mt-2 flex items-center justify-center space-x-2 py-3 px-4 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-sm font-bold shadow-lg transition-colors duration-150 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : (
                  <>
                    <span>{isSignUp ? 'Create Account' : 'Sign In'}</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </motion.button>
            </form>

            <div className="text-center mt-6">
              <button
                type="button"
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-xs text-brand-400 hover:text-brand-300 font-bold transition-all"
              >
                {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Login;
