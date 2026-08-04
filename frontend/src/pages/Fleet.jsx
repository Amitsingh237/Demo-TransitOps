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
  Filter, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Calendar,
  Gauge,
  Compass
} from 'lucide-react';
import { useSelector } from 'react-redux';
import api from '../services/api';
import toast from 'react-hot-toast';

const Fleet = () => {
  const { user } = useSelector((state) => state.auth);
  
  // Checking permissions
  const isManager = user?.role === 'Fleet Manager';

  // Data states
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(5);
  
  // Search & Filter states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modal control states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  // Form Fields
  const [regNumber, setRegNumber] = useState('');
  const [vName, setVName] = useState('');
  const [vModel, setVModel] = useState('');
  const [vType, setVType] = useState('Truck');
  const [vCapacity, setVCapacity] = useState('');
  const [vOdometer, setVOdometer] = useState('');
  const [vAcquisition, setVAcquisition] = useState('');
  const [vPurchaseDate, setVPurchaseDate] = useState('');
  const [vInsuranceExp, setVInsuranceExp] = useState('');
  const [vFitnessExp, setVFitnessExp] = useState('');
  const [vStatus, setVStatus] = useState('Available');

  const fetchVehicles = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/vehicles`, {
        params: {
          search,
          status: statusFilter,
          type: typeFilter,
          sortBy,
          sortOrder,
          page,
          limit
        }
      });
      if (res.data.success) {
        setVehicles(res.data.vehicles);
        setTotal(res.data.pagination.total);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to reload vehicle inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, [search, statusFilter, typeFilter, sortBy, sortOrder, page]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleOpenAddModal = () => {
    setSelectedVehicle(null);
    setRegNumber('');
    setVName('');
    setVModel('');
    setVType('Truck');
    setVCapacity('');
    setVOdometer('');
    setVAcquisition('');
    setVPurchaseDate('');
    setVInsuranceExp('');
    setVFitnessExp('');
    setVStatus('Available');
    setImageFile(null);
    setImagePreview('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (vehicle) => {
    setSelectedVehicle(vehicle);
    setRegNumber(vehicle.registrationNumber);
    setVName(vehicle.name);
    setVModel(vehicle.model);
    setVType(vehicle.type);
    setVCapacity(vehicle.capacity);
    setVOdometer(vehicle.currentOdometer);
    setVAcquisition(vehicle.acquisitionCost);
    setVPurchaseDate(vehicle.purchaseDate ? vehicle.purchaseDate.substring(0, 10) : '');
    setVInsuranceExp(vehicle.insuranceExpiry ? vehicle.insuranceExpiry.substring(0, 10) : '');
    setVFitnessExp(vehicle.fitnessExpiry ? vehicle.fitnessExpiry.substring(0, 10) : '');
    setVStatus(vehicle.status);
    setImageFile(null);
    setImagePreview(vehicle.imageUrl ? vehicle.imageUrl : '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Capacity checking
    if (Number(vCapacity) <= 0) {
      toast.error('Maximum Capacity must be a positive number');
      return;
    }

    const formData = new FormData();
    formData.append('registrationNumber', regNumber);
    formData.append('name', vName);
    formData.append('model', vModel);
    formData.append('type', vType);
    formData.append('capacity', vCapacity);
    formData.append('currentOdometer', vOdometer);
    formData.append('acquisitionCost', vAcquisition);
    formData.append('purchaseDate', vPurchaseDate);
    formData.append('insuranceExpiry', vInsuranceExp);
    formData.append('fitnessExpiry', vFitnessExp);
    formData.append('status', vStatus);
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      let res;
      if (selectedVehicle) {
        // Edit Mode
        res = await api.put(`/vehicles/${selectedVehicle._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        // Add Mode
        res = await api.post('/vehicles', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      if (res.data.success) {
        toast.success(selectedVehicle ? 'Vehicle details updated' : 'Vehicle successfully registered');
        setIsModalOpen(false);
        fetchVehicles();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Submission error';
      toast.error(msg);
    }
  };

  const handleDelete = async () => {
    if (!selectedVehicle) return;
    try {
      const res = await api.delete(`/vehicles/${selectedVehicle._id}`);
      if (res.data.success) {
        toast.success('Vehicle successfully decommissioned');
        setIsDeleteModalOpen(false);
        fetchVehicles();
      }
    } catch (err) {
      toast.error('Failed to delete vehicle record');
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit tracking-tight">Vehicle Registry</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 font-medium">Manage and check technical and regulatory fleet status</p>
        </div>

        {isManager && (
          <button 
            onClick={handleOpenAddModal}
            className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow glow-brand transition duration-150"
          >
            <Plus size={16} />
            <span>Add Vehicle</span>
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
            placeholder="Search registration number, name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/50 focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-xs transition"
          />
        </div>

        {/* Multi-Filters */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
          {/* Status */}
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
              <option value="In Shop">In Shop</option>
              <option value="Retired">Retired</option>
            </select>
          </div>

          {/* Type */}
          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400 font-semibold">Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold focus:outline-none"
            >
              <option value="All">All Types</option>
              <option value="Truck">Truck</option>
              <option value="Van">Van</option>
              <option value="Box Truck">Box Truck</option>
              <option value="Semi-Truck">Semi-Truck</option>
              <option value="Refrigerated Truck">Refrigerated Truck</option>
            </select>
          </div>

          {/* Sort field */}
          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400 font-semibold">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold focus:outline-none"
            >
              <option value="createdAt">Date Created</option>
              <option value="name">Name</option>
              <option value="currentOdometer">Odometer</option>
              <option value="capacity">Capacity</option>
            </select>
          </div>
        </div>
      </div>

      {/* VEHICLES GRID / TABLE */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(n => (
            <div key={n} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-xl animate-skeleton"></div>
          ))}
        </div>
      ) : vehicles.length === 0 ? (
        <div className="p-12 text-center border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 rounded-2xl">
          <Truck className="mx-auto text-slate-400 mb-4" size={48} />
          <h3 className="text-lg font-bold">No Vehicles Registered</h3>
          <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">No vehicles match your active queries. Click "Add Vehicle" to register a new transport unit.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {vehicles.map((v) => (
            <motion.div
              key={v._id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 hover:border-brand-500/30 dark:hover:border-slate-700/50 transition-all flex flex-col md:flex-row gap-5 items-start md:items-center justify-between shadow-sm relative group"
            >
              {/* Left detail */}
              <div className="flex gap-4 items-center">
                {/* Vehicle Thumbnail */}
                <div className="h-16 w-16 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
                  {v.imageUrl ? (
                    <img src={v.imageUrl} alt={v.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-slate-400">
                      <Truck size={24} />
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center space-x-2 flex-wrap">
                    <h3 className="text-base font-extrabold font-outfit text-slate-900 dark:text-white leading-tight">{v.name}</h3>
                    <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700/60">
                      {v.type}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                    <Compass size={12} />
                    <span>Plates: <strong>{v.registrationNumber}</strong></span>
                    <span className="mx-1">•</span>
                    <span>Model: {v.model}</span>
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium">Odometer: {v.currentOdometer.toLocaleString()} km | Load capacity: {v.capacity.toLocaleString()} kg</p>
                </div>
              </div>

              {/* Status and Actions */}
              <div className="flex items-center gap-6 self-stretch md:self-auto justify-between border-t border-slate-100 dark:border-slate-800 md:border-none pt-3 md:pt-0">
                {/* Status indicator */}
                <div className="text-left md:text-right">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                    v.status === 'Available' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' :
                    v.status === 'On Trip' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 animate-pulse' :
                    v.status === 'In Shop' ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' :
                    'bg-slate-500/10 text-slate-400 border border-slate-700'
                  }`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${
                      v.status === 'Available' ? 'bg-emerald-500' :
                      v.status === 'On Trip' ? 'bg-amber-500' :
                      v.status === 'In Shop' ? 'bg-rose-500' :
                      'bg-slate-500'
                    }`}></span>
                    <span>{v.status}</span>
                  </span>
                  {/* Alert if regulatory dates are expiring */}
                  {(new Date(v.insuranceExpiry) < new Date(Date.now() + 86400000 * 30)) && (
                    <p className="text-[9px] text-amber-500 font-bold mt-1.5 flex items-center gap-0.5">
                      <AlertTriangle size={10} />
                      <span>Compliance Alerts pending</span>
                    </p>
                  )}
                </div>

                {/* Operations */}
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={() => { setSelectedVehicle(v); setIsDetailModalOpen(true); }}
                    className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-brand-500 transition"
                  >
                    <Eye size={15} />
                  </button>
                  {isManager && (
                    <>
                      <button 
                        onClick={() => handleOpenEditModal(v)}
                        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-500 transition"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button 
                        onClick={() => { setSelectedVehicle(v); setIsDeleteModalOpen(true); }}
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

          {/* PAGINATION SECTION */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center px-2 py-4 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-semibold">Showing page {page} of {totalPages} ({total} vehicles total)</span>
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

      {/* ADD/EDIT MODAL PANEL */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            {/* Body */}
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
                {selectedVehicle ? 'Edit Vehicle Profile' : 'Register New Transport Unit'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-6 text-left text-xs font-semibold text-slate-600 dark:text-slate-350">
                
                {/* Image Upload Area */}
                <div className="flex gap-4 items-center border border-slate-100 dark:border-slate-800 p-4 rounded-xl">
                  <div className="h-16 w-20 bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
                    {imagePreview ? (
                      <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                    ) : (
                      <Upload size={18} className="text-slate-500" />
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-400 hover:text-brand-500 cursor-pointer flex items-center space-x-1">
                      <Plus size={14} />
                      <span>Upload Vehicle Cover Image</span>
                      <input type="file" onChange={handleImageChange} className="hidden" accept="image/*" />
                    </label>
                    <p className="text-[10px] text-slate-500 mt-1">Recommended size 400x300, max size 5MB.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Plates */}
                  <div>
                    <label className="block mb-1">Registration Plates (Unique)</label>
                    <input
                      type="text"
                      required
                      value={regNumber}
                      onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                      placeholder="MH-12-PQ-1234"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Name */}
                  <div>
                    <label className="block mb-1">Vehicle Name / Label</label>
                    <input
                      type="text"
                      required
                      value={vName}
                      onChange={(e) => setVName(e.target.value)}
                      placeholder="e.g. Mercedes Benz Cargo Truck"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Model */}
                  <div>
                    <label className="block mb-1">Vehicle Model Year</label>
                    <input
                      type="text"
                      required
                      value={vModel}
                      onChange={(e) => setVModel(e.target.value)}
                      placeholder="e.g. Cascadia 2024"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Type */}
                  <div>
                    <label className="block mb-1">Vehicle Type Category</label>
                    <select
                      value={vType}
                      onChange={(e) => setVType(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="Truck">Truck</option>
                      <option value="Van">Van</option>
                      <option value="Box Truck">Box Truck</option>
                      <option value="Flatbed">Flatbed</option>
                      <option value="Semi-Truck">Semi-Truck</option>
                      <option value="Refrigerated Truck">Refrigerated Truck</option>
                    </select>
                  </div>

                  {/* Max Capacity */}
                  <div>
                    <label className="block mb-1">Max Cargo Capacity (kg)</label>
                    <input
                      type="number"
                      required
                      value={vCapacity}
                      onChange={(e) => setVCapacity(e.target.value)}
                      placeholder="e.g. 15000"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Odometer */}
                  <div>
                    <label className="block mb-1">Current Odometer (km)</label>
                    <input
                      type="number"
                      required
                      value={vOdometer}
                      onChange={(e) => setVOdometer(e.target.value)}
                      placeholder="e.g. 120500"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Acquisition Cost */}
                  <div>
                    <label className="block mb-1">Acquisition Cost (INR)</label>
                    <input
                      type="number"
                      required
                      value={vAcquisition}
                      onChange={(e) => setVAcquisition(e.target.value)}
                      placeholder="e.g. 45000"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block mb-1">Operational Status</label>
                    <select
                      value={vStatus}
                      onChange={(e) => setVStatus(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="Available">Available</option>
                      <option value="On Trip">On Trip</option>
                      <option value="In Shop">In Shop</option>
                      <option value="Retired">Retired</option>
                    </select>
                  </div>

                  {/* Purchase Date */}
                  <div>
                    <label className="block mb-1">Purchase Acquisition Date</label>
                    <input
                      type="date"
                      required
                      value={vPurchaseDate}
                      onChange={(e) => setVPurchaseDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Insurance Expiry */}
                  <div>
                    <label className="block mb-1">Commercial Insurance Expiration</label>
                    <input
                      type="date"
                      required
                      value={vInsuranceExp}
                      onChange={(e) => setVInsuranceExp(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Fitness Expiry */}
                  <div>
                    <label className="block mb-1">Road Fitness Expiration</label>
                    <input
                      type="date"
                      required
                      value={vFitnessExp}
                      onChange={(e) => setVFitnessExp(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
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
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DETAIL MODAL */}
      <AnimatePresence>
        {isDetailModalOpen && selectedVehicle && (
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
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 p-6 md:p-8 shadow-2xl z-10 text-left"
            >
              <button 
                onClick={() => setIsDetailModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
              
              <div className="flex items-center space-x-3 mb-6">
                <div className="h-10 w-10 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center">
                  <Truck size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold font-outfit text-slate-900 dark:text-white leading-tight">{selectedVehicle.name}</h3>
                  <p className="text-xs text-slate-400">Registry Profile & Compliance Record</p>
                </div>
              </div>

              {selectedVehicle.imageUrl && (
                <div className="w-full h-44 rounded-xl overflow-hidden mb-6 border border-slate-200 dark:border-slate-800">
                  <img src={selectedVehicle.imageUrl} alt="Vehicle details" className="h-full w-full object-cover" />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <div className="p-3 bg-slate-50 dark:bg-slate-850 border border-slate-200/50 dark:border-slate-800/40 rounded-xl">
                  <p className="text-[10px] text-slate-400 uppercase">Registration Plate</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-1 uppercase">{selectedVehicle.registrationNumber}</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-850 border border-slate-200/50 dark:border-slate-800/40 rounded-xl">
                  <p className="text-[10px] text-slate-400 uppercase">Current Status</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-1 uppercase">{selectedVehicle.status}</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-850 border border-slate-200/50 dark:border-slate-800/40 rounded-xl">
                  <p className="text-[10px] text-slate-400 uppercase">Max Payload Capacity</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-1 uppercase">{selectedVehicle.capacity.toLocaleString()} kg</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-850 border border-slate-200/50 dark:border-slate-800/40 rounded-xl">
                  <p className="text-[10px] text-slate-400 uppercase">Current Mileage</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-1 uppercase">{selectedVehicle.currentOdometer.toLocaleString()} km</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-850 border border-slate-200/50 dark:border-slate-800/40 rounded-xl">
                  <p className="text-[10px] text-slate-400 uppercase">Insurance Expiration</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-1 uppercase">{new Date(selectedVehicle.insuranceExpiry).toLocaleDateString()}</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-850 border border-slate-200/50 dark:border-slate-800/40 rounded-xl">
                  <p className="text-[10px] text-slate-400 uppercase">Fitness Certification</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-1 uppercase">{new Date(selectedVehicle.fitnessExpiry).toLocaleDateString()}</p>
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

      {/* CONFIRM DELETE MODAL */}
      <AnimatePresence>
        {isDeleteModalOpen && selectedVehicle && (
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
              <h3 className="text-lg font-bold font-outfit text-slate-900 dark:text-white">Decommission Vehicle?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Are you sure you want to delete vehicle <strong>{selectedVehicle.name} ({selectedVehicle.registrationNumber})</strong>? This action will archive historical operations.
              </p>
              
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-850"
                >
                  Keep Active
                </button>
                <button
                  onClick={handleDelete}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold shadow"
                >
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Fleet;
