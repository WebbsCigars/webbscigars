import React from 'react';
import { GitBranch } from 'lucide-react';
import type { CohortRow } from '@/hooks/useAnalyticsData';

interface CohortRetentionProps {
  cohortData: CohortRow[];
}

function getRetentionColor(pct: number): string {
  if (pct >= 80) return 'bg-[#C9A961]/90 text-[#1A1A1A]';
  if (pct >= 60) return 'bg-[#C9A961]/70 text-[#1A1A1A]';
  if (pct >= 40) return 'bg-[#C9A961]/50 text-[#D4C5A9]';
  if (pct >= 20) return 'bg-[#C9A961]/30 text-[#D4C5A9]';
  if (pct > 0) return 'bg-[#C9A961]/15 text-[#8B7355]';
  return 'bg-[#3E2723]/20 text-[#5A4A3A]';
}

function formatMonth(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months[parseInt(m) - 1] + ' ' + y.slice(2);
}

export default function CohortRetention({ cohortData }: CohortRetentionProps) {
  const maxPeriods = Math.max(...cohortData.map(c => c.retention.length), 0);

  if (cohortData.length === 0) {
    return (
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-lg bg-pink-900/20 flex items-center justify-center">
            <GitBranch size={18} className="text-pink-400" />
          </div>
          <h3 className="text-white font-serif text-base tracking-wide">Cohort Retention</h3>
        </div>
        <div className="h-32 flex items-center justify-center">
          <p className="text-[#5A4A3A] font-serif text-sm">Not enough data for cohort analysis</p>
        </div>
      </div>
    );
  }

  // Calculate average retention per period
  const avgRetention: number[] = [];
  for (let p = 0; p < maxPeriods; p++) {
    const values = cohortData.filter(c => c.retention[p] !== undefined).map(c => c.retention[p]);
    avgRetention.push(values.length > 0 ? values.reduce((s, v) => s + v, 0) / values.length : 0);
  }

  return (
    <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded-lg bg-pink-900/20 flex items-center justify-center">
          <GitBranch size={18} className="text-pink-400" />
        </div>
        <div>
          <h3 className="text-white font-serif text-base tracking-wide">Cohort Retention Analysis</h3>
          <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider">
            {cohortData.length} cohort{cohortData.length !== 1 ? 's' : ''} · Percentage of customers returning each month
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr>
              <th className="text-left p-2 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase whitespace-nowrap">
                Cohort
              </th>
              <th className="text-center p-2 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase whitespace-nowrap">
                Size
              </th>
              {Array.from({ length: maxPeriods }).map((_, i) => (
                <th key={i} className="text-center p-2 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase whitespace-nowrap">
                  {i === 0 ? 'M0' : `M+${i}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cohortData.map((cohort) => (
              <tr key={cohort.cohort} className="border-t border-[#3E2723]/20">
                <td className="p-2 text-[#D4C5A9] font-serif text-xs font-medium whitespace-nowrap">
                  {formatMonth(cohort.cohort)}
                </td>
                <td className="p-2 text-center text-[#8B7355] font-serif text-xs">
                  {cohort.cohortSize}
                </td>
                {Array.from({ length: maxPeriods }).map((_, i) => {
                  const value = cohort.retention[i];
                  if (value === undefined) {
                    return <td key={i} className="p-1" />;
                  }
                  return (
                    <td key={i} className="p-1">
                      <div className={`rounded-md px-2 py-2 text-center font-serif text-xs font-bold transition-colors ${getRetentionColor(value)}`}>
                        {value.toFixed(0)}%
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
            {/* Average row */}
            <tr className="border-t-2 border-[#C9A961]/30">
              <td className="p-2 text-[#C9A961] font-serif text-xs font-bold whitespace-nowrap">Average</td>
              <td className="p-2 text-center text-[#8B7355] font-serif text-xs">
                {Math.round(cohortData.reduce((s, c) => s + c.cohortSize, 0) / cohortData.length)}
              </td>
              {avgRetention.map((val, i) => (
                <td key={i} className="p-1">
                  <div className={`rounded-md px-2 py-2 text-center font-serif text-xs font-bold border border-[#C9A961]/20 ${getRetentionColor(val)}`}>
                    {val.toFixed(0)}%
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 mt-4 justify-center flex-wrap">
        <span className="text-[#5A4A3A] font-serif text-[10px]">Retention:</span>
        {[
          { label: '0%', cls: 'bg-[#3E2723]/20' },
          { label: '1-20%', cls: 'bg-[#C9A961]/15' },
          { label: '20-40%', cls: 'bg-[#C9A961]/30' },
          { label: '40-60%', cls: 'bg-[#C9A961]/50' },
          { label: '60-80%', cls: 'bg-[#C9A961]/70' },
          { label: '80%+', cls: 'bg-[#C9A961]/90' },
        ].map(item => (
          <div key={item.label} className="flex items-center gap-1">
            <div className={`w-4 h-3 rounded-sm ${item.cls}`} />
            <span className="text-[#5A4A3A] font-serif text-[10px]">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
