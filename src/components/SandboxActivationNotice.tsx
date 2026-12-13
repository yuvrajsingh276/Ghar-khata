import React, { useState } from 'react';
import { Check, Copy } from './SolidIcons';
import { WhatsAppIcon } from './WhatsAppIcon';

const JOIN_CODE = 'join twilio-trial';
const SANDBOX_WA_URL = 'https://wa.me/17372508034?text=join%20twilio-trial';

export const SandboxActivationNotice: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JOIN_CODE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className={`mt-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 px-3 py-2.5 text-[11px] text-slate-700 dark:text-slate-300 space-y-2 ${className}`}
    >
      <div className="flex items-start gap-2 leading-relaxed">
        <WhatsAppIcon className="w-3.5 h-3.5 text-[#16A34A] dark:text-emerald-400 shrink-0 mt-0.5" />
        <span>
          <strong className="font-semibold text-slate-900 dark:text-white">Demo Activation:</strong>{' '}
          Send <code className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 font-mono text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">{JOIN_CODE}</code>{' '}
          to <span className="font-mono font-semibold">+1 737 250 8034</span> on WhatsApp once to receive alerts.
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2 pl-5">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/50 transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[#16A34A]" />
              <span className="text-[#16A34A]">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3 text-slate-500 dark:text-slate-400" />
              <span>Copy &ldquo;{JOIN_CODE}&rdquo;</span>
            </>
          )}
        </button>
        <a
          href={SANDBOX_WA_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-[10px] font-semibold transition-colors"
        >
          <WhatsAppIcon className="w-3 h-3" inverse />
          <span>Open WhatsApp</span>
        </a>
      </div>
    </div>
  );
};
