import React from 'react';
import socialLinks, { type SocialLink } from '@/config/socialLinks';

interface SocialIconsProps {
  /** 'sm' = 32px buttons, 'md' = 40px, 'lg' = 44px */
  size?: 'sm' | 'md' | 'lg';
  /** Visual style variant */
  variant?: 'ghost' | 'outlined' | 'filled';
  /** Override gap between icons (Tailwind class) */
  gap?: string;
  /** Additional wrapper className */
  className?: string;
}

const sizeMap = {
  sm: { btn: 'w-8 h-8', icon: 14 },
  md: { btn: 'w-10 h-10', icon: 17 },
  lg: { btn: 'w-11 h-11', icon: 20 },
};

const SocialIcons: React.FC<SocialIconsProps> = ({
  size = 'md',
  variant = 'outlined',
  gap = 'gap-3',
  className = '',
}) => {
  const { btn, icon } = sizeMap[size];

  const baseClasses = `${btn} rounded-full flex items-center justify-center transition-all duration-300 group`;

  const variantClasses = {
    ghost:
      'text-[#8B7355] hover:text-[#C9A961] hover:bg-[#C9A961]/10',
    outlined:
      'border border-[#3E2723]/60 text-[#8B7355] hover:border-[#C9A961]/60 hover:text-[#C9A961] hover:bg-[#C9A961]/5',
    filled:
      'bg-[#C9A961]/10 border border-[#C9A961]/20 text-[#C9A961] hover:bg-[#C9A961]/20 hover:border-[#C9A961]/40 hover:scale-110',
  };

  return (
    <div className={`flex items-center ${gap} ${className}`}>
      {socialLinks.map((link: SocialLink) => (
        <a
          key={link.name}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={link.ariaLabel}
          title={link.name}
          className={`${baseClasses} ${variantClasses[variant]}`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width={icon}
            height={icon}
            viewBox="0 0 24 24"
            fill="currentColor"
            className="transition-transform duration-300 group-hover:scale-110"
          >
            <path d={link.iconPath} />
            {link.iconPath2 && <path d={link.iconPath2} />}
          </svg>
        </a>
      ))}
    </div>
  );
};

export default SocialIcons;
