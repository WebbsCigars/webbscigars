import React, { useState, useRef, useEffect } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { useAnalyticsData, PRESET_RANGES, DateRange } from '@/hooks/useAnalyticsData';
import KPICards from '@/components/admin/analytics/KPICards';
import RevenueCharts from '@/components/admin/analytics/RevenueCharts';
import CustomerCharts from '@/components/admin/analytics/CustomerCharts';
import TopProductsChart from '@/components/admin/analytics/TopProductsChart';
import GeoHeatmap from '@/components/admin/analytics/GeoHeatmap';
import CohortRetention from '@/components/admin/analytics/CohortRetention';
import {
  Loader2, RefreshCw, Calendar, ChevronDown, AlertCircle,
  Download, TrendingUp,
} from 'lucide-react';

export default function AdminAnalyticsPage() {
  const [dateRange, setDateRange] = useState<DateRange>(PRESET_RANGES[1]); // Last 30 Days
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const datePickerRef = useRef<HTMLDivElement>(null);

  const {
    kpis, dailyMetrics, weeklyMetrics, monthlyMetrics,
    customerAcquisition, topProducts, stateData,
    clvDistribution, cohortData,
    loading, error, refetch,
  } = useAnalyticsData(dateRange);

  // Close date picker on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (datePickerRef.current && !datePickerRef.current.contains(e.target as Node)) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handlePresetSelect = (preset: DateRange) => {
    setDateRange(preset);
    setShowDatePicker(false);
  };

  const handleCustomRange = () => {
    if (customStart && customEnd) {
      setDateRange({
        label: 'Custom',
        start: new Date(customStart),
        end: new Date(customEnd + 'T23:59:59'),
      });
      setShowDatePicker(false);
    }
  };

  const handleExportCSV = () => {
    // Export daily metrics as CSV
    const headers = ['Date', 'Revenue ($)', 'Orders', 'AOV ($)'];
    const rows = dailyMetrics.map(d => [
      d.date,
      (d.revenue / 100).toFixed(2),
      d.orders.toString(),
      (d.aov / 100).toFixed(2),
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${dateRange.label.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <AdminLayout title="Analytics" subtitle="Order & customer analytics">
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <Loader2 size={32} className="text-[#C9A961] animate-spin mx-auto mb-4" />
            <p className="text-[#8B7355] font-serif">Loading analytics data...</p>
            <p className="text-[#5A4A3A] font-serif text-xs mt-1">Crunching the numbers</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Analytics" subtitle="Comprehensive order & customer analytics">
      {/* Top Bar: Date Range + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        {/* Date Range Selector */}
        <div className="relative" ref={datePickerRef}>
          <button
            onClick={() => setShowDatePicker(!showDatePicker)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1A1A1A] border border-[#3E2723]/50 text-[#D4C5A9] hover:border-[#C9A961]/30 transition-all font-serif text-sm"
          >
            <Calendar size={16} className="text-[#C9A961]" />
            <span>{dateRange.label}</span>
            <span className="text-[#5A4A3A] text-xs">
              ({dateRange.start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {dateRange.end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })})
            </span>
            <ChevronDown size={14} className={`text-[#5A4A3A] transition-transform ${showDatePicker ? 'rotate-180' : ''}`} />
          </button>

          {showDatePicker && (
            <div className="absolute top-full left-0 mt-2 w-80 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl shadow-2xl z-50 overflow-hidden">
              {/* Preset Ranges */}
              <div className="p-3 border-b border-[#3E2723]/30">
                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.3em] uppercase mb-2 px-1">Quick Select</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {PRESET_RANGES.map(preset => (
                    <button
                      key={preset.label}
                      onClick={() => handlePresetSelect(preset)}
                      className={`px-3 py-2 rounded-lg font-serif text-xs tracking-wide transition-all text-left ${
                        dateRange.label === preset.label
                          ? 'bg-[#C9A961]/20 text-[#C9A961] border border-[#C9A961]/30'
                          : 'text-[#8B7355] hover:text-[#D4C5A9] hover:bg-[#0D0D0D] border border-transparent'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Range */}
              <div className="p-3">
                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.3em] uppercase mb-2 px-1">Custom Range</p>
                <div className="flex gap-2 mb-2">
                  <input
                    type="date"
                    value={customStart}
                    onChange={e => setCustomStart(e.target.value)}
                    className="flex-1 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C9A961]"
                  />
                  <input
                    type="date"
                    value={customEnd}
                    onChange={e => setCustomEnd(e.target.value)}
                    className="flex-1 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C9A961]"
                  />
                </div>
                <button
                  onClick={handleCustomRange}
                  disabled={!customStart || !customEnd}
                  className="w-full py-2 bg-[#C9A961]/20 text-[#C9A961] font-serif text-xs tracking-wider uppercase rounded-lg hover:bg-[#C9A961]/30 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  Apply Custom Range
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-wider transition-all"
          >
            <Download size={14} />
            Export CSV
          </button>
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-wider transition-all"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6 bg-red-900/20 border border-red-500/30 rounded-xl p-4 flex items-center gap-3">
          <AlertCircle size={18} className="text-red-400 flex-shrink-0" />
          <div>
            <p className="text-red-400 font-serif text-sm font-bold">Error loading analytics</p>
            <p className="text-red-400/70 font-serif text-xs">{error}</p>
          </div>
          <button
            onClick={() => refetch()}
            className="ml-auto px-3 py-1.5 rounded-lg bg-red-900/30 text-red-400 font-serif text-xs hover:bg-red-900/50 transition-all"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="mb-8">
        <KPICards kpis={kpis} />
      </div>

      {/* Revenue & AOV Charts */}
      <div className="mb-8">
        <RevenueCharts
          dailyMetrics={dailyMetrics}
          weeklyMetrics={weeklyMetrics}
          monthlyMetrics={monthlyMetrics}
        />
      </div>

      {/* Top Products + Customer Acquisition / CLV */}
      <div className="grid xl:grid-cols-2 gap-6 mb-8">
        <TopProductsChart topProducts={topProducts} />
        <div className="space-y-6">
          {/* Repeat Purchase Summary Card */}
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-lg bg-emerald-900/20 flex items-center justify-center">
                <TrendingUp size={18} className="text-emerald-400" />
              </div>
              <div>
                <h3 className="text-white font-serif text-base tracking-wide">Purchase Insights</h3>
                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider">Key customer behavior metrics</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                <p className="text-[#C9A961] font-serif text-2xl font-bold">{kpis.repeatRate.toFixed(1)}%</p>
                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase mt-1">Repeat Rate</p>
                <p className="text-[#8B7355] font-serif text-[10px] mt-1">
                  Customers who ordered more than once
                </p>
              </div>
              <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                <p className="text-emerald-400 font-serif text-2xl font-bold">
                  {kpis.totalCustomers > 0 ? (kpis.totalOrders / kpis.totalCustomers).toFixed(1) : '0'}
                </p>
                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase mt-1">Orders / Customer</p>
                <p className="text-[#8B7355] font-serif text-[10px] mt-1">
                  Average orders per unique customer
                </p>
              </div>
              <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                <p className="text-purple-400 font-serif text-2xl font-bold">
                  ${kpis.totalCustomers > 0 ? ((kpis.totalRevenue / kpis.totalCustomers) / 100).toFixed(2) : '0.00'}
                </p>
                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase mt-1">Rev / Customer</p>
                <p className="text-[#8B7355] font-serif text-[10px] mt-1">
                  Average revenue per customer
                </p>
              </div>
              <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                <p className="text-cyan-400 font-serif text-2xl font-bold">{kpis.newCustomers}</p>
                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase mt-1">New Customers</p>
                <p className="text-[#8B7355] font-serif text-[10px] mt-1">
                  First-time buyers in period
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Acquisition + CLV Distribution */}
      <div className="mb-8">
        <CustomerCharts
          customerAcquisition={customerAcquisition}
          clvDistribution={clvDistribution}
        />
      </div>

      {/* Geographic Heatmap */}
      <div className="mb-8">
        <GeoHeatmap stateData={stateData} />
      </div>

      {/* Cohort Retention */}
      <div className="mb-8">
        <CohortRetention cohortData={cohortData} />
      </div>

      {/* Footer note */}
      <div className="text-center py-4">
        <p className="text-[#3E2723] font-serif text-xs">
          Data refreshed at {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} · 
          Showing {dateRange.label.toLowerCase()} ({dateRange.start.toLocaleDateString()} – {dateRange.end.toLocaleDateString()})
        </p>
      </div>
    </AdminLayout>
  );
}
