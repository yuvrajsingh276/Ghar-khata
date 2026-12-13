import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  AlertTriangle,
  Car,
  Check,
  CheckCircle2,
  Droplets,
  FileText,
  Phone,
  ShieldCheck,
  Volume2,
  WashingMachine,
  Zap,
} from './SolidIcons';
import { useVault } from '../context/VaultContext';
import { speakText } from '../lib/speech';
import { HouseholdRecord } from '../types/vault';
import SlideCommit from './reactbits/SlideCommit';

interface RecordCardProps {
  record: HouseholdRecord;
}

export const RecordCard: React.FC<RecordCardProps> = ({ record }) => {
  const { lang, t, vault, vaultCode, markRecordDone, showToast } = useVault();
  const [sendingAlert, setSendingAlert] = useState(false);
  const navigate = useNavigate();

  const title = lang === 'hi' && record.title_hi ? record.title_hi : record.title;
  const subCat =
    lang === 'hi' && record.sub_category_hi ? record.sub_category_hi : record.sub_category;
  const notes = lang === 'hi' && record.notes_hi ? record.notes_hi : record.notes;

  const isDone = record.status === 'paid' || record.status === 'renewed';
  const isActionableBillOrInsurance =
    record.category === 'bills' || record.category === 'insurance';

  const getCategoryIcon = () => {
    const iconBoxClass =
      'w-10 h-10 rounded-xl bg-slate-50 dark:bg-[#201E29] text-slate-700 dark:text-[#D4D2DF] border border-slate-200 dark:border-[#2E2B3A] flex items-center justify-center shrink-0';
    if (record.category === 'bills') {
      return (
        <div className={iconBoxClass}>
          <Zap className="w-5 h-5" aria-hidden="true" />
        </div>
      );
    }
    if (record.category === 'insurance') {
      return (
        <div className={iconBoxClass}>
          <Car className="w-5 h-5" aria-hidden="true" />
        </div>
      );
    }
    if (record.title.toLowerCase().includes('ro') || record.title.toLowerCase().includes('kent')) {
      return (
        <div className={iconBoxClass}>
          <Droplets className="w-5 h-5" aria-hidden="true" />
        </div>
      );
    }
    return (
      <div className={iconBoxClass}>
        {record.category === 'warranties' ? (
          <WashingMachine className="w-5 h-5" aria-hidden="true" />
        ) : (
          <ShieldCheck className="w-5 h-5" aria-hidden="true" />
        )}
      </div>
    );
  };

  const getStatusBadge = () => {
    const label = t.status[record.status] || t.status.active;
    if (record.status === 'overdue') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold mt-0.5 inline-flex items-center gap-1 bg-red-50 dark:bg-red-950/60 text-[#DC2626] dark:text-red-400 border border-red-200/80 dark:border-red-800">
          <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    }
    if (record.status === 'expires_today' || record.status === 'due_soon') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold mt-0.5 inline-flex items-center gap-1 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800">
          <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold mt-0.5 inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
        <CheckCircle2 className="w-3 h-3 text-[#16A34A] shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  };

  const handleListen = (e: React.MouseEvent) => {
    e.stopPropagation();
    const statusText = t.status[record.status].replace(/[⚠✓]/g, '').trim();
    const speech =
      lang === 'hi'
        ? `${title}। राशि ${record.amount} रुपये। अंतिम या समाप्ति तिथि ${record.due_or_expiry_date}। स्थिति ${statusText}।`
        : `${title}. Amount ${record.amount} rupees. Due or expiry date ${record.due_or_expiry_date}. Status is ${statusText}.`;
    speakText(speech, lang);
    showToast(lang === 'hi' ? 'रिकॉर्ड विवरण सुनाया जा रहा है...' : 'Reading record aloud...');
  };

  const openDetail = () => {
    const suffix = vaultCode ? `?vault=${encodeURIComponent(vaultCode)}` : '';
    navigate(`/record/${encodeURIComponent(record.id)}${suffix}`);
  };

  return (
    <article
      onClick={openDetail}
      className="gk-card p-5 flex flex-col justify-between gap-4 transition-colors duration-200 hover:border-[#2563EB]/40 cursor-pointer"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {getCategoryIcon()}
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#475569] dark:text-slate-400 block uppercase tracking-wider truncate">
                {subCat}
              </span>
              {getStatusBadge()}
            </div>
          </div>

          <button
            type="button"
            onClick={handleListen}
            aria-label={t.actions.listen}
            title={t.actions.listen}
            className="gk-btn-audio shrink-0"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>

        <div>
          <h3 className="text-base font-heading font-bold text-[#0F172A] dark:text-white leading-snug">{title}</h3>
          <p className="text-base font-bold text-[#0F172A] dark:text-slate-100 mt-1 tabular-nums">
            ₹{record.amount.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5 font-medium tabular-nums truncate">
            {record.provider} • {record.consumer_or_policy_no}
          </p>
          {notes && <p className="text-xs text-[#475569] dark:text-slate-400 mt-1 line-clamp-1">{notes}</p>}
        </div>
      </div>

      <div
        className="pt-3.5 border-t border-dashed border-gray-200 dark:border-[#221E2F] flex flex-col gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        {isActionableBillOrInsurance ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#475569] dark:text-slate-400 uppercase font-bold">
                {record.category === 'insurance' ? 'Renewal' : 'Due Date'}
              </span>
              <span
                className={`text-sm font-bold tabular-nums whitespace-nowrap ${
                  isDone ? 'text-[#16A34A] dark:text-emerald-400' : 'text-[#DC2626] dark:text-red-400'
                }`}
              >
                {record.due_or_expiry_date}
              </span>
            </div>

            {isDone ? (
              <button
                type="button"
                onClick={openDetail}
                className="gk-btn-pdf w-full"
              >
                <FileText className="w-4 h-4" />
                <span>{t.actions.viewBillPdf}</span>
              </button>
            ) : (
              <div className="flex flex-col items-center gap-2.5 w-full">
                <SlideCommit
                  label={record.category === 'insurance' ? t.actions.renewToday : t.actions.markPaid}
                  doneLabel={
                    record.category === 'insurance' ? t.actions.renewedDone : t.actions.paidDone
                  }
                  onConfirm={() => markRecordDone(record)}
                  trackColor="#EFF4FF"
                  handleColor="#2563EB"
                  successColor="#16A34A"
                  width={236}
                  height={44}
                  radius={9999}
                />
                {vault?.recovery_whatsapp && (
                  <button
                    type="button"
                    disabled={sendingAlert}
                    onClick={async () => {
                      setSendingAlert(true);
                      try {
                        const resp = await fetch('/api/send-whatsapp', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            phone: vault.recovery_whatsapp,
                            familyName: vault.family_name || 'Family Audit',
                            itemTitle: title,
                            expiryDate: record.due_or_expiry_date,
                            amount: record.amount,
                          }),
                        });
                        const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
                        if (!resp.ok || !data.ok) {
                          throw new Error(data.error || 'Failed to send WhatsApp alert');
                        }
                        showToast(
                          lang === 'hi'
                            ? `${title} का WhatsApp अलर्ट भेजा गया!`
                            : `WhatsApp alert sent for ${title}!`
                        );
                      } catch (err) {
                        showToast(err instanceof Error ? err.message : 'Unable to send WhatsApp alert');
                      } finally {
                        setSendingAlert(false);
                      }
                    }}
                    className="w-full min-h-[36px] rounded-full bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-[#16A34A] dark:text-emerald-400 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5" />
                    <span>
                      {sendingAlert
                        ? lang === 'hi'
                          ? 'भेजा जा रहा है...'
                          : 'Sending...'
                        : lang === 'hi'
                        ? 'WhatsApp अलर्ट भेजें'
                        : 'Send Test WhatsApp Alert'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center justify-between gap-2.5 w-full">
            {record.helpline_number && (
              <a
                href={`tel:${record.helpline_number}`}
                className="gk-btn-secondary flex-1 whitespace-nowrap text-xs px-3"
              >
                <Phone className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400 shrink-0" />
                <span>{t.actions.callService}</span>
              </a>
            )}
            <button
              type="button"
              onClick={openDetail}
              className="gk-btn-pdf flex-1 whitespace-nowrap text-xs px-3"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>{t.actions.invoicePdf}</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
};
