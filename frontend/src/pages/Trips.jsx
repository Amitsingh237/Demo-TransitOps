import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Search, 
  MapPin, 
  Calendar, 
  Compass, 
  Truck, 
  User, 
  AlertTriangle,
  Play,
  CheckCircle,
  XCircle,
  X,
  Scale,
  IndianRupee
} from 'lucide-react';
import { useSelector } from 'react-redux';
import api from '../services/api';
import toast from 'react-hot-toast';

const Trips = () => {
  const { user } = useSelector((state) => state.auth);
  
  // Checking permissions (Dispatcher and Fleet Manager can dispatch/create)
  const isAuthorized = user?.role === 'Fleet Manager' || user?.role === 'Dispatcher';

  // Data lists
  const [trips, setTrips] = useState([]);
  const [availableVehicles, setAvailableVehicles] = useState([]);
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modal Control
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState(null);

  // Form Fields
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [cargoWeight, setCargoWeight] = useState('');
  const [distance, setDistance] = useState('');
  const [expectedRevenue, setExpectedRevenue] = useState('');
  const [tripDate, setTripDate] = useState('');
  const [tripStatus, setTripStatus] = useState('Draft');

  // Interactive Capacity Check warning
  const [capacityWarning, setCapacityWarning] = useState('');

  const fetchTripsAndResources = async () => {
    setLoading(true);
    try {
      const [tripsRes, vehiclesRes, driversRes] = await Promise.all([
        api.get('/trips', { params: { search, status: statusFilter, limit: 'all' } }),
        api.get('/vehicles?limit=all'),
        api.get('/drivers?limit=all')
      ]);

      if (tripsRes.data.success) {
        setTrips(tripsRes.data.trips);
      }

      // Filter Available resources for the dispatching form dropdown
      if (vehiclesRes.data.success) {
        // Show Available vehicles (and currently selected vehicle if editing)
        const av = vehiclesRes.data.vehicles.filter(v => v.status === 'Available');
        setAvailableVehicles(av);
      }

      if (driversRes.data.success) {
        // Show Available drivers who are not suspended and license is valid
        const currentDate = new Date();
        const ad = driversRes.data.drivers.filter(d => 
          d.status === 'Available' && 
          new Date(d.licenseExpiry) > currentDate
        );
        setAvailableDrivers(ad);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load operations logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTripsAndResources();
  }, [search, statusFilter]);

  // Live Capacity warning checking
  useEffect(() => {
    if (selectedVehicleId && cargoWeight) {
      const targetVehicle = availableVehicles.find(v => v._id === selectedVehicleId);
      if (targetVehicle && Number(cargoWeight) > targetVehicle.capacity) {
        setCapacityWarning(`Payload (${cargoWeight} kg) exceeds vehicle's limit (${targetVehicle.capacity} kg)!`);
      } else {
        setCapacityWarning('');
      }
    } else {
      setCapacityWarning('');
    }
  }, [selectedVehicleId, cargoWeight, availableVehicles]);

  const handleOpenAddModal = () => {
    setSource('');
    setDestination('');
    setSelectedVehicleId('');
    setSelectedDriverId('');
    setCargoWeight('');
    setDistance('');
    setExpectedRevenue('');
    setTripDate('');
    setTripStatus('Draft');
    setCapacityWarning('');
    setIsModalOpen(true);
  };

  const handleCreateTrip = async (e) => {
    e.preventDefault();

    if (capacityWarning) {
      toast.error('Cannot dispatch: payload capacity exceeded');
      return;
    }

    try {
      const res = await api.post('/trips', {
        source,
        destination,
        vehicleId: selectedVehicleId,
        driverId: selectedDriverId,
        cargoWeight,
        distance,
        expectedRevenue,
        tripDate,
        status: tripStatus
      });

      if (res.data.success) {
        toast.success(tripStatus === 'Dispatched' ? 'Trip Dispatched Successfully!' : 'Trip Draft Saved');
        setIsModalOpen(false);
        fetchTripsAndResources();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Dispatch creation failed');
    }
  };

  const handleDispatch = async (id) => {
    try {
      const res = await api.patch(`/trips/${id}/dispatch`);
      if (res.data.success) {
        toast.success('Trip active & vehicle dispatched!');
        fetchTripsAndResources();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to dispatch');
    }
  };

  const handleComplete = async (id) => {
    try {
      const res = await api.patch(`/trips/${id}/complete`);
      if (res.data.success) {
        toast.success('Trip marked as completed!');
        fetchTripsAndResources();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete trip');
    }
  };

  const handleCancel = async (id) => {
    try {
      const res = await api.patch(`/trips/${id}/cancel`);
      if (res.data.success) {
        toast.success('Trip cancellation recorded');
        fetchTripsAndResources();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit tracking-tight">Trip Dispatcher</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 font-medium">Allocate available units, define route parameters, and track active operations</p>
        </div>

        {isAuthorized && (
          <button 
            onClick={handleOpenAddModal}
            className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow glow-brand transition duration-150"
          >
            <Plus size={16} />
            <span>Create Dispatch</span>
          </button>
        )}
      </div>

      {/* FILTER & SEARCH */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Search routing routes, drivers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/50 focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-xs transition"
          />
        </div>

        {/* Filter Status */}
        <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
          <span className="text-xs text-slate-400 font-semibold">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold focus:outline-none"
          >
            <option value="All">All Operations</option>
            <option value="Draft">Draft</option>
            <option value="Dispatched">Dispatched</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* TRIPS LIST */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(n => (
            <div key={n} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-skeleton"></div>
          ))}
        </div>
      ) : trips.length === 0 ? (
        <div className="p-12 text-center border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 rounded-2xl">
          <Compass className="mx-auto text-slate-400 mb-4" size={48} />
          <h3 className="text-lg font-bold">No Operations Found</h3>
          <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">No trips recorded. Click "Create Dispatch" to schedule payload transits.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {trips.map((t) => (
            <motion.div
              key={t._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 hover:border-brand-500/30 transition-all flex flex-col lg:flex-row gap-5 items-stretch lg:items-center justify-between shadow-sm text-left"
            >
              {/* Left Route and Date info */}
              <div className="space-y-3 flex-1">
                <div className="flex items-center space-x-3 flex-wrap">
                  <div className="flex items-center space-x-1.5 font-outfit text-base font-extrabold text-slate-900 dark:text-white">
                    <MapPin size={16} className="text-brand-500" />
                    <span>{t.source}</span>
                    <span className="text-slate-400 font-medium">→</span>
                    <span>{t.destination}</span>
                  </div>
                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                    t.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                    t.status === 'Dispatched' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                    t.status === 'Cancelled' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' :
                    'bg-slate-500/10 text-slate-500 border-slate-700/60'
                  }`}>
                    {t.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <div className="flex items-center space-x-1.5">
                    <Truck size={14} className="text-slate-400" />
                    <span>Vehicle: <strong className="text-slate-800 dark:text-white">{t.vehicle?.name || 'Retired'}</strong></span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <User size={14} className="text-slate-400" />
                    <span>Driver: <strong className="text-slate-800 dark:text-white">{t.driver?.name || 'N/A'}</strong></span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Scale size={14} className="text-slate-400" />
                    <span>Cargo Weight: <strong className="text-slate-800 dark:text-white">{t.cargoWeight.toLocaleString()} kg</strong></span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Calendar size={14} className="text-slate-400" />
                    <span>Schedule Date: <strong className="text-slate-800 dark:text-white">{new Date(t.tripDate).toLocaleDateString()}</strong></span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-between lg:justify-end gap-4 border-t border-slate-100 dark:border-slate-800 lg:border-none pt-3 lg:pt-0 shrink-0">
                <div className="text-xs font-semibold text-slate-400">
                  <p>Dist: {t.distance} km</p>
                  <p className="text-slate-900 dark:text-white font-bold mt-0.5">Rev: ₹{t.expectedRevenue.toLocaleString()}</p>
                </div>
                
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={() => { setSelectedTrip(t); setIsTimelineOpen(true); }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold hover:bg-slate-100 hover:text-brand-500 transition"
                  >
                    View Status Timeline
                  </button>

                  {isAuthorized && (
                    <>
                      {t.status === 'Draft' && (
                        <button
                          onClick={() => handleDispatch(t._id)}
                          className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow"
                        >
                          <Play size={12} className="fill-white" />
                          <span>Dispatch</span>
                        </button>
                      )}
                      
                      {t.status === 'Dispatched' && (
                        <button
                          onClick={() => handleComplete(t._id)}
                          className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow animate-pulse"
                        >
                          <CheckCircle size={12} />
                          <span>Complete</span>
                        </button>
                      )}
                      
                      {(t.status === 'Draft' || t.status === 'Dispatched') && (
                        <button
                          onClick={() => handleCancel(t._id)}
                          className="p-1.5 rounded hover:bg-rose-500/10 text-rose-500"
                          title="Cancel Trip"
                        >
                          <XCircle size={18} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* CREATE DISPATCH MODAL */}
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
              <h2 className="text-xl font-bold font-outfit mb-6 text-slate-900 dark:text-white">Create Logistics Dispatch Route</h2>

              <form onSubmit={handleCreateTrip} className="space-y-5 text-left text-xs font-semibold text-slate-600 dark:text-slate-350">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Source */}
                  <div>
                    <label className="block mb-1">Source Terminal Location</label>
                    <input
                      type="text"
                      required
                      value={source}
                      onChange={(e) => setSource(e.target.value)}
                      placeholder="e.g. Houston Distribution Center"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Destination */}
                  <div>
                    <label className="block mb-1">Destination Depot</label>
                    <input
                      type="text"
                      required
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder="e.g. Austin Logistics Hub"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Vehicle selection */}
                  <div>
                    <label className="block mb-1">Allocate Available Vehicle</label>
                    <select
                      required
                      value={selectedVehicleId}
                      onChange={(e) => setSelectedVehicleId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="">Select Available Vehicle</option>
                      {availableVehicles.map(v => (
                        <option key={v._id} value={v._id}>
                          {v.name} ({v.registrationNumber}) - Cap: {v.capacity}kg
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Driver selection */}
                  <div>
                    <label className="block mb-1">Allocate Available Driver</label>
                    <select
                      required
                      value={selectedDriverId}
                      onChange={(e) => setSelectedDriverId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="">Select Available Driver</option>
                      {availableDrivers.map(d => (
                        <option key={d._id} value={d._id}>
                          {d.name} (License: {d.licenseCategory}) - Safety Score: {d.safetyScore}%
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Cargo Weight */}
                  <div>
                    <label className="block mb-1">Cargo Payload Weight (kg)</label>
                    <input
                      type="number"
                      required
                      value={cargoWeight}
                      onChange={(e) => setCargoWeight(e.target.value)}
                      placeholder="e.g. 1200"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                    {capacityWarning && (
                      <p className="text-[10px] text-rose-500 font-extrabold mt-1.5 flex items-center gap-0.5 animate-bounce">
                        <AlertTriangle size={10} />
                        <span>{capacityWarning}</span>
                      </p>
                    )}
                  </div>

                  {/* Distance */}
                  <div>
                    <label className="block mb-1">Route Distance (km)</label>
                    <input
                      type="number"
                      required
                      value={distance}
                      onChange={(e) => setDistance(e.target.value)}
                      placeholder="e.g. 350"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Expected Revenue */}
                  <div>
                    <label className="block mb-1">Expected Trip Revenue (INR)</label>
                    <div className="relative rounded-lg shadow-sm">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <IndianRupee size={14} />
                      </div>
                      <input
                        type="number"
                        required
                        value={expectedRevenue}
                        onChange={(e) => setExpectedRevenue(e.target.value)}
                        placeholder="e.g. 2400"
                        className="w-full pl-7 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Schedule Date */}
                  <div>
                    <label className="block mb-1">Planned Dispatch Date</label>
                    <input
                      type="date"
                      required
                      value={tripDate}
                      onChange={(e) => setTripDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Dispatch Mode status */}
                  <div>
                    <label className="block mb-1">Initial Status Configuration</label>
                    <select
                      value={tripStatus}
                      onChange={(e) => setTripStatus(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="Draft">Draft (Save only)</option>
                      <option value="Dispatched">Dispatched (Lock vehicle & driver instantly)</option>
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
                    Generate Dispatch
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* TIMELINE TIMELINE MODAL */}
      <AnimatePresence>
        {isTimelineOpen && selectedTrip && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsTimelineOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 p-6 md:p-8 shadow-2xl z-10 text-left"
            >
              <button 
                onClick={() => setIsTimelineOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
              
              <h3 className="text-lg font-bold font-outfit text-slate-900 dark:text-white mb-6">Operations Route Audit Timeline</h3>
              <p className="text-xs text-slate-400 mb-4">Route: <strong>{selectedTrip.source} → {selectedTrip.destination}</strong></p>

              {/* Timeline layout */}
              <div className="relative border-l border-slate-200 dark:border-slate-800 ml-3 pl-6 space-y-6">
                {(selectedTrip.timeline || []).map((step, idx) => (
                  <div key={idx} className="relative">
                    {/* Circle Dot */}
                    <span className="absolute -left-[31px] top-0.5 bg-brand-600 border-4 border-white dark:border-slate-900 rounded-full h-4.5 w-4.5"></span>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">{step.status}</p>
                      <p className="text-[10px] text-slate-500 mt-1">Updated by: {step.updatedBy || 'System'}</p>
                      <span className="text-[9px] text-slate-400 mt-0.5 block">{new Date(step.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button 
                  onClick={() => setIsTimelineOpen(false)}
                  className="px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow transition"
                >
                  Close Timeline
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Trips;
