import React, { useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, BarChart, Bar, ComposedChart,
} from 'recharts';
import { TrendingUp, DollarSign } from 'lucide-react';
import type { DailyMetric, WeeklyMetric, MonthlyMetric } from '@/hooks/useAnalyticsData';

interface RevenueChartsProps {
  dailyMetrics: DailyMetric[];
  weeklyMetrics: WeeklyMetric[];
  monthlyMetrics: MonthlyMetric[];
}

type Granularity = 'daily' | 'weekly' | 'monthly';

function formatCurrency(cents: number): string {
  if (cents >= 100000) return '$' + (cents / 100000).toFixed(1) + 'k';
  return '$' + (cents / 100).toFixed(0);
}

function formatLabel(key: string, gran: Granularity): string {
  if (gran === 'monthly') {
    const [y, m] = key.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[parseInt(m) - 1] + ' ' + y.slice(2);
  }
  const d = new Date(key + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const CustomTooltip = ({ active, payload, label, granularity }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0D0D0D] border border-[#3E2723] rounded-lg px-4 py-3 shadow-xl">
      <p className="text-[#D4C5A9] font-serif text-xs font-bold mb-2">
        {formatLabel(label, granularity)}
      </p>
      {payload.map((entry: any, idx: number) => (
        <div key={idx} className="flex items-center gap-2 text-xs font-serif">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-[#8B7355]">{entry.name}:</span>
          <span className="text-[#D4C5A9] font-bold">
            {entry.name === 'Orders' ? entry.value : '$' + (entry.value / 100).toFixed(2)}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function RevenueCharts({ dailyMetrics, weeklyMetrics, monthlyMetrics }: RevenueChartsProps) {
  const [granularity, setGranularity] = useState<Granularity>('daily');
  const [chartType, setChartType] = useState<'revenue' | 'aov'>('revenue');

  const getChartData = () => {
    switch (granularity) {
      case 'daily':
        return dailyMetrics.map(d => ({ key: d.date, revenue: d.revenue, orders: d.orders, aov: d.aov }));
      case 'weekly':
        return weeklyMetrics.map(d => ({ key: d.week, revenue: d.revenue, orders: d.orders, aov: d.aov }));
      case 'monthly':
        return monthlyMetrics.map(d => ({ key: d.month, revenue: d.revenue, orders: d.orders, aov: d.aov }));
    }
  };

  const chartData = getChartData();
  const totalRevenue = chartData.reduce((s, d) => s + d.revenue, 0);
  const totalOrders = chartData.reduce((s, d) => s + d.orders, 0);

  return (
    <div className="space-y-6">
      {/* Revenue Trend */}
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
              {chartType === 'revenue' ? <DollarSign size={20} className="text-[#C9A961]" /> : <TrendingUp size={20} className="text-emerald-400" />}
            </div>
            <div>
              <h3 className="text-white font-serif text-lg tracking-wide">
                {chartType === 'revenue' ? 'Revenue Trend' : 'Average Order Value'}
              </h3>
              <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">
                {chartType === 'revenue'
                  ? `$${(totalRevenue / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })} total · ${totalOrders} orders`
                  : `$${totalOrders > 0 ? ((totalRevenue / totalOrders) / 100).toFixed(2) : '0.00'} average`
                }
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Chart type toggle */}
            <div className="flex bg-[#0D0D0D] rounded-lg border border-[#3E2723]/50 p-0.5">
              {(['revenue', 'aov'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setChartType(type)}
                  className={`px-3 py-1.5 rounded-md font-serif text-[10px] tracking-wider uppercase transition-all ${
                    chartType === type
                      ? 'bg-[#C9A961]/20 text-[#C9A961] border border-[#C9A961]/30'
                      : 'text-[#5A4A3A] hover:text-[#8B7355] border border-transparent'
                  }`}
                >
                  {type === 'revenue' ? 'Revenue' : 'AOV'}
                </button>
              ))}
            </div>
            {/* Granularity toggle */}
            <div className="flex bg-[#0D0D0D] rounded-lg border border-[#3E2723]/50 p-0.5">
              {(['daily', 'weekly', 'monthly'] as const).map(g => (
                <button
                  key={g}
                  onClick={() => setGranularity(g)}
                  className={`px-3 py-1.5 rounded-md font-serif text-[10px] tracking-wider uppercase transition-all ${
                    granularity === g
                      ? 'bg-[#C9A961]/20 text-[#C9A961] border border-[#C9A961]/30'
                      : 'text-[#5A4A3A] hover:text-[#8B7355] border border-transparent'
                  }`}
                >
                  {g.charAt(0).toUpperCase() + g.slice(1, 3)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'revenue' ? (
              <ComposedChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C9A961" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#C9A961" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#3E2723" strokeOpacity={0.3} />
                <XAxis
                  dataKey="key"
                  tickFormatter={(v) => formatLabel(v, granularity)}
                  tick={{ fill: '#5A4A3A', fontSize: 10, fontFamily: 'serif' }}
                  axisLine={{ stroke: '#3E2723', strokeOpacity: 0.3 }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  yAxisId="revenue"
                  tickFormatter={formatCurrency}
                  tick={{ fill: '#5A4A3A', fontSize: 10, fontFamily: 'serif' }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                />
                <YAxis
                  yAxisId="orders"
                  orientation="right"
                  tick={{ fill: '#5A4A3A', fontSize: 10, fontFamily: 'serif' }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                />
                <Tooltip content={<CustomTooltip granularity={granularity} />} />
                <Area
                  yAxisId="revenue"
                  type="monotone"
                  dataKey="revenue"
                  stroke="#C9A961"
                  strokeWidth={2}
                  fill="url(#revenueGradient)"
                  name="Revenue"
                />
                <Bar
                  yAxisId="orders"
                  dataKey="orders"
                  fill="#C9A961"
                  fillOpacity={0.15}
                  radius={[2, 2, 0, 0]}
                  name="Orders"
                />
              </ComposedChart>
            ) : (
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="aovGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#3E2723" strokeOpacity={0.3} />
                <XAxis
                  dataKey="key"
                  tickFormatter={(v) => formatLabel(v, granularity)}
                  tick={{ fill: '#5A4A3A', fontSize: 10, fontFamily: 'serif' }}
                  axisLine={{ stroke: '#3E2723', strokeOpacity: 0.3 }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tickFormatter={formatCurrency}
                  tick={{ fill: '#5A4A3A', fontSize: 10, fontFamily: 'serif' }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                />
                <Tooltip content={<CustomTooltip granularity={granularity} />} />
                <Area
                  type="monotone"
                  dataKey="aov"
                  stroke="#34d399"
                  strokeWidth={2}
                  fill="url(#aovGradient)"
                  name="AOV"
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
