import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import { Crown, Search, Users, DollarSign, Gift, Loader2 } from 'lucide-react';

export default function AdminLoyaltyPage() {
  const [points, setPoints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from('loyalty_points').select('*').order('created_at', { ascending: false }).limit(100);
      setPoints(data || []);
      setLoading(false);
    };
    fetch();
  }, []);

  const emailMap = new Map<string, { earned: number; redeemed: number; count: number }>();
  points.forEach(p => {
    const e = emailMap.get(p.email) || { earned: 0, redeemed: 0, count: 0 };
    if (p.type === 'earned' || p.type === 'bonus' || p.type === 'newsletter') e.earned += p.points;
    if (p.type === 'redeemed') e.redeemed += Math.abs(p.points);
    e.count++;
    emailMap.set(p.email, e);
  });

  const members = Array.from(emailMap.entries()).map(([email, data]) => ({
    email, ...data, balance: data.earned - data.redeemed,
    tier: (data.earned - data.redeemed) >= 1000 ? 'Gold' : (data.earned - data.redeemed) >= 500 ? 'Silver' : 'Bronze'
  })).filter(m => !searchQuery || m.email.toLowerCase().includes(searchQuery.toLowerCase()));

  const totalEarned = members.reduce((s, m) => s + m.earned, 0);
  const totalRedeemed = members.reduce((s, m) => s + m.redeemed, 0);

  return (
    <AdminLayout title="Loyalty Program" subtitle={`${members.length} members`}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center gap-2 text-[#8B7355] mb-2"><Users size={16} /><span className="font-serif text-[10px] tracking-wider uppercase">Members</span></div>
          <p className="text-white font-serif text-2xl font-bold">{members.length}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center gap-2 text-[#C9A961]/70 mb-2"><Crown size={16} /><span className="font-serif text-[10px] tracking-wider uppercase">Points Earned</span></div>
          <p className="text-[#C9A961] font-serif text-2xl font-bold">{totalEarned.toLocaleString()}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center gap-2 text-blue-400/70 mb-2"><Gift size={16} /><span className="font-serif text-[10px] tracking-wider uppercase">Points Redeemed</span></div>
          <p className="text-blue-400 font-serif text-2xl font-bold">{totalRedeemed.toLocaleString()}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center gap-2 text-emerald-400/70 mb-2"><DollarSign size={16} /><span className="font-serif text-[10px] tracking-wider uppercase">Value Redeemed</span></div>
          <p className="text-emerald-400 font-serif text-2xl font-bold">${(totalRedeemed / 100).toFixed(2)}</p>
        </div>
      </div>

      <div className="relative mb-6">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
        <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search by email..." className="w-full bg-[#1A1A1A] border border-[#3E2723]/50 text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 size={32} className="text-[#C9A961] animate-spin" /></div>
      ) : members.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-12 text-center">
          <Crown size={40} className="text-[#3E2723] mx-auto mb-4" />
          <p className="text-[#8B7355] font-serif text-lg">No loyalty members yet</p>
        </div>
      ) : (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#3E2723]/40 bg-[#111111]">
                <th className="text-left p-4 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Email</th>
                <th className="text-left p-4 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Tier</th>
                <th className="text-right p-4 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Earned</th>
                <th className="text-right p-4 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Redeemed</th>
                <th className="text-right p-4 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Balance</th>
              </tr>
            </thead>
            <tbody>
              {members.map(m => (
                <tr key={m.email} className="border-b border-[#3E2723]/20 hover:bg-[#0D0D0D]/30">
                  <td className="p-4 text-[#D4C5A9] font-serif text-sm">{m.email}</td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-serif font-bold tracking-wider uppercase ${
                      m.tier === 'Gold' ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/20' :
                      m.tier === 'Silver' ? 'bg-gray-500/10 text-gray-400 border border-gray-500/20' :
                      'bg-amber-900/10 text-amber-600 border border-amber-600/20'
                    }`}>{m.tier}</span>
                  </td>
                  <td className="p-4 text-right text-emerald-400 font-serif text-sm">{m.earned.toLocaleString()}</td>
                  <td className="p-4 text-right text-red-400 font-serif text-sm">{m.redeemed.toLocaleString()}</td>
                  <td className="p-4 text-right text-[#C9A961] font-serif text-sm font-bold">{m.balance.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
