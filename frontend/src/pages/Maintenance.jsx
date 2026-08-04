import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Wrench, 
  Truck, 
  Calendar, 
  X, 
  CheckCircle,
  AlertTriangle,
  Clock,
  ExternalLink
} from 'lucide-react';
import { useSelector } from 'react-redux';
import api from '../services/api';
import toast from 'react-hot-toast';

const Maintenance = () => {
  const { user } = useSelector((state) => state.auth);
  
  // Checking permissions (Only Fleet Manager can schedule / complete service)
  const isManager = user?.role === 'Fleet Manager';

  // Data states
  const [logs, setLogs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filter States
  const [statusFilter, setStatusFilter] = useState('All');

  // Modal Control
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form Fields
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [serviceType, setServiceType] = useState('Routine Service');
  const [description, setDescription] = useState('');
  const [cost, setCost] = useState('');
  const [serviceCenter, setServiceCenter] = useState('');
  const [serviceDate, setServiceDate] = useState('');
  const [serviceStatus, setServiceStatus] = useState('Open');

  const fetchLogsAndVehicles = async () => {
    setLoading(true);
    try {
      const [logsRes, vehiclesRes] = await Promise.all([
        api.get('/maintenance', { params: { status: statusFilter } }),
        api.get('/vehicles?limit=all')
      ]);

      if (logsRes.data.success) {
        setLogs(logsRes.data.logs);
      }

      if (vehiclesRes.data.success) {
        // Can schedule maintenance on any vehicle that is not retired
        const activeVehicles = vehiclesRes.data.vehicles.filter(v => v.status !== 'Retired');
        setVehicles(activeVehicles);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load maintenance ledger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogsAndVehicles();
  }, [statusFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (Number(cost) < 0) {
      toast.error('Service cost must be a positive number');
      return;
    }

    try {
      const res = await api.post('/maintenance', {
        vehicleId: selectedVehicleId,
        serviceType,
        description,
        cost,
        serviceCenter,
        date: serviceDate,
        status: serviceStatus
      });

      if (res.data.success) {
        toast.success(serviceStatus === 'Open' ? 'Vehicle is now In Shop' : 'Service record saved');
        setIsModalOpen(false);
        fetchLogsAndVehicles();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule service');
    }
  };

  const handleComplete = async (id) => {
    try {
      const res = await api.patch(`/maintenance/${id}/complete`);
      if (res.data.success) {
        toast.success('Maintenance completed! Vehicle is now Available.');
        fetchLogsAndVehicles();
      }
    } catch (err) {
      toast.error('Failed to complete maintenance record');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit tracking-tight">Maintenance & Repairs</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 font-medium">Log scheduled diagnostic repairs, routine services, and track workshop costs</p>
        </div>

        {isManager && (
          <button 
            onClick={() => { setSelectedVehicleId(''); setIsModalOpen(true); }}
            className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow glow-brand transition duration-150"
          >
            <Plus size={16} />
            <span>Schedule Service</span>
          </button>
        )}
      </div>

      {/* FILTER & STATS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Filter and logs */}
        <div className="lg:col-span-8 space-y-4 text-left">
          
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm flex items-center justify-between">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Service Logs Ledger</span>
            <div className="flex items-center space-x-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold focus:outline-none"
              >
                <option value="All">All Records</option>
                <option value="Open">Open (In Shop)</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2].map(n => (
                <div key={n} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-xl animate-skeleton"></div>
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 rounded-2xl">
              <Wrench className="mx-auto text-slate-400 mb-4" size={48} />
              <h3 className="text-lg font-bold">No Service Records</h3>
              <p className="text-sm text-slate-400 mt-1">No maintenance histories matches the current query filter.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {logs.map((log) => (
                <motion.div
                  key={log._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 hover:border-brand-500/30 transition-all flex flex-col md:flex-row gap-5 items-start md:items-center justify-between shadow-sm"
                >
                  <div className="flex gap-4 items-start">
                    <div className="p-3 rounded-xl bg-rose-500/10 text-rose-500 shrink-0 border border-rose-500/20">
                      <Wrench size={18} />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2 flex-wrap">
                        <h4 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                          {log.serviceType}
                        </h4>
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                          log.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500 animate-pulse'
                        }`}>
                          {log.status === 'Completed' ? 'Completed' : 'In Workshop (Open)'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 font-semibold">
                        Vehicle: <strong className="text-slate-800 dark:text-white">{log.vehicle?.name || 'Retired'} ({log.vehicle?.registrationNumber || 'N/A'})</strong>
                      </p>
                      <p className="text-[11px] text-slate-500 leading-normal max-w-lg font-medium">{log.description}</p>
                      <p className="text-[10px] text-slate-400 font-medium">Service Center: {log.serviceCenter} | Cost: ${log.cost.toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Complete Service Option */}
                  {log.status === 'Open' && isManager && (
                    <button
                      onClick={() => handleComplete(log._id)}
                      className="flex items-center space-x-1 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow shrink-0"
                    >
                      <CheckCircle size={12} />
                      <span>Release Vehicle</span>
                    </button>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Compliance check and stats */}
        <div className="lg:col-span-4 space-y-6 text-left">
          {/* Diagnostic Stats */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm space-y-4">
            <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">Workshop Occupancy</h3>
            
            {/* Counts */}
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/50 dark:border-slate-800/40">
              <div className="flex items-center space-x-2">
                <Truck className="text-slate-400" size={16} />
                <span className="text-xs font-bold">Vehicles In Shop</span>
              </div>
              <span className="text-sm font-extrabold font-outfit text-rose-500">
                {logs.filter(l => l.status === 'Open').length}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/50 dark:border-slate-800/40">
              <div className="flex items-center space-x-2">
                <Clock className="text-slate-400" size={16} />
                <span className="text-xs font-bold">Total Service Costs</span>
              </div>
              <span className="text-sm font-extrabold font-outfit text-slate-900 dark:text-white">
                ${logs.reduce((acc, log) => acc + log.cost, 0).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Compliance Reminder widget */}
          <div className="p-5 rounded-2xl border border-amber-500/20 bg-amber-500/5 text-amber-500 shadow-sm space-y-3">
            <div className="flex items-center space-x-2">
              <AlertTriangle size={18} />
              <h3 className="text-sm font-extrabold font-outfit">Operations Compliance</h3>
            </div>
            <p className="text-[11px] leading-relaxed font-semibold">
              Vehicles flagged as "In Shop" are automatically blocked from logistics trip allocations. Ensure diagnostics reports are logged before releasing vehicles.
            </p>
          </div>
        </div>
      </div>

      {/* CREATE LOG MODAL */}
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
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 p-6 md:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto"
            >
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
              
              <h2 className="text-xl font-bold font-outfit mb-6 text-slate-900 dark:text-white">Schedule Vehicle Maintenance</h2>

              <form onSubmit={handleSubmit} className="space-y-4 text-left text-xs font-semibold text-slate-600 dark:text-slate-350">
                {/* Vehicle Selection */}
                <div>
                  <label className="block mb-1">Select Target Fleet Vehicle</label>
                  <select
                    required
                    value={selectedVehicleId}
                    onChange={(e) => setSelectedVehicleId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value="">Select Vehicle</option>
                    {vehicles.map(v => (
                      <option key={v._id} value={v._id}>
                        {v.name} ({v.registrationNumber}) - Status: {v.status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Service Type */}
                  <div>
                    <label className="block mb-1">Maintenance Type</label>
                    <select
                      value={serviceType}
                      onChange={(e) => setServiceType(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="Routine Service">Routine Service</option>
                      <option value="Repair">Repair</option>
                      <option value="Inspection">Inspection</option>
                      <option value="Bodywork">Bodywork</option>
                      <option value="Tire Change">Tire Change</option>
                      <option value="Engine Diagnostic">Engine Diagnostic</option>
                    </select>
                  </div>

                  {/* Cost */}
                  <div>
                    <label className="block mb-1">Service Cost (USD)</label>
                    <input
                      type="number"
                      required
                      value={cost}
                      onChange={(e) => setCost(e.target.value)}
                      placeholder="e.g. 450"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Service Center */}
                  <div>
                    <label className="block mb-1">Workshop / Service Center</label>
                    <input
                      type="text"
                      required
                      value={serviceCenter}
                      onChange={(e) => setServiceCenter(e.target.value)}
                      placeholder="e.g. PepBoys #12"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Date */}
                  <div>
                    <label className="block mb-1">Service Date</label>
                    <input
                      type="date"
                      required
                      value={serviceDate}
                      onChange={(e) => setServiceDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block mb-1">Diagnostics / Description Details</label>
                  <textarea
                    required
                    rows="3"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Enter diagnostic warning detail, parts changed or service actions..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                {/* Status */}
                <div>
                  <label className="block mb-1">Service Status</label>
                  <select
                    value={serviceStatus}
                    onChange={(e) => setServiceStatus(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value="Open">Open (Locks vehicle status as "In Shop" immediately)</option>
                    <option value="Completed">Completed (Logs historical reference, vehicle remains Available)</option>
                  </select>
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
                    Schedule Service
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Maintenance;
