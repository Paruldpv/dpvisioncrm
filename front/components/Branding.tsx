import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  align?: 'center' | 'left';
}

export const CompanyLogo: React.FC<LogoProps> = ({ size = 'md', showTagline = false, align = 'center' }) => {
  const dimensions = size === 'sm' ? { w: 100, h: 80 } : size === 'lg' ? { w: 360, h: 300 } : { w: 240, h: 200 };

  return (
    <div className={`flex flex-col ${align === 'center' ? 'items-center' : 'items-start'} select-none`}>
      <svg width={dimensions.w} height={dimensions.h} viewBox="0 0 300 250" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M105 50H145C168 50 188 70 188 95V115C188 140 168 160 145 160H105V50Z" fill="#5C2D51" />
        <path d="M125 72V138C125 138 168 138 168 105C168 72 125 72 125 72Z" fill="white" />
        <path d="M165 110H200C215 110 225 120 225 135V150C225 165 215 175 200 175H165V110Z" fill="#F3921F" />
        <path d="M165 110V195" stroke="#F3921F" strokeWidth="16" />
        <path d="M181 126C181 126 209 126 209 142.5C209 159 181 159 181 159V126Z" fill="white" />
        <text x="150" y="218" textAnchor="middle" fill="#005F6B" style={{ font: 'bold 36px Inter, sans-serif' }}>DP Vision</text>
        <text x="150" y="242" textAnchor="middle" fill="#F3921F" style={{ font: '900 16px Inter, sans-serif', letterSpacing: '0.4em', textTransform: 'uppercase' }}>Analytics</text>
      </svg>
      {showTagline && (
        <div className="mt-4 text-center">
          <p className="text-[10px] font-medium text-slate-500 uppercase tracking-[0.2em] leading-relaxed">
            Where Data & Automation<br />Meets Vision.
          </p>
        </div>
      )}
    </div>
  );
};

export const LogoMark: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 15H45C60 15 72 27 72 42V55C72 70 60 82 45 82H20V15Z" fill="#5C2D51" />
    <path d="M32 28C32 28 58 28 58 48C58 68 32 68 32 68V28Z" fill="white" />
    <path d="M55 45H80C90 45 98 53 98 63V72C98 82 90 90 80 90H55V45Z" fill="#F3921F" />
    <path d="M55 45V98" stroke="#F3921F" strokeWidth="12" />
    <path d="M67 56C67 56 86 56 86 67.5C86 79 67 79 67 79V56Z" fill="white" />
  </svg>
);
