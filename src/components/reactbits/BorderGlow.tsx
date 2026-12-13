import React from 'react';

interface BorderGlowProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  glowColor?: string;
  glowAccent?: string;
  durationSec?: number;
}

/**
 * React Bits-style BorderGlow wrapper with smooth ambient light-ray border
 * animation (zero mouse-tracking, respects prefers-reduced-motion).
 */
export const BorderGlow: React.FC<BorderGlowProps> = ({
  children,
  className = '',
  innerClassName = '',
  glowColor = 'rgba(37, 99, 235, 0.35)',
  glowAccent = 'rgba(147, 197, 253, 0.75)',
  durationSec = 6,
}) => {
  return (
    <div
      className={`gk-border-glow relative rounded-[22px] p-[1.5px] ${className}`}
      style={
        {
          '--gk-glow-color': glowColor,
          '--gk-glow-accent': glowAccent,
          '--gk-glow-duration': `${durationSec}s`,
        } as React.CSSProperties
      }
    >
      <div className={`relative z-10 rounded-[20.5px] h-full w-full ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
};

export default BorderGlow;
