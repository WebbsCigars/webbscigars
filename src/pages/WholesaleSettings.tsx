import React, { useState } from 'react';
import WholesalePortalLayout from '@/components/WholesalePortalLayout';
import { useWholesaleAuth } from '@/contexts/WholesaleAuthContext';
import {
  User, Building2, Lock, MapPin, Save, Check, AlertCircle, Mail, Phone, Globe
} from 'lucide-react';
import { toast } from 'sonner';

export default function WholesaleSettings() {
  const { account, updateProfile, changePassword } = useWholesaleAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'address' | 'password'>('profile');

  // Profile form
  const [contactName, setContactName] = useState(account?.contact_name || '');
  const [phone, setPhone] = useState(account?.phone || '');
  const [profileSaving, setProfileSaving] = useState(false);

  // Address form
  const [address, setAddress] = useState({
    line1: account?.address?.line1 || '',
    line2: account?.address?.line2 || '',
    city: account?.address?.city || '',
    state: account?.address?.state || '',
    zip: account?.address?.zip || '',
    country: account?.address?.country || 'US',
  });
  const [addressSaving, setAddressSaving] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const inputClass = 'w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm px-4 py-3.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 focus:ring-1 focus:ring-[#C9A961]/20 transition-all';
  const labelClass = 'block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2';

  const handleSaveProfile = async () => {
    setProfileSaving(true);
    const result = await updateProfile({ contact_name: contactName, phone });
    if (result.success) {
      toast.success('Profile updated successfully');
    } else {
      toast.error(result.error || 'Failed to update profile');
    }
    setProfileSaving(false);
  };

  const handleSaveAddress = async () => {
    setAddressSaving(true);
    const result = await updateProfile({ address });
    if (result.success) {
      toast.success('Shipping address updated');
    } else {
      toast.error(result.error || 'Failed to update address');
    }
    setAddressSaving(false);
  };

  const handleChangePassword = async () => {
    setPasswordError('');
    if (!currentPassword || !newPassword) {
      setPasswordError('Please fill in all fields.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    const result = await changePassword(currentPassword, newPassword);
    if (result.success) {
      toast.success('Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setPasswordError(result.error || 'Failed to change password');
    }
    setPasswordSaving(false);
  };

  const tabs = [
    { id: 'profile' as const, label: 'Profile', icon: User },
    { id: 'address' as const, label: 'Shipping Address', icon: MapPin },
    { id: 'password' as const, label: 'Password', icon: Lock },
  ];

  const tierColors: Record<string, string> = {
    standard: 'bg-[#3E2723] text-[#D4C5A9]',
    premium: 'bg-[#C9A961]/20 text-[#C9A961]',
    elite: 'bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A]',
  };

  return (
    <WholesalePortalLayout>
      <div className="p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="font-serif text-2xl lg:text-3xl text-white tracking-wide mb-2">Account Settings</h1>
          <p className="font-serif text-[#8B7355] text-sm">Manage your wholesale account details and preferences.</p>
        </div>

        {/* Account summary card */}
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
                <Building2 size={24} className="text-[#C9A961]" />
              </div>
              <div>
                <h2 className="text-white font-serif text-lg">{account?.business_name}</h2>
                <p className="text-[#5A4A3A] font-serif text-xs">{account?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`inline-flex items-center px-3 py-1.5 rounded-lg font-serif text-[10px] tracking-[0.2em] uppercase font-bold ${tierColors[account?.pricing_tier || 'standard']}`}>
                {account?.pricing_tier} Tier
              </span>
              <span className="text-[#C9A961] font-serif text-sm font-bold">{account?.discount_percent}% Discount</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-serif text-sm whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/30'
                    : 'text-[#5A4A3A] hover:text-[#8B7355] border border-transparent'
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6 lg:p-8">
          {activeTab === 'profile' && (
            <div>
              <h3 className="font-serif text-white text-lg mb-6">Contact Information</h3>
              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Contact Name</label>
                  <input value={contactName} onChange={e => setContactName(e.target.value)} placeholder="Full name" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Phone Number</label>
                  <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="(555) 123-4567" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Email Address</label>
                  <div className="relative">
                    <input value={account?.email || ''} disabled className={`${inputClass} opacity-50 cursor-not-allowed`} />
                    <Lock size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                  </div>
                  <p className="text-[#5A4A3A] font-serif text-[10px] mt-1">Contact wholesale@webbscigars.com to change your email.</p>
                </div>
                <div>
                  <label className={labelClass}>Business Type</label>
                  <input value={(account?.business_type?.charAt(0).toUpperCase() || '') + (account?.business_type?.slice(1) || '')} disabled className={`${inputClass} opacity-50 cursor-not-allowed`} />
                </div>
                <div>
                  <label className={labelClass}>Tax ID</label>
                  <input value={account?.tax_id || 'Not provided'} disabled className={`${inputClass} opacity-50 cursor-not-allowed`} />
                </div>
              </div>
              <button
                onClick={handleSaveProfile}
                disabled={profileSaving}
                className="mt-6 px-6 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {profileSaving ? (
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <Save size={14} />
                )}
                Save Changes
              </button>
            </div>
          )}

          {activeTab === 'address' && (
            <div>
              <h3 className="font-serif text-white text-lg mb-6">Default Shipping Address</h3>
              <div className="grid md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <label className={labelClass}>Street Address</label>
                  <input value={address.line1} onChange={e => setAddress({ ...address, line1: e.target.value })} placeholder="123 Main Street" className={inputClass} />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Address Line 2</label>
                  <input value={address.line2} onChange={e => setAddress({ ...address, line2: e.target.value })} placeholder="Suite, unit, building..." className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>City</label>
                  <input value={address.city} onChange={e => setAddress({ ...address, city: e.target.value })} placeholder="Houston" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>State</label>
                  <input value={address.state} onChange={e => setAddress({ ...address, state: e.target.value })} placeholder="TX" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>ZIP Code</label>
                  <input value={address.zip} onChange={e => setAddress({ ...address, zip: e.target.value })} placeholder="77001" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Country</label>
                  <input value={address.country} onChange={e => setAddress({ ...address, country: e.target.value })} placeholder="US" className={inputClass} />
                </div>
              </div>
              <button
                onClick={handleSaveAddress}
                disabled={addressSaving}
                className="mt-6 px-6 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {addressSaving ? (
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <Save size={14} />
                )}
                Save Address
              </button>
            </div>
          )}

          {activeTab === 'password' && (
            <div>
              <h3 className="font-serif text-white text-lg mb-6">Change Password</h3>
              <div className="max-w-md space-y-5">
                <div>
                  <label className={labelClass}>Current Password</label>
                  <input type="password" value={currentPassword} onChange={e => { setCurrentPassword(e.target.value); setPasswordError(''); }} placeholder="Enter current password" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>New Password</label>
                  <input type="password" value={newPassword} onChange={e => { setNewPassword(e.target.value); setPasswordError(''); }} placeholder="Enter new password (min 6 chars)" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Confirm New Password</label>
                  <input type="password" value={confirmPassword} onChange={e => { setConfirmPassword(e.target.value); setPasswordError(''); }} placeholder="Confirm new password" className={inputClass} />
                </div>

                {passwordError && (
                  <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                    <AlertCircle size={14} className="text-red-400 flex-shrink-0" />
                    <p className="text-red-400 font-serif text-sm">{passwordError}</p>
                  </div>
                )}

                <button
                  onClick={handleChangePassword}
                  disabled={passwordSaving}
                  className="px-6 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {passwordSaving ? (
                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <Lock size={14} />
                  )}
                  Change Password
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </WholesalePortalLayout>
  );
}
