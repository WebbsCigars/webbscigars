import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  X, Crown, DollarSign, ShoppingBag, TrendingUp,
  Save, Loader2, ToggleLeft, ToggleRight, Settings,
  Zap, Info, CheckCircle, AlertCircle
} from 'lucide-react';

export interface VipRule {
  id: string;
  rule_name: string;
  rule_type: 'min_total_spent' | 'min_order_count' | 'min_avg_order_value';
  threshold_value: number;
  is_enabled: boolean;
}

interface VipSettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onRulesUpdated: (rules: VipRule[]) => void;
  matchMode: 'any' | 'all';
  onMatchModeChange: (mode: 'any' | 'all') => void;
}

const RULE_CONFIG: Record<string, {
  icon: React.ReactNode;
  color: string;
  description: string;
  unit: string;
  isCurrency: boolean;
  placeholder: string;
}> = {
  min_total_spent: {
    icon: <DollarSign size={18} />,
    color: 'text-[#C9A961]',
    description: 'Customer\'s total lifetime spending across all orders',
    unit: '$',
    isCurrency: true,
    placeholder: '500.00',
  },
  min_order_count: {
    icon: <ShoppingBag size={18} />,
    color: 'text-blue-400',
    description: 'Total number of orders placed by the customer',
    unit: 'orders',
    isCurrency: false,
    placeholder: '5',
  },
  min_avg_order_value: {
    icon: <TrendingUp size={18} />,
    color: 'text-emerald-400',
    description: 'Average value per order across all customer orders',
    unit: '$',
    isCurrency: true,
    placeholder: '100.00',
  },
};

export default function VipSettingsPanel({
  isOpen,
  onClose,
  onRulesUpdated,
  matchMode,
  onMatchModeChange,
}: VipSettingsPanelProps) {
  const [rules, setRules] = useState<VipRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  // Local editable state
  const [editRules, setEditRules] = useState<VipRule[]>([]);

  useEffect(() => {
    if (isOpen) fetchRules();
  }, [isOpen]);

  const fetchRules = async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from('vip_settings')
      .select('*')
      .order('rule_type');

    if (err) {
      setError('Failed to load VIP settings');
      setLoading(false);
      return;
    }

    const rulesData = data || [];
    setRules(rulesData);
    setEditRules(rulesData.map(r => ({ ...r })));
    setLoading(false);
  };

  const toggleRule = (index: number) => {
    setEditRules(prev => prev.map((r, i) =>
      i === index ? { ...r, is_enabled: !r.is_enabled } : r
    ));
    setSaved(false);
  };

  const updateThreshold = (index: number, value: string) => {
    const rule = editRules[index];
    const config = RULE_CONFIG[rule.rule_type];

    let numericValue: number;
    if (config.isCurrency) {
      // Convert dollars to cents
      const parsed = parseFloat(value);
      numericValue = isNaN(parsed) ? 0 : Math.round(parsed * 100);
    } else {
      numericValue = parseInt(value) || 0;
    }

    setEditRules(prev => prev.map((r, i) =>
      i === index ? { ...r, threshold_value: numericValue } : r
    ));
    setSaved(false);
  };

  const getDisplayValue = (rule: VipRule): string => {
    const config = RULE_CONFIG[rule.rule_type];
    if (config.isCurrency) {
      return (rule.threshold_value / 100).toFixed(2);
    }
    return String(rule.threshold_value);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSaved(false);

    try {
      for (const rule of editRules) {
        const { error: err } = await supabase
          .from('vip_settings')
          .update({
            threshold_value: rule.threshold_value,
            is_enabled: rule.is_enabled,
            updated_at: new Date().toISOString(),
          })
          .eq('id', rule.id);

        if (err) throw err;
      }

      setRules(editRules.map(r => ({ ...r })));
      onRulesUpdated(editRules);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = JSON.stringify(rules) !== JSON.stringify(editRules);
  const enabledCount = editRules.filter(r => r.is_enabled).length;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative w-full max-w-lg mx-4 bg-[#1A1A1A] border border-[#3E2723]/60 rounded-xl shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[#1A1A1A] border-b border-[#3E2723]/40 px-6 py-4 flex items-center justify-between z-10 rounded-t-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500/20 to-yellow-500/20 border border-amber-500/30 flex items-center justify-center">
              <Crown size={20} className="text-amber-400" />
            </div>
            <div>
              <h2 className="text-white font-serif text-lg tracking-wide">VIP Detection Rules</h2>
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">
                Configure automatic VIP qualification
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[#5A4A3A] hover:text-[#D4C5A9] hover:bg-[#0D0D0D] transition-all"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-6">
          {/* Match Mode Toggle */}
          <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
            <div className="flex items-center gap-2 mb-3">
              <Zap size={14} className="text-[#C9A961]" />
              <p className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase font-bold">Match Logic</p>
            </div>
            <p className="text-[#5A4A3A] font-serif text-xs mb-3">
              Determine how enabled rules combine to qualify a customer for VIP status.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => onMatchModeChange('any')}
                className={`flex-1 px-4 py-2.5 rounded-lg font-serif text-xs tracking-wider uppercase font-bold transition-all border ${
                  matchMode === 'any'
                    ? 'bg-[#C9A961]/15 border-[#C9A961]/40 text-[#C9A961]'
                    : 'bg-transparent border-[#3E2723]/50 text-[#5A4A3A] hover:border-[#5A4A3A]'
                }`}
              >
                Match Any Rule
              </button>
              <button
                onClick={() => onMatchModeChange('all')}
                className={`flex-1 px-4 py-2.5 rounded-lg font-serif text-xs tracking-wider uppercase font-bold transition-all border ${
                  matchMode === 'all'
                    ? 'bg-[#C9A961]/15 border-[#C9A961]/40 text-[#C9A961]'
                    : 'bg-transparent border-[#3E2723]/50 text-[#5A4A3A] hover:border-[#5A4A3A]'
                }`}
              >
                Match All Rules
              </button>
            </div>
            <div className="flex items-start gap-2 mt-3 bg-[#1A1A1A] rounded-lg px-3 py-2 border border-[#3E2723]/20">
              <Info size={12} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
              <p className="text-[#5A4A3A] font-serif text-[10px] leading-relaxed">
                {matchMode === 'any'
                  ? 'Customer qualifies if they meet at least one enabled rule.'
                  : 'Customer must meet all enabled rules to qualify.'}
              </p>
            </div>
          </div>

          {/* Rules */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 size={24} className="text-[#C9A961] animate-spin" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase font-bold">
                  Threshold Rules
                </p>
                <span className="text-[#5A4A3A] font-serif text-[10px]">
                  {enabledCount} of {editRules.length} active
                </span>
              </div>

              {editRules.map((rule, index) => {
                const config = RULE_CONFIG[rule.rule_type];
                return (
                  <div
                    key={rule.id}
                    className={`rounded-lg border transition-all ${
                      rule.is_enabled
                        ? 'bg-[#0D0D0D] border-[#C9A961]/20'
                        : 'bg-[#0D0D0D]/50 border-[#3E2723]/20 opacity-60'
                    }`}
                  >
                    <div className="px-4 py-4">
                      {/* Rule Header */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span className={config.color}>{config.icon}</span>
                          <div>
                            <p className="text-[#D4C5A9] font-serif text-sm font-semibold">{rule.rule_name}</p>
                            <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">{config.description}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => toggleRule(index)}
                          className="flex-shrink-0 transition-colors"
                        >
                          {rule.is_enabled ? (
                            <ToggleRight size={28} className="text-[#C9A961]" />
                          ) : (
                            <ToggleLeft size={28} className="text-[#3E2723]" />
                          )}
                        </button>
                      </div>

                      {/* Threshold Input */}
                      <div className={`flex items-center gap-3 transition-opacity ${rule.is_enabled ? 'opacity-100' : 'opacity-40'}`}>
                        <div className="relative flex-1">
                          {config.isCurrency && (
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A] font-serif text-sm">$</span>
                          )}
                          <input
                            type="number"
                            step={config.isCurrency ? '0.01' : '1'}
                            min="0"
                            value={getDisplayValue(rule)}
                            onChange={e => updateThreshold(index, e.target.value)}
                            disabled={!rule.is_enabled}
                            placeholder={config.placeholder}
                            className={`w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723] disabled:cursor-not-allowed ${
                              config.isCurrency ? 'pl-7 pr-4' : 'px-4'
                            }`}
                          />
                        </div>
                        {!config.isCurrency && (
                          <span className="text-[#5A4A3A] font-serif text-xs flex-shrink-0">{config.unit}</span>
                        )}
                      </div>

                      {/* Current threshold display */}
                      {rule.is_enabled && (
                        <p className="text-[#5A4A3A] font-serif text-[10px] mt-2">
                          Customers with {config.isCurrency ? `$${(rule.threshold_value / 100).toFixed(2)}+` : `${rule.threshold_value}+`}{' '}
                          {rule.rule_type === 'min_total_spent' ? 'total spent' :
                           rule.rule_type === 'min_order_count' ? 'orders' :
                           'average order value'} will qualify
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="bg-red-900/20 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg font-serif text-sm flex items-center gap-2">
              <AlertCircle size={14} /> {error}
            </div>
          )}

          {/* Saved notification */}
          {saved && (
            <div className="bg-emerald-900/20 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-lg font-serif text-sm flex items-center gap-2 animate-in fade-in duration-200">
              <CheckCircle size={14} /> Settings saved successfully. Detection will run automatically.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-[#1A1A1A] border-t border-[#3E2723]/40 px-6 py-4 flex items-center justify-between rounded-b-xl">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase hover:border-[#5A4A3A] transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif text-xs tracking-[0.15em] uppercase font-bold hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {saving ? (
              <><Loader2 size={14} className="animate-spin" /> Saving...</>
            ) : (
              <><Save size={14} /> Save Rules</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
