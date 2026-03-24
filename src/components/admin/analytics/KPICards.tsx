import React from 'react';
import { DollarSign, ShoppingCart, Users, TrendingUp, TrendingDown, Repeat, UserPlus, BarChart3 } from 'lucide-react';
import type { AnalyticsKPIs } from '@/hooks/useAnalyticsData';

interface KPICardsProps {
  kpis: AnalyticsKPIs;
}

function pctChange(current: number, previous: number): { value: string; positive: boolean } {
  if (previous === 0) {
    return current > 0 ? { value: '+100%', positive: true } : { value: '0%', positive: true };
  }
  const pct = ((current - previous) / previous) * 100;
  return {
    value: `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`,
    positive: pct >= 0,
  };
}

function formatCurrency(cents: number): string {
  return '$' + (cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function KPICards({ kpis }: KPICardsProps) {
  const revenueChange = pctChange(kpis.totalRevenue, kpis.prevRevenue);
  const ordersChange = pctChange(kpis.totalOrders, kpis.prevOrders);
  const aovChange = pctChange(kpis.avgOrderValue, kpis.prevAOV);
  const custChange = pctChange(kpis.newCustomers, kpis.prevCustomers);

  const cards = [
    {
      label: 'Total Revenue',
      value: formatCurrency(kpis.totalRevenue),
      change: revenueChange,
      icon: DollarSign,
      iconColor: 'text-[#C9A961]',
      iconBg: 'bg-[#C9A961]/10',
      valueColor: 'text-[#C9A961]',
    },
    {
      label: 'Total Orders',
      value: kpis.totalOrders.toLocaleString(),
      change: ordersChange,
      icon: ShoppingCart,
      iconColor: 'text-blue-400',
      iconBg: 'bg-blue-900/20',
      valueColor: 'text-white',
    },
    {
      label: 'Avg Order Value',
      value: formatCurrency(kpis.avgOrderValue),
      change: aovChange,
      icon: BarChart3,
      iconColor: 'text-emerald-400',
      iconBg: 'bg-emerald-900/20',
      valueColor: 'text-emerald-400',
    },
    {
      label: 'New Customers',
      value: kpis.newCustomers.toLocaleString(),
      change: custChange,
      icon: UserPlus,
      iconColor: 'text-purple-400',
      iconBg: 'bg-purple-900/20',
      valueColor: 'text-purple-400',
    },
    {
      label: 'Unique Customers',
      value: kpis.totalCustomers.toLocaleString(),
      change: null,
      icon: Users,
      iconColor: 'text-cyan-400',
      iconBg: 'bg-cyan-900/20',
      valueColor: 'text-cyan-400',
    },
    {
      label: 'Repeat Rate',
      value: kpis.repeatRate.toFixed(1) + '%',
      change: null,
      icon: Repeat,
      iconColor: 'text-amber-400',
      iconBg: 'bg-amber-900/20',
      valueColor: 'text-amber-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-4 hover:border-[#3E2723] transition-colors"
        >
          <div className="flex items-center justify-between mb-3">
            <div className={`w-9 h-9 rounded-lg ${card.iconBg} flex items-center justify-center`}>
              <card.icon size={18} className={card.iconColor} />
            </div>
            {card.change && (
              <div className={`flex items-center gap-1 text-[10px] font-serif font-semibold ${card.change.positive ? 'text-emerald-400' : 'text-red-400'}`}>
                {card.change.positive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                {card.change.value}
              </div>
            )}
          </div>
          <p className={`${card.valueColor} font-serif text-xl lg:text-2xl font-bold truncate`}>{card.value}</p>
          <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider mt-1 uppercase">{card.label}</p>
        </div>
      ))}
    </div>
  );
}
