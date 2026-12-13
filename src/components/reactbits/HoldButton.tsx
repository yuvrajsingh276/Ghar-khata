import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Trash2 } from '../SolidIcons';

interface HoldButtonProps {
  label: string;
  holdingLabel?: string;
  onComplete: () => void | Promise<void>;
  durationMs?: number;
  icon?: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

/**
 * React Bits-style HoldButton for destructive actions (e.g. Hold to Delete / Remove).
 * Fills smoothly left-to-right while pressed and triggers `onComplete` at 100%.
 */
export const HoldButton: React.FC<HoldButtonProps> = ({
  label,
  holdingLabel,
  onComplete,
  durationMs = 1000,
  icon,
  className = '',
  disabled = false,
}) => {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [completed, setCompleted] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const stopHold = useCallback((reset = true) => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    if (reset) setProgress(0);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startHold = useCallback(() => {
    if (disabled || completed || holding) return;
    setHolding(true);
    startRef.current = performance.now();

    const step = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setProgress(pct);

      if (pct >= 100) {
        stopHold(false);
        setCompleted(true);
        void onComplete();
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [completed, disabled, durationMs, holding, onComplete, stopHold]);

  const activeLabel = holding && holdingLabel ? holdingLabel : label;
  const iconNode = icon ?? <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />;

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={() => !completed && stopHold(true)}
      onPointerLeave={() => !completed && stopHold(true)}
      onPointerCancel={() => !completed && stopHold(true)}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          if (!completed) stopHold(true);
        }
      }}
      aria-label={label}
      className={`relative overflow-hidden select-none touch-none min-h-[44px] rounded-full border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-[#201E29] text-xs font-heading font-semibold transition-transform active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:pointer-events-none ${className}`}
    >
      {/* Crimson fill progress layer */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-[#DC2626] transition-none pointer-events-none"
        style={{ width: `${progress}%` }}
      />

      {/* Base red label */}
      <span className="relative z-10 flex items-center justify-center gap-1.5 px-4 text-[#DC2626] dark:text-red-400">
        {iconNode}
        <span>{activeLabel}</span>
      </span>

      {/* White overlay label revealed as progress sweeps */}
      <span
        aria-hidden="true"
        className="absolute inset-0 z-20 flex items-center justify-center gap-1.5 px-4 text-white pointer-events-none"
        style={{ clipPath: `inset(0 ${Math.max(0, 100 - progress)}% 0 0)` }}
      >
        {iconNode}
        <span>{activeLabel}</span>
      </span>
    </button>
  );
};

export default HoldButton;
