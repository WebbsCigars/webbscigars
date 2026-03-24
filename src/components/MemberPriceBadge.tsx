import React from 'react';
import { Crown } from 'lucide-react';
import { useSubscription } from '@/contexts/SubscriptionContext';

interface MemberPriceBadgeProps {
  priceInCents: number;
  size?: 'sm' | 'md' | 'lg';
  showSavings?: boolean;
  layout?: 'inline' | 'stacked';
}

const MemberPriceBadge: React.FC<MemberPriceBadgeProps> = ({
  priceInCents,
  size = 'sm',
  showSavings = false,
  layout = 'inline',
}) => {
  const { memberStatus, getMemberPrice, getMemberSavings } = useSubscription();

  if (!memberStatus.isMember || memberStatus.discount <= 0) return null;

  const memberPrice = getMemberPrice(priceInCents);
  const savings = getMemberSavings(priceInCents);

  if (savings <= 0) return null;

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3 py-1.5 gap-2',
  };

  const iconSize = size === 'sm' ? 10 : size === 'md' ? 12 : 14;

  if (layout === 'stacked') {
    return (
      <div className="space-y-1">
        <div className={`inline-flex items-center ${sizeClasses[size]} bg-gradient-to-r from-[#C9A961]/15 to-[#A8893D]/10 border border-[#C9A961]/30 rounded-full font-serif font-bold text-[#C9A961]`}>
          <Crown size={iconSize} />
          <span>Member: ${(memberPrice / 100).toFixed(2)}</span>
        </div>
        {showSavings && (
          <p className="text-[#C9A961]/60 font-serif text-[10px]">
            Save ${(savings / 100).toFixed(2)} ({memberStatus.discount}% off)
          </p>
        )}
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center ${sizeClasses[size]} bg-gradient-to-r from-[#C9A961]/15 to-[#A8893D]/10 border border-[#C9A961]/30 rounded-full font-serif font-bold text-[#C9A961]`}>
      <Crown size={iconSize} />
      <span>${(memberPrice / 100).toFixed(2)}</span>
      {showSavings && (
        <span className="text-[#C9A961]/60 font-normal">(-{memberStatus.discount}%)</span>
      )}
    </span>
  );
};

export default MemberPriceBadge;
