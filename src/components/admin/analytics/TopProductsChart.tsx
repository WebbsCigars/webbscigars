import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Award } from 'lucide-react';
import type { TopProduct } from '@/hooks/useAnalyticsData';

interface TopProductsChartProps {
  topProducts: TopProduct[];
}

const ProductTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  return (
    <div className="bg-[#0D0D0D] border border-[#3E2723] rounded-lg px-4 py-3 shadow-xl max-w-[250px]">
      <p className="text-[#D4C5A9] font-serif text-xs font-bold mb-2 truncate">{data.product_name}</p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4 text-xs font-serif">
          <span className="text-[#8B7355]">Revenue:</span>
          <span className="text-[#C9A961] font-bold">${(data.revenue / 100).toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-xs font-serif">
          <span className="text-[#8B7355]">Units Sold:</span>
          <span className="text-[#D4C5A9] font-bold">{data.quantity}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-xs font-serif">
          <span className="text-[#8B7355]">Orders:</span>
          <span className="text-[#D4C5A9] font-bold">{data.orders}</span>
        </div>
      </div>
    </div>
  );
};

const GOLD_SHADES = [
  '#C9A961', '#B89A52', '#A88B44', '#D4B872', '#C4A862',
  '#B49953', '#A48A45', '#E0C882', '#D0B873', '#C0A864',
];

export default function TopProductsChart({ topProducts }: TopProductsChartProps) {
  const maxRevenue = Math.max(...topProducts.map(p => p.revenue), 1);

  if (topProducts.length === 0) {
    return (
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-lg bg-amber-900/20 flex items-center justify-center">
            <Award size={18} className="text-amber-400" />
          </div>
          <h3 className="text-white font-serif text-base tracking-wide">Top Products by Revenue</h3>
        </div>
        <div className="h-48 flex items-center justify-center">
          <p className="text-[#5A4A3A] font-serif text-sm">No product data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded-lg bg-amber-900/20 flex items-center justify-center">
          <Award size={18} className="text-amber-400" />
        </div>
        <div>
          <h3 className="text-white font-serif text-base tracking-wide">Top Products by Revenue</h3>
          <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider">
            {topProducts.length} product{topProducts.length !== 1 ? 's' : ''} · ${(topProducts.reduce((s, p) => s + p.revenue, 0) / 100).toLocaleString()} total
          </p>
        </div>
      </div>

      {/* Horizontal bar chart as custom component for better control */}
      <div className="space-y-3">
        {topProducts.map((product, idx) => {
          const pct = (product.revenue / maxRevenue) * 100;
          return (
            <div key={product.product_name} className="group">
              <div className="flex items-center gap-3 mb-1">
                <span className={`font-serif text-xs font-bold w-5 text-right ${idx < 3 ? 'text-[#C9A961]' : 'text-[#5A4A3A]'}`}>
                  {idx + 1}
                </span>
                <span className="text-[#D4C5A9] font-serif text-xs truncate flex-1">{product.product_name}</span>
                <span className="text-[#C9A961] font-serif text-xs font-bold whitespace-nowrap">
                  ${(product.revenue / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5" />
                <div className="flex-1 h-6 bg-[#0D0D0D] rounded-md overflow-hidden relative">
                  <div
                    className="h-full rounded-md transition-all duration-700 ease-out"
                    style={{
                      width: `${pct}%`,
                      background: `linear-gradient(90deg, ${GOLD_SHADES[idx % GOLD_SHADES.length]}88, ${GOLD_SHADES[idx % GOLD_SHADES.length]})`,
                    }}
                  />
                  <div className="absolute inset-0 flex items-center px-2">
                    <span className="text-[10px] font-serif text-[#D4C5A9]/80 font-medium">
                      {product.quantity} units · {product.orders} order{product.orders !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
