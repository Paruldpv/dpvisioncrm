
import React from 'react';

export const CompanyLogo: React.FC<{ className?: string, variant?: 'sidebar' | 'document' | 'icon-only' }> = ({ className = "h-12", variant = 'sidebar' }) => {
  const icon = (
    <svg viewBox="0 0 100 100" className="h-full w-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Stylized D (Purple) */}
      <path d="M25 20V80H50C65 80 75 70 75 50C75 30 65 20 50 20H25ZM35 30H50C60 30 65 38 65 50C65 62 60 70 50 70H35V30Z" fill="#612B52" />
      {/* Stylized P (Orange) nested/overlapping */}
      <path d="M45 45V90H55V72H65C75 72 82 65 82 58C82 51 75 45 65 45H45ZM55 52H65C68 52 72 54 72 58C72 62 68 65 65 65H55V52Z" fill="#F5821F" opacity="0.95" />
    </svg>
  );

  if (variant === 'icon-only') return <div className={className}>{icon}</div>;

  if (variant === 'document') {
    return (
      <div className={`flex flex-col items-center text-center ${className}`}>
        <div className="h-24 mb-4">{icon}</div>
        <div className="flex flex-col items-center">
          <span className="text-5xl font-black tracking-tight text-[#005B64] leading-none">DP Vision</span>
          <span className="text-2xl font-black tracking-[0.5em] text-[#F5821F] uppercase mt-3 mr-[-0.5em]">Analytics</span>
          <div className="w-48 h-1 bg-slate-900 mt-6 mb-2 opacity-10 rounded-full"></div>
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.25em]">
            Where Data & Automation Meets Vision.
          </span>
        </div>
      </div>
    );
  }

  // Sidebar variant (horizontal)
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="h-full py-1">{icon}</div>
      <div className="flex flex-col justify-center">
        <div className="flex items-baseline">
          <span className="text-xl font-black tracking-tighter text-[#005B64]">DP Vision</span>
        </div>
        <span className="text-[10px] font-black tracking-[0.4em] text-[#F5821F] uppercase leading-none mt-1">Analytics</span>
      </div>
    </div>
  );
};

export const LogoTagline: React.FC = () => (
  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] leading-tight">
    Where data & automation <br/> meets vision.
  </p>
);
