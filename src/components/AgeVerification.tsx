import React, { useState, useEffect } from 'react';

const AgeVerification: React.FC = () => {
  const [show, setShow] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const verified = sessionStorage.getItem('webbs_age_verified');
    if (!verified) setShow(true);
  }, []);

  const handleVerify = () => {
    setFadeOut(true);
    setTimeout(() => {
      sessionStorage.setItem('webbs_age_verified', 'true');
      setShow(false);
    }, 500);
  };

  const handleDeny = () => {
    window.location.href = 'https://www.google.com';
  };

  if (!show) return null;

  return (
    <div className={`fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md transition-opacity duration-500 ${fadeOut ? 'opacity-0' : 'opacity-100'}`}>
      {/* Background texture */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23C9A961' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
      </div>

      <div className="relative max-w-md w-full mx-4">
        {/* Ornamental border */}
        <div className="absolute inset-0 border border-[#C9A961]/30 rounded-lg" />
        <div className="absolute inset-[3px] border border-[#C9A961]/15 rounded-lg" />

        <div className="relative bg-gradient-to-b from-[#1A1A1A] to-[#0D0D0D] rounded-lg p-10 text-center">
          {/* Gold ornament top */}
          <div className="flex justify-center mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-[1px] bg-gradient-to-r from-transparent to-[#C9A961]" />
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 0L10 6L16 8L10 10L8 16L6 10L0 8L6 6L8 0Z" fill="#C9A961" />
              </svg>
              <div className="w-12 h-[1px] bg-gradient-to-l from-transparent to-[#C9A961]" />
            </div>
          </div>

          {/* Logo */}
          <img
            src="https://d64gsuwffb70l.cloudfront.net/68805874dfbe753c68dde7b4_1773114209637_f612f17e.png"
            alt="Webb's Cigars"
            className="w-48 mx-auto mb-8"
          />

          <h2 className="font-serif text-2xl text-[#C9A961] mb-4 tracking-wide">AGE VERIFICATION</h2>

          <p className="text-[#D4C5A9] font-serif text-sm leading-relaxed mb-8">
            You must be 21 years of age or older to enter this site.
          </p>

          <div className="flex gap-4 justify-center">
            <button
              onClick={handleVerify}
              className="px-8 py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold tracking-widest text-sm rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all duration-300 uppercase hover:shadow-[0_0_20px_rgba(201,169,97,0.3)]"
            >
              I Am 21+
            </button>
            <button
              onClick={handleDeny}
              className="px-8 py-3.5 border border-[#3E2723] text-[#8B7355] font-serif tracking-widest text-sm rounded hover:border-[#C9A961]/50 hover:text-[#C9A961] transition-all duration-300 uppercase"
            >
              I Am Not
            </button>
          </div>

          {/* Gold ornament bottom */}
          <div className="flex justify-center mt-8">
            <div className="flex items-center gap-3">
              <div className="w-12 h-[1px] bg-gradient-to-r from-transparent to-[#C9A961]" />
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 0L10 6L16 8L10 10L8 16L6 10L0 8L6 6L8 0Z" fill="#C9A961" />
              </svg>
              <div className="w-12 h-[1px] bg-gradient-to-l from-transparent to-[#C9A961]" />
            </div>
          </div>

          <div className="mt-6 space-y-1">
            <p className="text-[#C9A961]/40 text-xs font-serif tracking-[0.3em] uppercase">Webb's Cigars Inc.</p>
            <p className="text-[#5A4A3A] text-[10px] font-serif italic">Hand Rolled in Texas &bull; DAMNEAR PERFECT</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgeVerification;
