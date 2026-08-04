import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Truck, 
  Users, 
  Compass, 
  Wrench, 
  Coins, 
  TrendingUp, 
  RefreshCw, 
  AlertCircle,
  FileSpreadsheet,
  Activity
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line,
  Legend
} from 'recharts';
import api from '../services/api';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState(null);
  const [charts, setCharts] = useState(null);
  const [recentTrips, setRecentTrips] = useState([]);
  const [refreshSpin, setRefreshSpin] = useState(false);
  
  // Dashboard Filters
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState('All');
  const [tripStatusFilter, setTripStatusFilter] = useState('All');

  const fetchData = async () => {
    try {
      const [kpisRes, chartsRes, tripsRes] = await Promise.all([
        api.get('/analytics/kpis'),
        api.get('/analytics/charts'),
        api.get('/trips?limit=5')
      ]);

      if (kpisRes.data.success) setKpis(kpisRes.data.kpis);
      if (chartsRes.data.success) setCharts(chartsRes.data);
      if (tripsRes.data.success) setRecentTrips(tripsRes.data.trips);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update dashboard telemetry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Real-time Dashboard Refresh every 15 seconds
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleManualRefresh = async () => {
    setRefreshSpin(true);
    await fetchData();
    setRefreshSpin(false);
    toast.success('Dashboard metrics refreshed');
  };

  if (loading || !kpis || !charts) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="flex justify-between items-center mb-6">
          <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-48"></div>
          <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded w-32"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
          <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
        </div>
      </div>
    );
  }

  // Filter trip data based on dashboard dropdown selections
  const filteredTrips = recentTrips.filter(trip => {
    const matchesVehicleType = vehicleTypeFilter === 'All' || 
      (trip.vehicle && trip.vehicle.type === vehicleTypeFilter);
    const matchesTripStatus = tripStatusFilter === 'All' || 
      trip.status === tripStatusFilter;
    return matchesVehicleType && matchesTripStatus;
  });

  const kpiCards = [
    {
      title: 'Active Vehicles',
      value: kpis.vehicles.active,
      subText: `${kpis.vehicles.utilization}% utilization rate`,
      icon: Truck,
      color: 'from-amber-500/10 to-amber-500/20 text-amber-500 border-amber-500/20'
    },
    {
      title: 'Available Drivers',
      value: kpis.drivers.available,
      subText: `${kpis.drivers.onDuty} drivers active`,
      icon: Users,
      color: 'from-emerald-500/10 to-emerald-500/20 text-emerald-500 border-emerald-500/20'
    },
    {
      title: 'Active Trips',
      value: kpis.trips.active,
      subText: `${kpis.trips.pending} trips in draft`,
      icon: Compass,
      color: 'from-blue-500/10 to-blue-500/20 text-blue-500 border-blue-500/20'
    },
    {
      title: 'Monthly Operational Costs',
      value: `₹${kpis.costs.monthlyExpenses.toLocaleString()}`,
      subText: `₹${kpis.costs.fuelCost.toLocaleString()} fuel cost`,
      icon: Coins,
      color: 'from-brand-500/10 to-brand-500/20 text-brand-500 border-brand-500/20'
    }
  ];

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit text-slate-900 dark:text-white tracking-tight">Operations Telemetry</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 font-medium">Real-time indicators and fleet performance</p>
        </div>

        {/* Dashboard Filters & Refresh Button */}
        <div className="flex items-center space-x-3 self-end sm:self-auto">
          {/* Vehicle Type Filter */}
          <select 
            value={vehicleTypeFilter}
            onChange={(e) => setVehicleTypeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold focus:outline-none"
          >
            <option value="All">All Vehicle Types</option>
            <option value="Truck">Trucks</option>
            <option value="Van">Vans</option>
            <option value="Box Truck">Box Trucks</option>
            <option value="Semi-Truck">Semis</option>
          </select>

          {/* Refresh Action */}
          <button 
            onClick={handleManualRefresh}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-850 transition"
          >
            <RefreshCw size={14} className={refreshSpin ? 'animate-spin text-brand-500' : 'text-slate-400'} />
            <span className="hidden md:inline">Sync Data</span>
          </button>
        </div>
      </div>

      {/* KPI GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiCards.map((card, idx) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1, duration: 0.4 }}
            className={`p-6 rounded-2xl bg-gradient-to-br ${card.color} border shadow-sm flex items-center justify-between`}
          >
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{card.title}</span>
              <h2 className="text-2xl font-bold font-outfit text-slate-900 dark:text-white tracking-tight">{card.value}</h2>
              <p className="text-[10px] font-semibold text-slate-400">{card.subText}</p>
            </div>
            <div className="p-3 bg-white/40 dark:bg-slate-900/40 rounded-xl border border-white/20 dark:border-slate-800/50">
              <card.icon size={22} />
            </div>
          </motion.div>
        ))}
      </div>

      {/* CHARTS LAYER */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Expenses Chart */}
        <div className="lg:col-span-2 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-sm font-extrabold uppercase text-slate-500 tracking-wider">Expense Trend Breakdown (INR)</h3>
            <span className="text-xs text-brand-500 flex items-center space-x-1 font-bold">
              <TrendingUp size={14} />
              <span>Operational Expenditures</span>
            </span>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyExpenseData}>
                <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '8px', color: '#fff' }}
                  labelStyle={{ fontWeight: 'bold' }}
                />
                <Legend iconType="circle" />
                <Bar dataKey="Fuel" fill="#4f73ff" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Maintenance" fill="#ef4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Others" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Vehicle Status Pie Chart */}
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold uppercase text-slate-500 tracking-wider mb-6">Vehicle Status Allocation</h3>
            <div className="h-60 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '8px', color: '#fff' }}
                  />
                  <Pie
                    data={charts.vehicleStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {charts.vehicleStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute text-center">
                <p className="text-2xl font-bold font-outfit">{kpis.vehicles.total}</p>
                <p className="text-[10px] text-slate-500 font-semibold uppercase">Total Fleet</p>
              </div>
            </div>
          </div>
          {/* Status Legends */}
          <div className="grid grid-cols-2 gap-3 mt-4 text-xs font-semibold">
            {charts.vehicleStatusData.map(st => (
              <div key={st.name} className="flex items-center space-x-2 text-slate-600 dark:text-slate-400">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: st.color }}></span>
                <span>{st.name} ({st.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* LINE CHART & TABLE LAYER */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Utilization Trend Line Chart */}
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold uppercase text-slate-500 tracking-wider mb-6">Fleet Utilization Trend</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.utilizationTrend}>
                  <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} domain={[50, 100]} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '8px', color: '#fff' }}
                  />
                  <Line type="monotone" dataKey="Utilization" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 text-slate-500 dark:text-slate-400 text-xs flex items-center space-x-2 border border-slate-200 dark:border-slate-800/50 mt-4">
            <Activity className="text-brand-500" size={16} />
            <span>Telemetry target utilization standard is set at 85% efficiency.</span>
          </div>
        </div>

        {/* Recent Trips Table */}
        <div className="lg:col-span-2 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-sm font-extrabold uppercase text-slate-500 tracking-wider">Active Operations Timeline</h3>
              <div className="flex space-x-2">
                <select 
                  value={tripStatusFilter}
                  onChange={(e) => setTripStatusFilter(e.target.value)}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[10px] font-bold focus:outline-none"
                >
                  <option value="All">All Statuses</option>
                  <option value="Draft">Draft</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-semibold text-slate-600 dark:text-slate-350">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400">
                    <th className="py-2.5">Route</th>
                    <th className="py-2.5">Vehicle</th>
                    <th className="py-2.5">Driver</th>
                    <th className="py-2.5">Payload</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredTrips.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-slate-400">No active trips match the selected filters.</td>
                    </tr>
                  ) : (
                    filteredTrips.map((trip) => (
                      <tr key={trip._id} className="hover:bg-slate-50 dark:hover:bg-slate-900/20">
                        <td className="py-3">
                          <p className="font-bold text-slate-900 dark:text-white truncate">{trip.source} → {trip.destination}</p>
                          <span className="text-[10px] text-slate-400">{new Date(trip.tripDate).toLocaleDateString()}</span>
                        </td>
                        <td className="py-3 font-medium">{trip.vehicle?.name || 'Unassigned'}</td>
                        <td className="py-3 font-medium">{trip.driver?.name || 'Unassigned'}</td>
                        <td className="py-3 font-medium">{trip.cargoWeight} kg</td>
                        <td className="py-3">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            trip.status === 'Completed' ? 'bg-emerald-500/15 text-emerald-500' :
                            trip.status === 'Dispatched' ? 'bg-amber-500/15 text-amber-500' :
                            trip.status === 'Cancelled' ? 'bg-rose-500/15 text-rose-500' :
                            'bg-slate-500/15 text-slate-500'
                          }`}>
                            {trip.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
