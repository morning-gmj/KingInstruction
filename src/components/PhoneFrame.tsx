import React from 'react';

interface PhoneFrameProps {
  children: React.ReactNode;
  containerRef?: React.RefObject<HTMLDivElement>;
}

export const PhoneFrame: React.FC<PhoneFrameProps> = ({ children, containerRef }) => {
  return (
    <div className="min-h-[100dvh] h-[100dvh] w-full bg-[#050609] flex items-center justify-center sm:p-3 overflow-hidden">
      <div
        ref={containerRef}
        className="relative w-full h-full sm:w-[416px] sm:h-[min(868px,96dvh)] stone-bg sm:rounded-[30px] sm:border-[3px] sm:border-slate-700/80 sm:shadow-[0_0_50px_rgba(34,211,238,0.14),0_20px_60px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden"
      >
        {children}
      </div>
    </div>
  );
};
