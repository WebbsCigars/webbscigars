import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

interface MemberStatus {
  isMember: boolean;
  tier: string | null;
  discount: number; // percentage, e.g. 10, 15, 20
  cigarsPerMonth: number;
}

interface SubscriptionContextType {
  memberStatus: MemberStatus;
  loading: boolean;
  refreshMemberStatus: () => Promise<void>;
  getMemberPrice: (priceInCents: number) => number;
  getMemberSavings: (priceInCents: number) => number;
}

const defaultStatus: MemberStatus = {
  isMember: false,
  tier: null,
  discount: 0,
  cigarsPerMonth: 0,
};

const SubscriptionContext = createContext<SubscriptionContextType>({
  memberStatus: defaultStatus,
  loading: false,
  refreshMemberStatus: async () => {},
  getMemberPrice: (p) => p,
  getMemberSavings: () => 0,
});

export const useSubscription = () => useContext(SubscriptionContext);

export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { customer, isAuthenticated } = useAuth();
  const [memberStatus, setMemberStatus] = useState<MemberStatus>(defaultStatus);
  const [loading, setLoading] = useState(false);

  const fetchMemberStatus = useCallback(async () => {
    if (!customer?.email) {
      setMemberStatus(defaultStatus);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('manage-club-subscription', {
        body: { action: 'check-member-status', email: customer.email }
      });

      if (data?.success && data.isMember) {
        setMemberStatus({
          isMember: true,
          tier: data.tier,
          discount: data.discount || 10,
          cigarsPerMonth: data.cigarsPerMonth || 0,
        });
      } else {
        setMemberStatus(defaultStatus);
      }
    } catch {
      setMemberStatus(defaultStatus);
    }
    setLoading(false);
  }, [customer?.email]);

  useEffect(() => {
    if (isAuthenticated && customer?.email) {
      fetchMemberStatus();
    } else {
      setMemberStatus(defaultStatus);
    }
  }, [isAuthenticated, customer?.email, fetchMemberStatus]);

  const getMemberPrice = useCallback((priceInCents: number) => {
    if (!memberStatus.isMember || memberStatus.discount <= 0) return priceInCents;
    return Math.round(priceInCents * (1 - memberStatus.discount / 100));
  }, [memberStatus]);

  const getMemberSavings = useCallback((priceInCents: number) => {
    if (!memberStatus.isMember || memberStatus.discount <= 0) return 0;
    return priceInCents - getMemberPrice(priceInCents);
  }, [memberStatus, getMemberPrice]);

  return (
    <SubscriptionContext.Provider value={{
      memberStatus,
      loading,
      refreshMemberStatus: fetchMemberStatus,
      getMemberPrice,
      getMemberSavings,
    }}>
      {children}
    </SubscriptionContext.Provider>
  );
};
