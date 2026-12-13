import React, { useEffect, useState } from 'react';
import { Check, Copy, X } from './SolidIcons';
import { WhatsAppIcon } from './WhatsAppIcon';
import { QRCodeSVG } from 'qrcode.react';
import { useVault } from '../context/VaultContext';
import { getActiveMemberCount } from '../lib/supabase';

export const ShareModal: React.FC = () => {
  const { shareModalOpen, setShareModalOpen, vaultCode, vault, t, lang, showToast } = useVault();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!shareModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShareModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shareModalOpen, setShareModalOpen]);

  if (!shareModalOpen || !vaultCode) return null;

  const magicLink = `${window.location.origin}/?vault=${encodeURIComponent(vaultCode)}`;
  const familyName = vault?.family_name || 'Ghar Khata Family Vault';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(magicLink);
      setCopied(true);
      showToast(
        lang === 'hi'
          ? `वॉल्ट लिंक #${vaultCode} कॉपी हो गया!`
          : `Vault link #${vaultCode} copied to clipboard!`
      );
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(magicLink);
    }
  };

  const handleWhatsApp = () => {
    const message =
      lang === 'hi'
        ? `नमस्ते! हमारे ${familyName} में जुड़ें (बिना पासवर्ड)।\nपरिवार कोड: #${vaultCode}\nसीधा लिंक: ${magicLink}`
        : `Join our ${familyName} on Ghar Khata (no password needed).\nFamily Vault Code: #${vaultCode}\nMagic Link: ${magicLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      aria-labelledby="shareModalTitle"
      aria-modal="true"
      role="dialog"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setShareModalOpen(false);
      }}
    >
      <div className="max-w-[460px] w-full rounded-[20px] bg-white dark:bg-[#121118] p-6 shadow-2xl border border-[#EAEEF4] dark:border-[#22202B] space-y-5 relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="shareModalTitle" className="text-xl font-heading font-bold text-[#0F172A] dark:text-white">
              {t.shareModal.title}
            </h2>
            <p className="text-xs text-[#475569] dark:text-slate-400 mt-1 leading-normal">{t.shareModal.subtitle}</p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => setShareModalOpen(false)}
            className="min-h-[44px] min-w-[44px] rounded-full bg-slate-100 dark:bg-[#161B26] hover:bg-slate-200 dark:hover:bg-slate-800 text-[#475569] dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-[16px] bg-[#EFF4FF] dark:bg-[#201E29] border border-blue-200/80 dark:border-[#2E2B3A] p-4 text-center space-y-1.5">
          <span className="text-xs uppercase font-bold tracking-wider text-[#2B59F2] dark:text-[#60A5FA] block font-heading">
            {t.shareModal.activeCodeLabel}
          </span>
          <div className="text-2xl font-heading font-extrabold tabular-nums tracking-widest text-[#2B59F2] dark:text-[#60A5FA]">
            #{vaultCode}
          </div>
          <div className="pt-0.5">
            <span className="rounded-full inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
              <Check className="w-3.5 h-3.5 text-[#16A34A] dark:text-emerald-400" />
              <span>
                {t.activeBadge} • {getActiveMemberCount(vaultCode)} {t.shareModal.membersSynced}
              </span>
            </span>
          </div>
        </div>

        <div className="rounded-[16px] bg-[#F3F5F9] dark:bg-[#0C0B10] p-5 border border-[#EAEEF4] dark:border-[#22202B] flex flex-col items-center gap-3">
          <div className="p-2.5 rounded-[14px] bg-white border border-[#EAEEF4] shadow-xs inline-block">
            <QRCodeSVG value={magicLink} size={176} level="M" includeMargin={true} />
          </div>
          <p className="text-xs text-center text-[#475569] dark:text-slate-400 font-medium max-w-xs leading-normal">
            {t.shareModal.qrCaption}{' '}
            <strong className="text-[#0F172A] dark:text-white">{familyName}</strong>
          </p>
          <a
            href={magicLink}
            className="text-[11px] font-mono text-[#2563EB] dark:text-[#60A5FA] hover:underline break-all text-center"
          >
            {magicLink}
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="gk-btn-primary"
          >
            {copied ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
            <span>{copied ? t.shareModal.copied : t.shareModal.copyLink}</span>
          </button>

          <button
            type="button"
            onClick={handleWhatsApp}
            className="gk-btn-whatsapp"
          >
            <WhatsAppIcon className="w-4 h-4 shrink-0" inverse />
            <span>{t.shareModal.sendWhatsapp}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
