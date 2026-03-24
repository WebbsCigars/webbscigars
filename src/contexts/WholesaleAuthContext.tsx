import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

interface WholesaleAccount {
  id: string;
  email: string;
  business_name: string;
  contact_name: string;
  phone?: string;
  business_type: string;
  pricing_tier: string;
  discount_percent: number;
  credit_limit: number;
  credit_balance: number;
  payment_terms_days: number;
  address?: any;
  tax_id?: string;
}


interface WholesaleAuthContextType {
  account: WholesaleAccount | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (data: { contact_name?: string; phone?: string; address?: any }) => Promise<{ success: boolean; error?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  refreshAccount: () => Promise<void>;
}

const WholesaleAuthContext = createContext<WholesaleAuthContextType>({
  account: null,
  loading: true,
  isAuthenticated: false,
  login: async () => ({ success: false }),
  logout: async () => {},
  updateProfile: async () => ({ success: false }),
  changePassword: async () => ({ success: false }),
  refreshAccount: async () => {},
});

export const useWholesaleAuth = () => useContext(WholesaleAuthContext);

export const WholesaleAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [account, setAccount] = useState<WholesaleAccount | null>(null);
  const [loading, setLoading] = useState(true);

  const validateSession = useCallback(async () => {
    const token = localStorage.getItem('webbs_wholesale_token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke('wholesale-auth', {
        body: { action: 'validate-session', sessionToken: token }
      });

      if (error || !data?.success) {
        localStorage.removeItem('webbs_wholesale_token');
        setAccount(null);
      } else {
        setAccount(data.account);
      }
    } catch {
      localStorage.removeItem('webbs_wholesale_token');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    validateSession();
  }, [validateSession]);

  const login = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.functions.invoke('wholesale-auth', {
      body: { action: 'login', email, password }
    });

    if (error || !data?.success) {
      return { success: false, error: data?.error || 'Login failed. Please try again.' };
    }

    localStorage.setItem('webbs_wholesale_token', data.sessionToken);
    setAccount(data.account);
    return { success: true };
  }, []);

  const logout = useCallback(async () => {
    const token = localStorage.getItem('webbs_wholesale_token');
    if (token) {
      await supabase.functions.invoke('wholesale-auth', {
        body: { action: 'logout', sessionToken: token }
      });
    }
    localStorage.removeItem('webbs_wholesale_token');
    setAccount(null);
  }, []);

  const updateProfile = useCallback(async (data: { contact_name?: string; phone?: string; address?: any }) => {
    const token = localStorage.getItem('webbs_wholesale_token');
    const { data: res, error } = await supabase.functions.invoke('wholesale-auth', {
      body: { action: 'update-profile', sessionToken: token, ...data }
    });

    if (error || !res?.success) {
      return { success: false, error: res?.error || 'Update failed.' };
    }

    setAccount(prev => prev ? { ...prev, ...data } : null);
    return { success: true };
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const token = localStorage.getItem('webbs_wholesale_token');
    const { data, error } = await supabase.functions.invoke('wholesale-auth', {
      body: { action: 'change-password', sessionToken: token, currentPassword, newPassword }
    });

    if (error || !data?.success) {
      return { success: false, error: data?.error || 'Password change failed.' };
    }
    return { success: true };
  }, []);

  const refreshAccount = useCallback(async () => {
    await validateSession();
  }, [validateSession]);

  return (
    <WholesaleAuthContext.Provider value={{
      account,
      loading,
      isAuthenticated: !!account,
      login,
      logout,
      updateProfile,
      changePassword,
      refreshAccount,
    }}>
      {children}
    </WholesaleAuthContext.Provider>
  );
};
