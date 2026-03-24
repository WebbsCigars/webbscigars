import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

interface Customer {
  id: string;
  email: string;
  name: string;
  phone?: string;
  email_verified: boolean;
}

interface AuthContextType {
  customer: Customer | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, password: string, name: string) => Promise<{ success: boolean; error?: string; needsVerification?: boolean }>;
  verifyEmail: (email: string, code: string) => Promise<{ success: boolean; error?: string }>;
  resendVerification: (email: string) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (name: string, phone: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  customer: null,
  loading: true,
  isAuthenticated: false,
  login: async () => ({ success: false }),
  register: async () => ({ success: false }),
  verifyEmail: async () => ({ success: false }),
  resendVerification: async () => ({ success: false }),
  updateProfile: async () => ({ success: false }),
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  // Validate session on mount
  useEffect(() => {
    const validateSession = async () => {
      const token = localStorage.getItem('webbs_session_token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase.functions.invoke('customer-auth', {
          body: { action: 'validate-session', sessionToken: token }
        });

        if (error || !data?.success) {
          localStorage.removeItem('webbs_session_token');
          setCustomer(null);
        } else {
          setCustomer(data.customer);
          // Sync rewards email
          localStorage.setItem('webbs_rewards_email', data.customer.email);
        }
      } catch {
        localStorage.removeItem('webbs_session_token');
      }
      setLoading(false);
    };

    validateSession();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.functions.invoke('customer-auth', {
      body: { action: 'login', email, password }
    });

    if (error || !data?.success) {
      return { success: false, error: data?.error || 'Login failed. Please try again.' };
    }

    localStorage.setItem('webbs_session_token', data.sessionToken);
    localStorage.setItem('webbs_rewards_email', data.customer.email);
    setCustomer(data.customer);
    window.dispatchEvent(new Event('webbs-points-updated'));
    return { success: true };
  }, []);

  const register = useCallback(async (email: string, password: string, name: string) => {
    const { data, error } = await supabase.functions.invoke('customer-auth', {
      body: { action: 'register', email, password, name }
    });

    if (error || !data?.success) {
      return { success: false, error: data?.error || 'Registration failed. Please try again.' };
    }

    localStorage.setItem('webbs_session_token', data.sessionToken);
    localStorage.setItem('webbs_rewards_email', data.customer.email);
    setCustomer(data.customer);
    // Trigger points update so the rewards display refreshes with the 100 registration bonus
    window.dispatchEvent(new Event('webbs-points-updated'));
    return { success: true, needsVerification: true, registrationPointsAwarded: data.registrationPointsAwarded || 100 };
  }, []);


  const verifyEmail = useCallback(async (email: string, code: string) => {
    const { data, error } = await supabase.functions.invoke('customer-auth', {
      body: { action: 'verify-email', email, code }
    });

    if (error || !data?.success) {
      return { success: false, error: data?.error || 'Verification failed.' };
    }

    setCustomer(prev => prev ? { ...prev, email_verified: true } : null);
    return { success: true };
  }, []);

  const resendVerification = useCallback(async (email: string) => {
    const { data, error } = await supabase.functions.invoke('customer-auth', {
      body: { action: 'resend-verification', email }
    });

    if (error || !data?.success) {
      return { success: false, error: data?.error || 'Failed to resend code.' };
    }
    return { success: true };
  }, []);

  const updateProfile = useCallback(async (name: string, phone: string) => {
    const token = localStorage.getItem('webbs_session_token');
    const { data, error } = await supabase.functions.invoke('customer-auth', {
      body: { action: 'update-profile', sessionToken: token, name, phone }
    });

    if (error || !data?.success) {
      return { success: false, error: data?.error || 'Update failed.' };
    }

    setCustomer(prev => prev ? { ...prev, name, phone } : null);
    return { success: true };
  }, []);

  const logout = useCallback(async () => {
    const token = localStorage.getItem('webbs_session_token');
    if (token) {
      await supabase.functions.invoke('customer-auth', {
        body: { action: 'logout', sessionToken: token }
      });
    }
    localStorage.removeItem('webbs_session_token');
    setCustomer(null);
  }, []);

  return (
    <AuthContext.Provider value={{
      customer,
      loading,
      isAuthenticated: !!customer,
      login,
      register,
      verifyEmail,
      resendVerification,
      updateProfile,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
