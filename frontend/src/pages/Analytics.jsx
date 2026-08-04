import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  LineChart, 
  Line,
  AreaChart,
  Area
} from 'recharts';
import { 
  FileSpreadsheet, 
  FileText, 
  TrendingUp, 
  TrendingDown, 
  Coins, 
  Briefcase, 
  Download,
  AlertTriangle
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const Analytics = () => {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState(null);
  const [charts, setCharts] = useState(null);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const [kpisRes, chartsRes] = await Promise.all([
        api.get('/analytics/kpis'),
        api.get('/analytics/charts')
      ]);

      if (kpisRes.data.success) setKpis(kpisRes.data.kpis);
      if (chartsRes.data.success) setCharts(chartsRes.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load analytical databases');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  // CSV EXPORT UTILITY (Clientside)
  const handleExportCSV = () => {
    if (!charts || !charts.vehicleROI) return;
    
    // Define headers
    const headers = ['Vehicle Name', 'Plates', 'Fuel Cost (₹)', 'Maintenance Cost (₹)', 'Other Costs (₹)', 'Total Operating Cost (₹)', 'Generated Revenue (₹)', 'Net Profit/ROI (₹)'];
    
    // Map rows
    const rows = charts.vehicleROI.map(v => [
      `"${v.name}"`,
      v.regNumber,
      v.fuel,
      v.maintenance,
      v.others,
      v.totalCost,
      v.revenue,
      v.roi
    ]);
    
    // Join
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    // Trigger download
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `TransitOps_Fleet_ROI_Report_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('CSV Report exported successfully');
  };

  // PDF / PRINT REPORT UTILITY
  const handlePrintPDF = () => {
    window.print();
  };

  if (loading || !kpis || !charts) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded w-48 mb-6"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(n => (
            <div key={n} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
          ))}
        </div>
        <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
      </div>
    );
  }

  // Cost calculations
  const totalRev = kpis.financials.realizedRevenue;
  const totalCost = kpis.costs.total;
  const netProfit = kpis.financials.profit;
  const profitMargin = totalRev > 0 ? Math.round((netProfit / totalRev) * 100) : 0;

  return (
    <div className="space-y-6 print:p-0 print:m-0">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit tracking-tight">Reports & Analytics</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 font-medium">Evaluate financial performance, vehicle margins, and load efficiencies</p>
        </div>

        {/* Exports */}
        <div className="flex items-center space-x-2">
          <button 
            onClick={handleExportCSV}
            className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs font-bold transition shadow-sm"
          >
            <FileSpreadsheet size={14} className="text-emerald-500" />
            <span>Export CSV</span>
          </button>
          <button 
            onClick={handlePrintPDF}
            className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition shadow glow-brand"
          >
            <FileText size={14} />
            <span>Print / Export PDF</span>
          </button>
        </div>
      </div>

      {/* PRINT-ONLY BRANDING HEADER */}
      <div className="hidden print:block text-left mb-8 pb-4 border-b border-slate-300">
        <h1 className="text-3xl font-bold font-outfit text-slate-900">TransitOps Operations Audit Report</h1>
        <p className="text-xs text-slate-500 mt-1">Generated on: {new Date().toLocaleString()} | Security Class: Internal Audit</p>
      </div>

      {/* FINANCIAL OVERVIEW STATS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Realized Revenue */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm flex items-center justify-between text-left">
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Gross Revenue</p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white font-outfit mt-1.5">₹{totalRev.toLocaleString()}</h2>
            <p className="text-[10px] text-emerald-500 font-bold mt-1 flex items-center gap-0.5">
              <TrendingUp size={12} />
              <span>Realized logistics revenues</span>
            </p>
          </div>
          <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl">
            <TrendingUp size={20} />
          </div>
        </div>

        {/* Operating Costs */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm flex items-center justify-between text-left">
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Operating Costs</p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white font-outfit mt-1.5">₹{totalCost.toLocaleString()}</h2>
            <p className="text-[10px] text-rose-500 font-bold mt-1 flex items-center gap-0.5">
              <TrendingDown size={12} />
              <span>Fuel + Repairs + Expenses</span>
            </p>
          </div>
          <div className="p-3 bg-rose-500/10 text-rose-500 rounded-xl">
            <Coins size={20} />
          </div>
        </div>

        {/* Net Profit */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm flex items-center justify-between text-left">
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Net Profit</p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white font-outfit mt-1.5">₹{netProfit.toLocaleString()}</h2>
            <p className={`text-[10px] font-bold mt-1 flex items-center gap-0.5 ${netProfit >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {netProfit >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              <span>Operating Margin Profit</span>
            </p>
          </div>
          <div className="p-3 bg-brand-500/10 text-brand-500 rounded-xl">
            <Briefcase size={20} />
          </div>
        </div>

        {/* Margin % */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm flex items-center justify-between text-left">
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Profit Margin %</p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white font-outfit mt-1.5">{profitMargin}%</h2>
            <p className="text-[10px] text-slate-400 font-semibold mt-1">Gross margins ratio</p>
          </div>
          <div className="p-3 bg-violet-500/10 text-violet-500 rounded-xl">
            <TrendingUp size={20} />
          </div>
        </div>
      </div>

      {/* CHARTS GRAPH SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:hidden">
        {/* Fuel Efficiency vs. Load Capacity */}
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm text-left">
          <h3 className="text-sm font-extrabold uppercase text-slate-500 tracking-wider mb-6">Fleet ROI Performance</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.vehicleROI}>
                <XAxis dataKey="regNumber" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '8px', color: '#fff' }} />
                <Legend iconType="circle" />
                <Bar dataKey="revenue" name="Revenue generated (₹)" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="totalCost" name="Operating Cost (₹)" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Cost Vehicles */}
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm text-left">
          <h3 className="text-sm font-extrabold uppercase text-slate-500 tracking-wider mb-6">Top Cost Accumulating Vehicles (INR)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.topCostVehicles}>
                <XAxis dataKey="regNumber" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '8px', color: '#fff' }} />
                <Legend iconType="circle" />
                <Area type="monotone" dataKey="totalCost" name="Total Expense (₹)" stroke="#4f73ff" fill="#4f73ff" fillOpacity={0.1} strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ROI BREAKDOWN TABLE */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm text-left">
        <h3 className="text-sm font-extrabold uppercase text-slate-500 tracking-wider mb-6">Fleet Return-On-Investment (ROI) Table</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-semibold text-slate-600 dark:text-slate-350">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400">
                <th className="py-2.5">Vehicle</th>
                <th className="py-2.5">Plates</th>
                <th className="py-2.5">Fuel Cost</th>
                <th className="py-2.5">Maintenance</th>
                <th className="py-2.5">Tolls/Other</th>
                <th className="py-2.5">Total Cost</th>
                <th className="py-2.5">Revenue</th>
                <th className="py-2.5">Net Profit/ROI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {charts.vehicleROI.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/20">
                  <td className="py-3.5 font-bold text-slate-900 dark:text-white">{v.name}</td>
                  <td className="py-3.5 font-medium uppercase">{v.regNumber}</td>
                  <td className="py-3.5 font-medium">₹{v.fuel.toLocaleString()}</td>
                  <td className="py-3.5 font-medium">₹{v.maintenance.toLocaleString()}</td>
                  <td className="py-3.5 font-medium">₹{v.others.toLocaleString()}</td>
                  <td className="py-3.5 font-medium">₹{v.totalCost.toLocaleString()}</td>
                  <td className="py-3.5 font-medium text-emerald-500">₹{v.revenue.toLocaleString()}</td>
                  <td className={`py-3.5 font-bold ${v.roi >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    ₹{v.roi.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default Analytics;
