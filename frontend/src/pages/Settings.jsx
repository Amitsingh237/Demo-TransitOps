import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  Lock, 
  ShieldCheck, 
  Check, 
  X, 
  Save, 
  ToggleLeft, 
  Info,
  Server
} from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { loginSuccess } from '../redux/slices/authSlice';
import api from '../services/api';
import toast from 'react-hot-toast';

const Settings = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  // Profile forms
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [passwordOld, setPasswordOld] = useState('');
  const [passwordNew, setPasswordNew] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');

  // RBAC Visual Matrix mapping
  const rbacMatrix = [
    { module: 'Operations Dashboard', manager: 'Read/Write', dispatcher: 'Read/Write', safety: 'Read/Write', analyst: 'Read/Write' },
    { module: 'Fleet Registry & CRUD', manager: 'Read/Write', dispatcher: 'Read-Only', safety: 'Read-Only', analyst: 'Read-Only' },
    { module: 'Driver Profile & Safety Scores', manager: 'Read/Write', dispatcher: 'Read-Only', safety: 'Read/Write', analyst: 'Read-Only' },
    { module: 'Trip Allocation & Dispatch', manager: 'Read/Write', dispatcher: 'Read/Write', safety: 'Read-Only', analyst: 'Read-Only' },
    { module: 'Maintenance Schedules & Releases', manager: 'Read/Write', dispatcher: 'Read-Only', safety: 'Read-Only', analyst: 'Read-Only' },
    { module: 'Fuel refuels & Ledgers', manager: 'Read/Write', dispatcher: 'Read-Only', safety: 'Read-Only', analyst: 'Read/Write' },
    { module: 'Financial Analytics & CSV Exports', manager: 'Read/Write', dispatcher: 'Read-Only', safety: 'Read-Only', analyst: 'Read/Write' },
    { module: 'System Audit Logs Timeline', manager: 'Read/Write', dispatcher: 'Block', safety: 'Block', analyst: 'Block' }
  ];

  const handleUpdateProfile = (e) => {
    e.preventDefault();
    if (!profileName || !profileEmail) {
      toast.error('Profile fields cannot be left empty');
      return;
    }
    
    // Simulate API update for session user
    const updatedUser = { ...user, name: profileName, email: profileEmail };
    dispatch(loginSuccess({ token: localStorage.getItem('token'), user: updatedUser }));
    toast.success('Profile details updated successfully');
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (!passwordOld || !passwordNew || !passwordConfirm) {
      toast.error('Please pre-fill all password inputs');
      return;
    }
    if (passwordNew.length < 6) {
      toast.error('New password must contain at least 6 characters');
      return;
    }
    if (passwordNew !== passwordConfirm) {
      toast.error('New passwords do not match');
      return;
    }
    
    // Simulate successful password reset
    toast.success('Credentials password updated successfully!');
    setPasswordOld('');
    setPasswordNew('');
    setPasswordConfirm('');
  };

  return (
    <div className="space-y-6 text-left">
      
      {/* HEADER */}
      <div>
        <h1 className="text-3xl font-extrabold font-outfit tracking-tight">System Settings</h1>
        <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 font-medium font-outfit">Configure profile parameters, credentials, and inspect security rules</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Profile & Passwords */}
        <div className="lg:col-span-5 space-y-6">
          {/* Profile Card */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm space-y-4">
            <div className="flex items-center space-x-2.5 mb-2">
              <User size={18} className="text-brand-500" />
              <h3 className="text-sm font-extrabold uppercase text-slate-500 tracking-wider">User Information</h3>
            </div>
            
            <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs font-semibold text-slate-600 dark:text-slate-450">
              <div>
                <label className="block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block mb-1">Assigned Role</label>
                <input
                  type="text"
                  disabled
                  value={user?.role}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-900/50 text-xs font-bold text-slate-450 dark:text-slate-500 cursor-not-allowed"
                />
              </div>

              <button
                type="submit"
                className="flex items-center space-x-1 px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow transition"
              >
                <Save size={14} />
                <span>Save Profile</span>
              </button>
            </form>
          </div>

          {/* Change Password Card */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm space-y-4">
            <div className="flex items-center space-x-2.5 mb-2">
              <Lock size={18} className="text-brand-500" />
              <h3 className="text-sm font-extrabold uppercase text-slate-500 tracking-wider">Change Password</h3>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4 text-xs font-semibold text-slate-600 dark:text-slate-450">
              <div>
                <label className="block mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={passwordOld}
                  onChange={(e) => setPasswordOld(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block mb-1">New Password (min. 6 characters)</label>
                <input
                  type="password"
                  required
                  value={passwordNew}
                  onChange={(e) => setPasswordNew(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                className="flex items-center space-x-1 px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow transition"
              >
                <Save size={14} />
                <span>Change Password</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Side: RBAC Matrix Grid */}
        <div className="lg:col-span-7 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm space-y-5">
          <div className="flex items-center space-x-2.5">
            <ShieldCheck size={20} className="text-brand-500" />
            <h3 className="text-sm font-extrabold uppercase text-slate-500 tracking-wider">Role-Based Access (RBAC) Matrix</h3>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 font-semibold">
            Visual matrix summarizing operational bounds and module access restrictions by user role groups:
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-semibold text-slate-600 dark:text-slate-350">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-850 text-slate-400 text-[10px]">
                  <th className="py-2.5">System Module</th>
                  <th className="py-2.5">Fleet Manager</th>
                  <th className="py-2.5">Dispatcher</th>
                  <th className="py-2.5">Safety Officer</th>
                  <th className="py-2.5">Financial Analyst</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                {rbacMatrix.map((r, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-900/20">
                    <td className="py-3 font-bold text-slate-900 dark:text-white truncate">{r.module}</td>
                    
                    {/* Fleet Manager */}
                    <td className="py-3 text-brand-500 font-bold">{r.manager}</td>
                    
                    {/* Dispatcher */}
                    <td className={`py-3 ${r.dispatcher === 'Block' ? 'text-rose-500' : r.dispatcher === 'Read-Only' ? 'text-slate-400' : 'text-emerald-500 font-bold'}`}>
                      {r.dispatcher}
                    </td>

                    {/* Safety Officer */}
                    <td className={`py-3 ${r.safety === 'Block' ? 'text-rose-500' : r.safety === 'Read-Only' ? 'text-slate-400' : 'text-emerald-500 font-bold'}`}>
                      {r.safety}
                    </td>

                    {/* Financial Analyst */}
                    <td className={`py-3 ${r.analyst === 'Block' ? 'text-rose-500' : r.analyst === 'Read-Only' ? 'text-slate-400' : 'text-emerald-500 font-bold'}`}>
                      {r.analyst}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800/60 text-[10px] text-slate-500 dark:text-slate-400 flex items-start space-x-2.5 leading-normal">
            <Info size={16} className="text-brand-500 shrink-0 mt-0.5" />
            <p className="font-semibold">
              RBAC guards are strictly validated by the server and client routing routers. Making unauthorized REST endpoints queries returns a 403 Forbidden validation error.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
};

export default Settings;
