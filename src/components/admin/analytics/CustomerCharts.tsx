import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
} from 'recharts';
import { UserPlus, Wallet } from 'lucide-react';
import type { CustomerAcquisition, CLVBucket } from '@/hooks/useAnalyticsData';

interface CustomerChartsProps {
  customerAcquisition: CustomerAcquisition[];
  clvDistribution: CLVBucket[];
}

const AcqTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const d = new Date(label + 'T12:00:00');
  return (
    <div className="bg-[#0D0D0D] border border-[#3E2723] rounded-lg px-4 py-3 shadow-xl">
      <p className="text-[#D4C5A9] font-serif text-xs font-bold mb-2">
        {d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
      </p>
      {payload.map((entry: any, idx: number) => (
        <div key={idx} className="flex items-center gap-2 text-xs font-serif">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-[#8B7355]">{entry.name}:</span>
          <span className="text-[#D4C5A9] font-bold">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

const CLVTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  return (
    <div className="bg-[#0D0D0D] border border-[#3E2723] rounded-lg px-4 py-3 shadow-xl">
      <p className="text-[#D4C5A9] font-serif text-xs font-bold mb-1">{data.range}</p>
      <p className="text-[#8B7355] font-serif text-xs">
        <span className="text-[#C9A961] font-bold">{data.count}</span> customer{data.count !== 1 ? 's' : ''}
      </p>
    </div>
  );
};

export default function CustomerCharts({ customerAcquisition, clvDistribution }: CustomerChartsProps) {
  const totalNew = customerAcquisition.reduce((s, d) => s + d.newCustomers, 0);
  const avgCLV = clvDistribution.reduce((s, b) => s + b.count * ((b.min + b.max) / 2), 0) /
    Math.max(clvDistribution.reduce((s, b) => s + b.count, 0), 1);

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* Customer Acquisition */}
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-lg bg-purple-900/20 flex items-center justify-center">
            <UserPlus size={18} className="text-purple-400" />
          </div>
          <div>
            <h3 className="text-white font-serif text-base tracking-wide">Customer Acquisition</h3>
            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider">
              {totalNew} new customer{totalNew !== 1 ? 's' : ''} in period
            </p>
          </div>
        </div>

        <div className="h-56 mt-4">
          {customerAcquisition.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <p className="text-[#5A4A3A] font-serif text-sm">No acquisition data available</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={customerAcquisition} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="acqGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="cumGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#3E2723" strokeOpacity={0.3} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => {
                    const d = new Date(v + 'T12:00:00');
                    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                  }}
                  tick={{ fill: '#5A4A3A', fontSize: 10, fontFamily: 'serif' }}
                  axisLine={{ stroke: '#3E2723', strokeOpacity: 0.3 }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: '#5A4A3A', fontSize: 10, fontFamily: 'serif' }}
                  axisLine={false}
                  tickLine={false}
                  width={35}
                />
                <Tooltip content={<AcqTooltip />} />
                <Area
                  type="monotone"
                  dataKey="cumulative"
                  stroke="#38bdf8"
                  strokeWidth={1.5}
                  fill="url(#cumGradient)"
                  name="Cumulative"
                />
                <Area
                  type="monotone"
                  dataKey="newCustomers"
                  stroke="#a78bfa"
                  strokeWidth={2}
                  fill="url(#acqGradient)"
                  name="New Customers"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* CLV Distribution */}
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
            <Wallet size={18} className="text-[#C9A961]" />
          </div>
          <div>
            <h3 className="text-white font-serif text-base tracking-wide">Lifetime Value Distribution</h3>
            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider">
              Avg CLV: ${(avgCLV / 100).toFixed(2)}
            </p>
          </div>
        </div>

        <div className="h-56 mt-4">
          {clvDistribution.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <p className="text-[#5A4A3A] font-serif text-sm">No CLV data available</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={clvDistribution} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3E2723" strokeOpacity={0.3} />
                <XAxis
                  dataKey="range"
                  tick={{ fill: '#5A4A3A', fontSize: 9, fontFamily: 'serif' }}
                  axisLine={{ stroke: '#3E2723', strokeOpacity: 0.3 }}
                  tickLine={false}
                  angle={-30}
                  textAnchor="end"
                  height={50}
                />
                <YAxis
                  tick={{ fill: '#5A4A3A', fontSize: 10, fontFamily: 'serif' }}
                  axisLine={false}
                  tickLine={false}
                  width={35}
                />
                <Tooltip content={<CLVTooltip />} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} name="Customers">
                  {clvDistribution.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={`rgba(201, 169, 97, ${0.3 + (idx / Math.max(clvDistribution.length - 1, 1)) * 0.7})`}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
