import React from 'react';

interface AppLogoProps {
  size?: number;
  className?: string;
}

export const AppLogo: React.FC<AppLogoProps> = ({ size = 48, className = '' }) => {
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative flex items-center justify-center rounded-[24%] overflow-hidden border border-white/10 shadow-[0_8px_24px_rgba(10,132,255,0.22)] ${className}`}
    >
      <img
        src="./icon.svg"
        alt="Meric's Workout Logo"
        className="w-full h-full object-cover select-none"
        draggable={false}
      />
    </div>
  );
};
