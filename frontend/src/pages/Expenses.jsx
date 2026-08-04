import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Coins, 
  Fuel, 
  Calculator, 
  Calendar, 
  Search, 
  X, 
  DollarSign, 
  ChevronRight,
  TrendingUp
} from 'lucide-react';
import { useSelector } from 'react-redux';
import api from '../services/api';
import toast from 'react-hot-toast';

const Expenses = () => {
  const { user } = useSelector((state) => state.auth);
  
  // Checking permissions (Fleet Manager and Financial Analyst have mutating access)
  const isAuthorized = user?.role === 'Fleet Manager' || user?.role === 'Financial Analyst';

  // State Management
  const [activeTab, setActiveTab] = useState('fuel'); // 'fuel' | 'expenses' | 'calculator'
  const [vehicles, setVehicles] = useState([]);
  const [fuelLogs, setFuelLogs] = useState([]);
  const [expenseLogs, setExpenseLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form Modals
  const [isFuelModalOpen, setIsFuelModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);

  // Calculator State
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [calculatedCosts, setCalculatedCosts] = useState(null);
  const [calcLoading, setCalcLoading] = useState(false);

  // Fuel Form Fields
  const [fuelVehicleId, setFuelVehicleId] = useState('');
  const [fuelQty, setFuelQty] = useState('');
  const [fuelCost, setFuelCost] = useState('');
  const [fuelDate, setFuelDate] = useState('');
  const [fuelOdometer, setFuelOdometer] = useState('');

  // Expense Form Fields
  const [expVehicleId, setExpVehicleId] = useState('');
  const [expType, setExpType] = useState('Toll');
  const [expCost, setExpCost] = useState('');
  const [expDate, setExpDate] = useState('');
  const [expDesc, setExpDesc] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const [fuelRes, expenseRes, vehiclesRes] = await Promise.all([
        api.get('/fuel'),
        api.get('/expenses'),
        api.get('/vehicles?limit=all')
      ]);

      if (fuelRes.data.success) setFuelLogs(fuelRes.data.logs);
      if (expenseRes.data.success) setExpenseLogs(expenseRes.data.expenses);
      if (vehiclesRes.data.success) {
        setVehicles(vehiclesRes.data.vehicles);
        // Select first vehicle as default for calculator
        if (vehiclesRes.data.vehicles.length > 0 && !selectedVehicleId) {
          setSelectedVehicleId(vehiclesRes.data.vehicles[0]._id);
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load financial entries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // Fetch Operational Cost for specific vehicle when selected
  useEffect(() => {
    const fetchVehicleCosts = async () => {
      if (!selectedVehicleId) return;
      setCalcLoading(true);
      try {
        const res = await api.get(`/expenses/operational-cost/${selectedVehicleId}`);
        if (res.data.success) {
          setCalculatedCosts(res.data.costs);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setCalcLoading(false);
      }
    };
    fetchVehicleCosts();
  }, [selectedVehicleId, fuelLogs, expenseLogs]);

  const handleFuelSubmit = async (e) => {
    e.preventDefault();
    if (Number(fuelQty) <= 0 || Number(fuelCost) <= 0 || Number(fuelOdometer) <= 0) {
      toast.error('Values must be positive numbers');
      return;
    }

    try {
      const res = await api.post('/fuel', {
        vehicleId: fuelVehicleId,
        fuelQuantity: fuelQty,
        fuelCost,
        date: fuelDate,
        mileage: fuelOdometer
      });

      if (res.data.success) {
        toast.success('Fuel log successfully added');
        setIsFuelModalOpen(false);
        fetchLogs();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit fuel log');
    }
  };

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    if (Number(expCost) <= 0) {
      toast.error('Cost must be a positive number');
      return;
    }

    try {
      const res = await api.post('/expenses', {
        vehicleId: expVehicleId,
        type: expType,
        cost: expCost,
        date: expDate,
        description: expDesc
      });

      if (res.data.success) {
        toast.success('Expense log successfully logged');
        setIsExpenseModalOpen(false);
        fetchLogs();
      }
    } catch (err) {
      toast.error('Failed to log expense entry');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit tracking-tight">Ledgers & Costs</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 font-medium">Record fuel purchases, miscellaneous route expenses, and audit vehicle operational costs</p>
        </div>

        {isAuthorized && (
          <div className="flex space-x-2">
            <button 
              onClick={() => { setFuelVehicleId(''); setFuelQty(''); setFuelCost(''); setFuelDate(''); setFuelOdometer(''); setIsFuelModalOpen(true); }}
              className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow glow-brand transition"
            >
              <Fuel size={14} />
              <span>Log Fuel Refill</span>
            </button>
            <button 
              onClick={() => { setExpVehicleId(''); setExpCost(''); setExpDate(''); setExpDesc(''); setIsExpenseModalOpen(true); }}
              className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-bold shadow border border-slate-700 transition"
            >
              <Coins size={14} />
              <span>Log General Expense</span>
            </button>
          </div>
        )}
      </div>

      {/* TAB SELECTOR */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex space-x-6 text-sm font-bold text-slate-400">
        <button 
          onClick={() => setActiveTab('fuel')}
          className={`pb-2.5 px-1 border-b-2 transition ${activeTab === 'fuel' ? 'border-brand-500 text-brand-500 font-extrabold' : 'border-transparent hover:text-slate-900 dark:hover:text-white'}`}
        >
          Fuel Refill Logs
        </button>
        <button 
          onClick={() => setActiveTab('expenses')}
          className={`pb-2.5 px-1 border-b-2 transition ${activeTab === 'expenses' ? 'border-brand-500 text-brand-500 font-extrabold' : 'border-transparent hover:text-slate-900 dark:hover:text-white'}`}
        >
          General Expenses
        </button>
        <button 
          onClick={() => setActiveTab('calculator')}
          className={`pb-2.5 px-1 border-b-2 transition ${activeTab === 'calculator' ? 'border-brand-500 text-brand-500 font-extrabold' : 'border-transparent hover:text-slate-900 dark:hover:text-white'}`}
        >
          Operational Cost Calculator
        </button>
      </div>

      {/* TABS CONTENT */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map(n => (
            <div key={n} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-xl animate-skeleton"></div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          
          {/* TAB 1: FUEL REFILLS */}
          {activeTab === 'fuel' && (
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm overflow-hidden text-left">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-semibold text-slate-600 dark:text-slate-350">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400">
                      <th className="py-2.5">Vehicle</th>
                      <th className="py-2.5">Date</th>
                      <th className="py-2.5">Fuel Quantity</th>
                      <th className="py-2.5">Fuel Cost (USD)</th>
                      <th className="py-2.5">Mileage Odometer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {fuelLogs.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-slate-400">No fuel refuels recorded.</td>
                      </tr>
                    ) : (
                      fuelLogs.map((log) => (
                        <tr key={log._id} className="hover:bg-slate-50 dark:hover:bg-slate-900/20">
                          <td className="py-3 font-bold text-slate-900 dark:text-white">{log.vehicle?.name || 'Retired'} ({log.vehicle?.registrationNumber || 'N/A'})</td>
                          <td className="py-3 font-medium">{new Date(log.date).toLocaleDateString()}</td>
                          <td className="py-3 font-medium">{log.fuelQuantity} Liters</td>
                          <td className="py-3 font-bold text-slate-900 dark:text-white">₹{log.fuelCost.toLocaleString()}</td>
                          <td className="py-3 font-medium">{log.mileage.toLocaleString()} km</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: GENERAL EXPENSES */}
          {activeTab === 'expenses' && (
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm overflow-hidden text-left">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-semibold text-slate-600 dark:text-slate-350">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400">
                      <th className="py-2.5">Vehicle</th>
                      <th className="py-2.5">Date</th>
                      <th className="py-2.5">Type</th>
                      <th className="py-2.5">Description</th>
                      <th className="py-2.5">Cost (USD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {expenseLogs.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-slate-400">No miscellaneous expense items recorded.</td>
                      </tr>
                    ) : (
                      expenseLogs.map((log) => (
                        <tr key={log._id} className="hover:bg-slate-50 dark:hover:bg-slate-900/20">
                          <td className="py-3 font-bold text-slate-900 dark:text-white">{log.vehicle?.name || 'Retired'} ({log.vehicle?.registrationNumber || 'N/A'})</td>
                          <td className="py-3 font-medium">{new Date(log.date).toLocaleDateString()}</td>
                          <td className="py-3">
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-500/10 text-brand-400 border border-brand-500/20 uppercase">
                              {log.type}
                            </span>
                          </td>
                          <td className="py-3 font-medium max-w-xs truncate">{log.description || 'No description'}</td>
                          <td className="py-3 font-bold text-slate-900 dark:text-white">₹{log.cost.toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: OPERATIONAL CALCULATOR */}
          {activeTab === 'calculator' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
              {/* Selector */}
              <div className="lg:col-span-4 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm space-y-4">
                <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">Select Transport Unit</h3>
                <div>
                  <label className="block mb-1 text-xs text-slate-400 font-semibold">Target Vehicle</label>
                  <select
                    value={selectedVehicleId}
                    onChange={(e) => setSelectedVehicleId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold focus:outline-none"
                  >
                    {vehicles.map(v => (
                      <option key={v._id} value={v._id}>
                        {v.name} ({v.registrationNumber})
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-[10px] text-slate-500 leading-normal font-semibold">
                  This calculator dynamically aggregates fuel refill records, workshop maintenance costs, and road toll expenses to provide total operational cost figures.
                </p>
              </div>

              {/* Calculator Panel Detail */}
              <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm relative min-h-[300px]">
                {calcLoading ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/20 dark:bg-slate-900/20 backdrop-blur-xs">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-500 border-t-transparent"></div>
                  </div>
                ) : calculatedCosts && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-850">
                      <div>
                        <h4 className="text-base font-extrabold font-outfit text-slate-900 dark:text-white">
                          {vehicles.find(v => v._id === selectedVehicleId)?.name}
                        </h4>
                        <p className="text-[10px] text-slate-500 font-semibold uppercase mt-0.5">
                          Operational Cost Breakdown
                        </p>
                      </div>
                      <span className="text-xs font-bold text-slate-400">Plates: {vehicles.find(v => v._id === selectedVehicleId)?.registrationNumber}</span>
                    </div>

                    {/* Progress indicators */}
                    <div className="space-y-4">
                      {/* Fuel costs */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>Fuel Refills</span>
                          <span className="font-bold text-slate-900 dark:text-white">₹{calculatedCosts.fuel.toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div 
                            className="bg-brand-500 h-full transition-all duration-500" 
                            style={{ width: `${calculatedCosts.total > 0 ? (calculatedCosts.fuel / calculatedCosts.total) * 100 : 0}%` }}
                          />
                        </div>
                      </div>

                      {/* Maintenance costs */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>Workshop Repairs & Maintenance</span>
                          <span className="font-bold text-slate-900 dark:text-white">₹{calculatedCosts.maintenance.toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div 
                            className="bg-rose-500 h-full transition-all duration-500" 
                            style={{ width: `${calculatedCosts.total > 0 ? (calculatedCosts.maintenance / calculatedCosts.total) * 100 : 0}%` }}
                          />
                        </div>
                      </div>

                      {/* Other costs */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>Tolls, Insurance & Others</span>
                          <span className="font-bold text-slate-900 dark:text-white">₹{calculatedCosts.expenses.toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div 
                            className="bg-amber-500 h-full transition-all duration-500" 
                            style={{ width: `${calculatedCosts.total > 0 ? (calculatedCosts.expenses / calculatedCosts.total) * 100 : 0}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Total Summary */}
                    <div className="p-4 bg-brand-500/5 dark:bg-brand-500/10 border border-brand-500/20 rounded-xl flex items-center justify-between mt-6">
                      <div className="flex items-center space-x-2">
                        <Calculator className="text-brand-500" size={18} />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-350">Total Accumulated Cost:</span>
                      </div>
                      <span className="text-lg font-bold font-outfit text-brand-500">
                        ₹{calculatedCosts.total.toLocaleString()}
                      </span>
                    </div>

                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      )}

      {/* FUEL LOG MODAL */}
      <AnimatePresence>
        {isFuelModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFuelModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 p-6 shadow-2xl z-10 text-left"
            >
              <button onClick={() => setIsFuelModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white"><X size={18} /></button>
              <h2 className="text-lg font-bold font-outfit mb-6 text-slate-900 dark:text-white">Record Fuel Refill</h2>

              <form onSubmit={handleFuelSubmit} className="space-y-4 text-xs font-semibold text-slate-650 dark:text-slate-350">
                <div>
                  <label className="block mb-1">Select Vehicle</label>
                  <select
                    required
                    value={fuelVehicleId}
                    onChange={(e) => setFuelVehicleId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value="">Select Vehicle</option>
                    {vehicles.filter(v => v.status !== 'Retired').map(v => (
                      <option key={v._id} value={v._id}>{v.name} ({v.registrationNumber})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block mb-1">Fuel Quantity (Liters)</label>
                    <input
                      type="number"
                      required
                      value={fuelQty}
                      onChange={(e) => setFuelQty(e.target.value)}
                      placeholder="Liters"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block mb-1">Total Fuel Cost (USD)</label>
                    <input
                      type="number"
                      required
                      value={fuelCost}
                      onChange={(e) => setFuelCost(e.target.value)}
                      placeholder="Total USD"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block mb-1">Mileage / Odometer (km)</label>
                    <input
                      type="number"
                      required
                      value={fuelOdometer}
                      onChange={(e) => setFuelOdometer(e.target.value)}
                      placeholder="km Reading"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block mb-1">Refuel Date</label>
                    <input
                      type="date"
                      required
                      value={fuelDate}
                      onChange={(e) => setFuelDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button type="button" onClick={() => setIsFuelModalOpen(false)} className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-850">Cancel</button>
                  <button type="submit" className="px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow">Save Log</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EXPENSE LOG MODAL */}
      <AnimatePresence>
        {isExpenseModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsExpenseModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 p-6 shadow-2xl z-10 text-left"
            >
              <button onClick={() => setIsExpenseModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white"><X size={18} /></button>
              <h2 className="text-lg font-bold font-outfit mb-6 text-slate-900 dark:text-white">Log Miscellaneous Expense</h2>

              <form onSubmit={handleExpenseSubmit} className="space-y-4 text-xs font-semibold text-slate-650 dark:text-slate-350">
                <div>
                  <label className="block mb-1">Select Vehicle</label>
                  <select
                    required
                    value={expVehicleId}
                    onChange={(e) => setExpVehicleId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value="">Select Vehicle</option>
                    {vehicles.filter(v => v.status !== 'Retired').map(v => (
                      <option key={v._id} value={v._id}>{v.name} ({v.registrationNumber})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block mb-1">Expense Type</label>
                    <select
                      value={expType}
                      onChange={(e) => setExpType(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="Toll">Toll Fee</option>
                      <option value="Insurance">Insurance Policy</option>
                      <option value="Repair">Repair Expense</option>
                      <option value="Service">Routine Service</option>
                      <option value="Other">Other Miscellaneous</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1">Expense Cost (USD)</label>
                    <input
                      type="number"
                      required
                      value={expCost}
                      onChange={(e) => setExpCost(e.target.value)}
                      placeholder="Total USD"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block mb-1">Expense Date</label>
                    <input
                      type="date"
                      required
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block mb-1">Expense Description</label>
                  <textarea
                    required
                    rows="3"
                    value={expDesc}
                    onChange={(e) => setExpDesc(e.target.value)}
                    placeholder="Enter description, purpose or details..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button type="button" onClick={() => setIsExpenseModalOpen(false)} className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-850">Cancel</button>
                  <button type="submit" className="px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow">Save Log</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Expenses;
