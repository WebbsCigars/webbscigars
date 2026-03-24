import React, { useState } from 'react';
import { MapPin, ArrowUpDown } from 'lucide-react';
import type { StateData } from '@/hooks/useAnalyticsData';

interface GeoHeatmapProps {
  stateData: StateData[];
}

const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  DC: 'Washington DC',
};

// US state grid positions for a simplified map layout (row, col)
const STATE_GRID: Record<string, [number, number]> = {
  AK: [0, 0], ME: [0, 10],
  WI: [1, 5], VT: [1, 9], NH: [1, 10],
  WA: [2, 0], MT: [2, 1], ND: [2, 2], MN: [2, 3], MI: [2, 6], NY: [2, 8], MA: [2, 9], CT: [2, 10],
  OR: [3, 0], ID: [3, 1], SD: [3, 2], IA: [3, 3], IL: [3, 4], IN: [3, 5], OH: [3, 6], PA: [3, 7], NJ: [3, 8], RI: [3, 9],
  NV: [4, 0], WY: [4, 1], NE: [4, 2], MO: [4, 3], KY: [4, 5], WV: [4, 6], VA: [4, 7], MD: [4, 8], DE: [4, 9],
  CA: [5, 0], UT: [5, 1], CO: [5, 2], KS: [5, 3], TN: [5, 5], NC: [5, 7], DC: [5, 8],
  AZ: [6, 1], NM: [6, 2], OK: [6, 3], AR: [6, 4], MS: [6, 5], AL: [6, 6], SC: [6, 7], GA: [6, 8],
  TX: [7, 2], LA: [7, 4], FL: [7, 7],
  HI: [8, 0],
};

type SortField = 'state' | 'revenue' | 'orders' | 'customers';

export default function GeoHeatmap({ stateData }: GeoHeatmapProps) {
  const [sortField, setSortField] = useState<SortField>('revenue');
  const [sortAsc, setSortAsc] = useState(false);
  const [view, setView] = useState<'map' | 'table'>('map');

  const maxRevenue = Math.max(...stateData.map(s => s.revenue), 1);
  const maxOrders = Math.max(...stateData.map(s => s.orders), 1);

  const stateMap = new Map(stateData.map(s => [s.state, s]));

  const sortedData = [...stateData].sort((a, b) => {
    const mult = sortAsc ? 1 : -1;
    switch (sortField) {
      case 'state': return mult * a.state.localeCompare(b.state);
      case 'revenue': return mult * (a.revenue - b.revenue);
      case 'orders': return mult * (a.orders - b.orders);
      case 'customers': return mult * (a.customers - b.customers);
      default: return 0;
    }
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortAsc(!sortAsc);
    else { setSortField(field); setSortAsc(false); }
  };

  const getIntensity = (revenue: number): number => {
    if (maxRevenue === 0) return 0;
    return Math.max(0.1, revenue / maxRevenue);
  };

  // Build grid
  const maxRow = 9;
  const maxCol = 11;

  return (
    <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-cyan-900/20 flex items-center justify-center">
            <MapPin size={18} className="text-cyan-400" />
          </div>
          <div>
            <h3 className="text-white font-serif text-base tracking-wide">Orders by State</h3>
            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider">
              {stateData.length} state{stateData.length !== 1 ? 's' : ''} with orders
            </p>
          </div>
        </div>
        <div className="flex bg-[#0D0D0D] rounded-lg border border-[#3E2723]/50 p-0.5">
          {(['map', 'table'] as const).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-md font-serif text-[10px] tracking-wider uppercase transition-all ${
                view === v
                  ? 'bg-[#C9A961]/20 text-[#C9A961] border border-[#C9A961]/30'
                  : 'text-[#5A4A3A] hover:text-[#8B7355] border border-transparent'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === 'map' ? (
        <>
          {/* Grid Map */}
          <div className="overflow-x-auto pb-2">
            <div className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${maxCol + 1}, 1fr)`, minWidth: '500px' }}>
              {Array.from({ length: (maxRow + 1) * (maxCol + 1) }).map((_, i) => {
                const row = Math.floor(i / (maxCol + 1));
                const col = i % (maxCol + 1);
                const stateEntry = Object.entries(STATE_GRID).find(([, pos]) => pos[0] === row && pos[1] === col);
                if (!stateEntry) return <div key={i} className="w-10 h-10" />;
                const [stateCode] = stateEntry;
                const data = stateMap.get(stateCode);
                const intensity = data ? getIntensity(data.revenue) : 0;

                return (
                  <div
                    key={i}
                    className="w-10 h-10 rounded-md flex items-center justify-center relative group cursor-default transition-transform hover:scale-110 hover:z-10"
                    style={{
                      backgroundColor: data
                        ? `rgba(201, 169, 97, ${intensity * 0.8})`
                        : 'rgba(62, 39, 35, 0.2)',
                      border: data ? '1px solid rgba(201, 169, 97, 0.3)' : '1px solid rgba(62, 39, 35, 0.15)',
                    }}
                  >
                    <span className={`font-serif text-[10px] font-bold ${data ? 'text-[#1A1A1A]' : 'text-[#5A4A3A]'}`} style={{ color: data && intensity > 0.5 ? '#1A1A1A' : data ? '#C9A961' : '#5A4A3A' }}>
                      {stateCode}
                    </span>
                    {data && (
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-20 pointer-events-none">
                        <div className="bg-[#0D0D0D] border border-[#3E2723] rounded-lg px-3 py-2 shadow-xl whitespace-nowrap">
                          <p className="text-[#D4C5A9] font-serif text-xs font-bold">{STATE_NAMES[stateCode] || stateCode}</p>
                          <p className="text-[#C9A961] font-serif text-xs">${(data.revenue / 100).toFixed(2)}</p>
                          <p className="text-[#5A4A3A] font-serif text-[10px]">{data.orders} orders · {data.customers} customers</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-2 mt-4 justify-center">
            <span className="text-[#5A4A3A] font-serif text-[10px]">Low</span>
            <div className="flex gap-0.5">
              {[0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1].map((v, i) => (
                <div key={i} className="w-6 h-3 rounded-sm" style={{ backgroundColor: `rgba(201, 169, 97, ${v * 0.8})` }} />
              ))}
            </div>
            <span className="text-[#5A4A3A] font-serif text-[10px]">High</span>
          </div>
        </>
      ) : (
        /* Table View */
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#3E2723]/30">
                {[
                  { key: 'state' as SortField, label: 'State' },
                  { key: 'revenue' as SortField, label: 'Revenue' },
                  { key: 'orders' as SortField, label: 'Orders' },
                  { key: 'customers' as SortField, label: 'Customers' },
                ].map(col => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key)}
                    className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase cursor-pointer hover:text-[#8B7355] transition-colors"
                  >
                    <div className="flex items-center gap-1">
                      {col.label}
                      <ArrowUpDown size={10} className={sortField === col.key ? 'text-[#C9A961]' : ''} />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedData.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-[#5A4A3A] font-serif text-sm">No geographic data available</td>
                </tr>
              ) : (
                sortedData.map((s, idx) => (
                  <tr key={s.state} className="border-b border-[#3E2723]/20 hover:bg-[#0D0D0D]/30 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-sm"
                          style={{ backgroundColor: `rgba(201, 169, 97, ${getIntensity(s.revenue) * 0.8})` }}
                        />
                        <span className="text-[#D4C5A9] font-serif text-sm font-medium">{s.state}</span>
                        <span className="text-[#5A4A3A] font-serif text-xs">{STATE_NAMES[s.state] || ''}</span>
                      </div>
                    </td>
                    <td className="p-3 text-[#C9A961] font-serif text-sm font-bold">
                      ${(s.revenue / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-3 text-[#D4C5A9] font-serif text-sm">{s.orders}</td>
                    <td className="p-3 text-[#D4C5A9] font-serif text-sm">{s.customers}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
