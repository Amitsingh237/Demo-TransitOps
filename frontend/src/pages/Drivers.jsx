import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit2, 
  Eye, 
  Upload, 
  AlertTriangle, 
  X, 
  ChevronLeft, 
  ChevronRight,
  ShieldCheck,
  Star,
  Award
} from 'lucide-react';
import { useSelector } from 'react-redux';
import api from '../services/api';
import toast from 'react-hot-toast';

const Drivers = () => {
  const { user } = useSelector((state) => state.auth);

  // Check RBAC permissions (Fleet Manager and Safety Officer have mutating access)
  const isAuthorized = user?.role === 'Fleet Manager' || user?.role === 'Safety Officer';

  // Data states
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(5);

  // Search & Filter states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modal Control
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  // Form Fields
  const [dName, setDName] = useState('');
  const [dLicense, setDLicense] = useState('');
  const [dLicenseCategory, setDLicenseCategory] = useState('Class A CDL');
  const [dLicenseExpiry, setDLicenseExpiry] = useState('');
  const [dPhone, setDPhone] = useState('');
  const [dEmail, setDEmail] = useState('');
  const [dAddress, setDAddress] = useState('');
  const [dEmergencyContact, setDEmergencyContact] = useState('');
  const [dSafetyScore, setDSafetyScore] = useState('100');
  const [dExperience, setDExperience] = useState('');
  const [dStatus, setDStatus] = useState('Available');

  const fetchDrivers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/drivers', {
        params: {
          search,
          status: statusFilter,
          sortBy,
          sortOrder,
          page,
          limit
        }
      });
      if (res.data.success) {
        setDrivers(res.data.drivers);
        setTotal(res.data.pagination.total);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load driver roster');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, [search, statusFilter, sortBy, sortOrder, page]);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleOpenAddModal = () => {
    setSelectedDriver(null);
    setDName('');
    setDLicense('');
    setDLicenseCategory('TRANS');
    setDLicenseExpiry('');
    setDPhone('');
    setDEmail('');
    setDAddress('');
    setDEmergencyContact('');
    setDSafetyScore('100');
    setDExperience('');
    setDStatus('Available');
    setPhotoFile(null);
    setPhotoPreview('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (driver) => {
    setSelectedDriver(driver);
    setDName(driver.name);
    setDLicense(driver.licenseNumber);
    setDLicenseCategory(driver.licenseCategory);
    setDLicenseExpiry(driver.licenseExpiry ? driver.licenseExpiry.substring(0, 10) : '');
    setDPhone(driver.phone);
    setDEmail(driver.email);
    setDAddress(driver.address);
    setDEmergencyContact(driver.emergencyContact);
    setDSafetyScore(driver.safetyScore.toString());
    setDExperience(driver.experience.toString());
    setDStatus(driver.status);
    setPhotoFile(null);
    setPhotoPreview(driver.photoUrl ? driver.photoUrl : '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validations: Safety score range
    if (Number(dSafetyScore) < 0 || Number(dSafetyScore) > 100) {
      toast.error('Safety score must be between 0 and 100');
      return;
    }

    // Experience year validation
    if (Number(dExperience) < 0) {
      toast.error('Experience years cannot be negative');
      return;
    }

    const formData = new FormData();
    formData.append('name', dName);
    formData.append('licenseNumber', dLicense);
    formData.append('licenseCategory', dLicenseCategory);
    formData.append('licenseExpiry', dLicenseExpiry);
    formData.append('phone', dPhone);
    formData.append('email', dEmail);
    formData.append('address', dAddress);
    formData.append('emergencyContact', dEmergencyContact);
    formData.append('safetyScore', dSafetyScore);
    formData.append('experience', dExperience);
    formData.append('status', dStatus);
    if (photoFile) {
      formData.append('photo', photoFile);
    }

    try {
      let res;
      if (selectedDriver) {
        res = await api.put(`/drivers/${selectedDriver._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        res = await api.post('/drivers', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      if (res.data.success) {
        toast.success(selectedDriver ? 'Driver profile updated' : 'Driver registered successfully');
        setIsModalOpen(false);
        fetchDrivers();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Form submission failed';
      toast.error(msg);
    }
  };

  const handleDelete = async () => {
    if (!selectedDriver) return;
    try {
      const res = await api.delete(`/drivers/${selectedDriver._id}`);
      if (res.data.success) {
        toast.success('Driver profile deactivated');
        setIsDeleteModalOpen(false);
        fetchDrivers();
      }
    } catch (err) {
      toast.error('Failed to delete driver record');
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit tracking-tight">Driver Management</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 font-medium">Monitor driver safety ratings, compliance checks, and availability</p>
        </div>

        {isAuthorized && (
          <button 
            onClick={handleOpenAddModal}
            className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow glow-brand transition duration-150"
          >
            <Plus size={16} />
            <span>Add Driver</span>
          </button>
        )}
      </div>

      {/* FILTER & SEARCH PANEL */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Search driver name, license..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/50 focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-xs transition"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400 font-semibold">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Available">Available</option>
              <option value="On Trip">On Trip</option>
              <option value="Off Duty">Off Duty</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400 font-semibold">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold focus:outline-none"
            >
              <option value="createdAt">Date Joined</option>
              <option value="name">Name</option>
              <option value="safetyScore">Safety Score</option>
              <option value="experience">Experience</option>
            </select>
          </div>
        </div>
      </div>

      {/* ROSTER GRID */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(n => (
            <div key={n} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-xl animate-skeleton"></div>
          ))}
        </div>
      ) : drivers.length === 0 ? (
        <div className="p-12 text-center border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 rounded-2xl">
          <Users className="mx-auto text-slate-400 mb-4" size={48} />
          <h3 className="text-lg font-bold">No Drivers Found</h3>
          <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">No driver files matched your search parameters.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {drivers.map((d) => (
            <motion.div
              key={d._id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 hover:border-brand-500/30 dark:hover:border-slate-700/50 transition-all flex flex-col md:flex-row gap-5 items-start md:items-center justify-between shadow-sm"
            >
              {/* Photo & Profile */}
              <div className="flex gap-4 items-center">
                <div className="h-16 w-16 bg-slate-100 dark:bg-slate-800 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
                  {d.photoUrl ? (
                    <img src={d.photoUrl} alt={d.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-slate-400 font-bold text-lg uppercase bg-brand-500/10 text-brand-500">
                      {d.name.substring(0, 2)}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center space-x-2 flex-wrap">
                    <h3 className="text-base font-extrabold font-outfit text-slate-900 dark:text-white leading-tight">{d.name}</h3>
                    <span className="text-[10px] uppercase font-extrabold px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-400 border border-brand-500/20">
                      {d.licenseCategory}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-400">
                    License: <strong>{d.licenseNumber}</strong> | Experience: {d.experience} years
                  </p>
                  <div className="flex items-center space-x-2 text-[10px] text-slate-500 font-bold">
                    <span className="flex items-center text-amber-500">
                      <Star size={12} className="fill-amber-500 mr-0.5" />
                      <span>{d.safetyScore}/100 Rating</span>
                    </span>
                    <span>•</span>
                    <span>Phone: {d.phone}</span>
                  </div>
                </div>
              </div>

              {/* Status and Action Buttons */}
              <div className="flex items-center gap-6 self-stretch md:self-auto justify-between border-t border-slate-100 dark:border-slate-800 md:border-none pt-3 md:pt-0">
                <div className="text-left md:text-right">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                    d.status === 'Available' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' :
                    d.status === 'On Trip' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 animate-pulse' :
                    d.status === 'Off Duty' ? 'bg-slate-500/10 text-slate-500 border border-slate-700/60' :
                    'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                  }`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${
                      d.status === 'Available' ? 'bg-emerald-500' :
                      d.status === 'On Trip' ? 'bg-amber-500' :
                      d.status === 'Off Duty' ? 'bg-slate-500' :
                      'bg-rose-500'
                    }`}></span>
                    <span>{d.status}</span>
                  </span>
                  
                  {/* Warning if license is expiring within 30 days */}
                  {(new Date(d.licenseExpiry) < new Date(Date.now() + 86400000 * 30)) && (
                    <p className="text-[9px] text-amber-500 font-extrabold mt-1.5 flex items-center gap-0.5">
                      <AlertTriangle size={10} />
                      <span>License renew alert</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <button 
                    onClick={() => { setSelectedDriver(d); setIsDetailModalOpen(true); }}
                    className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-brand-500 transition"
                  >
                    <Eye size={15} />
                  </button>
                  {isAuthorized && (
                    <>
                      <button 
                        onClick={() => handleOpenEditModal(d)}
                        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-500 transition"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button 
                        onClick={() => { setSelectedDriver(d); setIsDeleteModalOpen(true); }}
                        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-rose-500 transition"
                      >
                        <Trash2 size={15} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center px-2 py-4 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-semibold">Showing page {page} of {totalPages} ({total} drivers total)</span>
              <div className="flex space-x-1">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  className="p-1.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                  className="p-1.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ADD/EDIT DRIVER MODAL */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 p-6 md:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto"
            >
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
              <h2 className="text-xl font-bold font-outfit mb-6 text-slate-900 dark:text-white">
                {selectedDriver ? 'Modify Driver Profile' : 'Register Operator Profile'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-6 text-left text-xs font-semibold text-slate-600 dark:text-slate-350">
                {/* Photo Upload Area */}
                <div className="flex gap-4 items-center border border-slate-100 dark:border-slate-800 p-4 rounded-xl">
                  <div className="h-16 w-16 bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
                    {photoPreview ? (
                      <img src={photoPreview} alt="Preview" className="h-full w-full object-cover" />
                    ) : (
                      <Upload size={18} className="text-slate-500" />
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-400 hover:text-brand-500 cursor-pointer flex items-center space-x-1">
                      <Plus size={14} />
                      <span>Upload Profile Photo</span>
                      <input type="file" onChange={handlePhotoChange} className="hidden" accept="image/*" />
                    </label>
                    <p className="text-[10px] text-slate-500 mt-1">Recommended size 200x200, max size 5MB.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Name */}
                  <div>
                    <label className="block mb-1">Driver Full Name</label>
                    <input
                      type="text"
                      required
                      value={dName}
                      onChange={(e) => setDName(e.target.value)}
                      placeholder="e.g. Rajesh Kumar"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block mb-1">Business Email (Unique)</label>
                    <input
                      type="email"
                      required
                      value={dEmail}
                      onChange={(e) => setDEmail(e.target.value)}
                      placeholder="driver@transitops.com"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* License Number */}
                  <div>
                    <label className="block mb-1">Commercial License Number</label>
                    <input
                      type="text"
                      required
                      value={dLicense}
                      onChange={(e) => setDLicense(e.target.value.toUpperCase())}
                      placeholder="DL-1420210043210"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* License Category */}
                  <div>
                    <label className="block mb-1">Licence Classification</label>
                    <select
                      value={dLicenseCategory}
                      onChange={(e) => setDLicenseCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="LMV-GV">LMV-GV (Light Motor Goods Vehicle)</option>
                      <option value="MGV">MGV (Medium Goods Vehicle)</option>
                      <option value="HMV">HMV (Heavy Motor Vehicle)</option>
                      <option value="TRANS">TRANS (Transport Vehicle)</option>
                      <option value="Trailer">Trailer (Articulated Trailer)</option>
                    </select>
                  </div>

                  {/* License Expiry */}
                  <div>
                    <label className="block mb-1">Licence Expiration Date</label>
                    <input
                      type="date"
                      required
                      value={dLicenseExpiry}
                      onChange={(e) => setDLicenseExpiry(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block mb-1">Phone Number</label>
                    <input
                      type="text"
                      required
                      value={dPhone}
                      onChange={(e) => setDPhone(e.target.value)}
                      placeholder="+91-9876543210"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Experience */}
                  <div>
                    <label className="block mb-1">Years of Logistics Experience</label>
                    <input
                      type="number"
                      required
                      value={dExperience}
                      onChange={(e) => setDExperience(e.target.value)}
                      placeholder="e.g. 5"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Safety Score */}
                  <div>
                    <label className="block mb-1">Safety Rating Score (0-100)</label>
                    <input
                      type="number"
                      required
                      value={dSafetyScore}
                      onChange={(e) => setDSafetyScore(e.target.value)}
                      placeholder="100"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Emergency Contact */}
                  <div className="md:col-span-2">
                    <label className="block mb-1">Emergency Contact Info</label>
                    <input
                      type="text"
                      required
                      value={dEmergencyContact}
                      onChange={(e) => setDEmergencyContact(e.target.value)}
                      placeholder="Name (Relationship) - Phone number"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Address */}
                  <div className="md:col-span-2">
                    <label className="block mb-1">Residential Address</label>
                    <input
                      type="text"
                      required
                      value={dAddress}
                      onChange={(e) => setDAddress(e.target.value)}
                      placeholder="Street Address, City, State, ZIP"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block mb-1">Driver Availability Status</label>
                    <select
                      value={dStatus}
                      onChange={(e) => setDStatus(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="Available">Available</option>
                      <option value="On Trip">On Trip</option>
                      <option value="Off Duty">Off Duty</option>
                      <option value="Suspended">Suspended</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-850"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow glow-brand"
                  >
                    Save Profile
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DETAIL MODAL */}
      <AnimatePresence>
        {isDetailModalOpen && selectedDriver && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDetailModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-855 p-6 md:p-8 shadow-2xl z-10 text-left"
            >
              <button 
                onClick={() => setIsDetailModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>

              <div className="flex items-center space-x-4 mb-6">
                <div className="h-14 w-14 rounded-2xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-800">
                  {selectedDriver.photoUrl ? (
                    <img src={selectedDriver.photoUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full bg-brand-500/10 text-brand-500 flex items-center justify-center font-bold text-lg">
                      {selectedDriver.name.substring(0, 2)}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold font-outfit text-slate-900 dark:text-white leading-tight">{selectedDriver.name}</h3>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-500/10 text-brand-400 border border-brand-500/20 uppercase">
                    {selectedDriver.licenseCategory}
                  </span>
                </div>
              </div>

              <div className="space-y-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/50 dark:border-slate-800/40">
                  <p className="text-[10px] text-slate-400 uppercase">License File</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">Number: {selectedDriver.licenseNumber} (Expires: {new Date(selectedDriver.licenseExpiry).toLocaleDateString()})</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/50 dark:border-slate-800/40">
                    <p className="text-[10px] text-slate-400 uppercase">Safety Rating</p>
                    <p className="text-sm font-bold text-amber-500 mt-1 flex items-center">
                      <Star size={14} className="fill-amber-500 mr-1" />
                      <span>{selectedDriver.safetyScore}% score</span>
                    </p>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/50 dark:border-slate-800/40">
                    <p className="text-[10px] text-slate-400 uppercase">Status</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">{selectedDriver.status}</p>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/50 dark:border-slate-800/40">
                  <p className="text-[10px] text-slate-400 uppercase">Contact Information</p>
                  <p className="text-slate-900 dark:text-white mt-1">Email: {selectedDriver.email}</p>
                  <p className="text-slate-900 dark:text-white mt-0.5">Phone: {selectedDriver.phone}</p>
                  <p className="text-slate-900 dark:text-white mt-0.5">Address: {selectedDriver.address}</p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/50 dark:border-slate-800/40">
                  <p className="text-[10px] text-slate-400 uppercase">Emergency Contact</p>
                  <p className="text-slate-900 dark:text-white mt-1">{selectedDriver.emergencyContact}</p>
                </div>
              </div>

              <div className="flex justify-end mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button 
                  onClick={() => setIsDetailModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow transition"
                >
                  Close Profile
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CONFIRM DEACTIVATE */}
      <AnimatePresence>
        {isDeleteModalOpen && selectedDriver && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 p-6 shadow-2xl z-10 text-center"
            >
              <div className="mx-auto w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mb-4">
                <AlertTriangle size={24} />
              </div>
              <h3 className="text-lg font-bold font-outfit text-slate-900 dark:text-white">Deactivate Driver?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Are you sure you want to deactivate driver <strong>{selectedDriver.name} ({selectedDriver.licenseNumber})</strong>? They will be removed from operational rotations.
              </p>
              
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-850"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold shadow"
                >
                  Confirm Deactivate
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Drivers;
