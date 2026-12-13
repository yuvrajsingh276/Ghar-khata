import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CalendarPlus,
  Check,
  ChevronLeft,
  Clock,
  Download,
  FileText,
  Folder,
  IndianRupee,
  Minus,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Volume2,
} from '../components/SolidIcons';
import HoldButton from '../components/reactbits/HoldButton';
import SlideCommit from '../components/reactbits/SlideCommit';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { useVault } from '../context/VaultContext';
import { speakText } from '../lib/speech';

export const RecordDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    records,
    vaultCode,
    t,
    lang,
    markRecordDone,
    extendRenewal,
    removeRecord,
    updateRecordNotesOrLocation,
    showToast,
  } = useVault();
  const navigate = useNavigate();

  const [zoom, setZoom] = useState(100);
  const [editingLocation, setEditingLocation] = useState(false);
  const [locationDraft, setLocationDraft] = useState('');

  const record = records.find((r) => r.id === id) || records[0];

  if (!record) {
    return (
      <div className="bg-white rounded-[12px] p-8 border border-[#E2E8F0] text-center space-y-4">
        <p className="text-sm text-[#475569]">Record not found.</p>
        <button
          type="button"
          onClick={() => navigate(`/?vault=${encodeURIComponent(vaultCode || '')}`)}
          className="min-h-[44px] px-5 rounded-[8px] bg-[#1E3A8A] text-white text-sm font-bold cursor-pointer"
        >
          {t.detail.backToDashboard}
        </button>
      </div>
    );
  }

  const title = lang === 'hi' && record.title_hi ? record.title_hi : record.title;
  const subCat =
    lang === 'hi' && record.sub_category_hi ? record.sub_category_hi : record.sub_category;
  const notes = lang === 'hi' && record.notes_hi ? record.notes_hi : record.notes;
  const isDone = record.status === 'paid' || record.status === 'renewed';

  const handleListen = () => {
    const statusText = t.status[record.status].replace(/[⚠✓]/g, '').trim();
    const speech =
      lang === 'hi'
        ? `${title}। प्रदाता ${record.provider}। राशि ${record.amount} रुपये। अंतिम या समाप्ति तिथि ${record.due_or_expiry_date}। स्थिति ${statusText}।`
        : `${title}. Provider ${record.provider}. Amount ${record.amount} rupees. Due or expiry date ${record.due_or_expiry_date}. Status is ${statusText}.`;
    speakText(speech, lang);
    showToast(lang === 'hi' ? 'रिकॉर्ड विवरण सुनाया जा रहा है...' : 'Reading details aloud...');
  };

  const handleDownloadPdf = () => {
    if (record.file_url) {
      const a = document.createElement('a');
      a.href = record.file_url;
      a.download = record.file_name || `${record.title}.pdf`;
      a.click();
      return;
    }
    // Generate a clean printable text/html invoice summary download when no uploaded file exists
    const content = `Ghar Khata Smart Family Vault (#${vaultCode})\nItem: ${record.title}\nProvider: ${record.provider}\nAmount: ₹${record.amount}\nConsumer/Policy No: ${record.consumer_or_policy_no}\nDate: ${record.due_or_expiry_date}\nLocation: ${record.physical_location || 'N/A'}\nNotes: ${record.notes || ''}\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${record.title.replace(/\s+/g, '_')}_Summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      lang === 'hi' ? 'दस्तावेज़ सारांश डाउनलोड हो गया' : 'Downloaded document summary'
    );
  };

  const handleShareWhatsApp = () => {
    const msg =
      lang === 'hi'
        ? `घरखाता रिकॉर्ड (#${vaultCode}):\n${title}\nराशि: ₹${record.amount.toLocaleString('en-IN')}\nतिथि: ${record.due_or_expiry_date}\nनंबर: ${record.consumer_or_policy_no}`
        : `GharKhata Record (#${vaultCode}):\n${title}\nAmount: ₹${record.amount.toLocaleString('en-IN')}\nDate: ${record.due_or_expiry_date}\nRef: ${record.consumer_or_policy_no}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const handleDelete = async () => {
    await removeRecord(record.id);
    navigate(`/?vault=${encodeURIComponent(vaultCode || '')}`);
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="gk-card p-5 sm:p-6">
        <button
          type="button"
          onClick={() => navigate(`/?vault=${encodeURIComponent(vaultCode || '')}`)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:underline mb-3 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{t.detail.backToDashboard}</span>
        </button>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-[#F4F3F8] tracking-tight font-heading">
                {title}
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 dark:bg-[#201E29] text-[#1E3A8A] dark:text-[#93C5FD] border border-blue-200 dark:border-[#2E2B3A]">
                {subCat}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                  record.status === 'overdue'
                    ? 'bg-red-100 dark:bg-[#201E29] text-[#DC2626] dark:text-red-400 border-red-200 dark:border-[#2E2B3A]'
                    : record.status === 'expires_today' || record.status === 'due_soon'
                    ? 'bg-amber-50 dark:bg-[#201E29] text-amber-800 dark:text-amber-300 border-amber-200 dark:border-[#2E2B3A]'
                    : 'bg-emerald-100 dark:bg-[#201E29] text-emerald-800 dark:text-emerald-400 border-emerald-200 dark:border-[#2E2B3A]'
                }`}
              >
                {t.status[record.status]}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-[#8F8C9E] font-medium mt-1">
              {record.provider} •{' '}
              <span className="font-bold text-slate-900 dark:text-[#F4F3F8] tabular-nums">
                {record.consumer_or_policy_no}
              </span>{' '}
              •{' '}
              <span className="font-bold text-slate-900 dark:text-[#F4F3F8] tabular-nums">
                {record.due_or_expiry_date}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleListen}
            aria-label={t.actions.listen}
            className="gk-btn-audio px-4 text-sm font-semibold"
          >
            <Volume2 className="w-5 h-5" />
            <span>{t.actions.listen}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Zoomable Document Preview + Crimson PDF + WhatsApp Share */}
        <div className="lg:col-span-7 gk-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#22202B] pb-3 gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-5 h-5 text-[#1E3A8A] dark:text-[#93C5FD] shrink-0" />
              <span className="font-bold text-slate-900 dark:text-[#F4F3F8] text-sm truncate">
                {t.detail.uploadedDoc}
              </span>
              {record.file_name && (
                <span className="text-xs text-slate-500 dark:text-[#8F8C9E] font-mono truncate">
                  ({record.file_name})
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] rounded-[8px] p-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(70, z - 10))}
                aria-label="Zoom out"
                className="min-h-[36px] min-w-[36px] rounded-[6px] flex items-center justify-center hover:bg-white dark:hover:bg-[#2A2736] text-slate-900 dark:text-[#F4F3F8] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-bold text-slate-900 dark:text-[#F4F3F8] tabular-nums">{zoom}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(150, z + 10))}
                aria-label="Zoom in"
                className="min-h-[36px] min-w-[36px] rounded-[6px] flex items-center justify-center hover:bg-white dark:hover:bg-[#2A2736] text-slate-900 dark:text-[#F4F3F8] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Preview Canvas */}
          <div className="bg-[#F8FAFC] dark:bg-[#201E29] rounded-[12px] p-5 border border-[#E2E8F0] dark:border-[#2E2B3A] overflow-auto max-h-[460px]">
            <div
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
              className="transition-transform duration-200"
            >
              {record.file_url && record.file_type?.startsWith('image/') ? (
                <img
                  src={record.file_url}
                  alt={title}
                  className="mx-auto rounded-[8px] border border-[#E2E8F0] dark:border-[#22202B] bg-white dark:bg-[#121118] max-w-full"
                />
              ) : (
                <div className="bg-white dark:bg-[#121118] rounded-[12px] p-5 border border-[#E2E8F0] dark:border-[#22202B] shadow-xs space-y-4">
                  <div className="flex items-start justify-between border-b border-[#E2E8F0] dark:border-[#22202B] pb-3 gap-2">
                    <div>
                      <div className="text-xs font-extrabold uppercase text-slate-900 dark:text-[#F4F3F8] tracking-wide">
                        {record.provider}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-[#8F8C9E] mt-0.5">{subCat}</div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-blue-50 dark:bg-[#201E29] text-[#1E3A8A] dark:text-[#93C5FD] border border-blue-200 dark:border-[#2E2B3A]">
                      {t.activeBadge}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-[8px] bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] space-y-1">
                      <div className="text-slate-500 dark:text-[#8F8C9E]">
                        {t.scan.consumerNo}:{' '}
                        <strong className="text-slate-900 dark:text-[#F4F3F8] tabular-nums">
                          {record.consumer_or_policy_no}
                        </strong>
                      </div>
                      <div className="text-slate-500 dark:text-[#8F8C9E]">
                        {t.scan.helpline}:{' '}
                        <strong className="text-slate-900 dark:text-[#F4F3F8] tabular-nums">
                          {record.helpline_number || '—'}
                        </strong>
                      </div>
                    </div>
                    <div className="p-3 rounded-[8px] bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] space-y-1">
                      <div className="text-slate-500 dark:text-[#8F8C9E]">
                        {t.scan.dueDate}:{' '}
                        <strong className="text-[#DC2626] dark:text-red-400 tabular-nums">
                          {record.due_or_expiry_date}
                        </strong>
                      </div>
                      <div className="text-slate-500 dark:text-[#8F8C9E]">
                        Vault ID: <strong className="text-slate-900 dark:text-[#F4F3F8]">#{vaultCode}</strong>
                      </div>
                    </div>
                  </div>

                  {notes && (
                    <div className="p-3 rounded-[8px] bg-slate-50 dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] text-xs text-slate-600 dark:text-[#8F8C9E]">
                      {notes}
                    </div>
                  )}

                  <div className="bg-white dark:bg-[#201E29] rounded-[8px] p-3.5 border border-[#E2E8F0] dark:border-[#2E2B3A] flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-bold text-slate-500 dark:text-[#8F8C9E] uppercase">
                        {t.detail.totalAmount}
                      </div>
                      <div className="text-2xl font-extrabold text-[#1E3A8A] dark:text-[#93C5FD] tabular-nums">
                        ₹{record.amount.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#16A34A]">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Ghar Khata Verified</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Row: Crimson Red Download PDF + Emerald Green Share on WhatsApp */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="gk-btn-pdf"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{t.actions.downloadInvoicePdf}</span>
            </button>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="gk-btn-whatsapp"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" inverse />
              <span>{t.actions.shareOnWhatsapp}</span>
            </button>
          </div>
        </div>

        {/* Right: Metadata, Quick Renewal Chips, Non-Transactional Mark Paid, Call Service, Delete */}
        <div className="lg:col-span-5 gk-card p-6 space-y-5">
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#8F8C9E]">
              {t.detail.summaryTitle}
            </h2>
            <div className="p-4 rounded-[12px] bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A]">
              <div className="text-xs text-slate-500 dark:text-[#8F8C9E] font-semibold inline-flex items-center gap-1.5">
                <IndianRupee className="w-3.5 h-3.5 text-slate-500 dark:text-[#D4D2DF]" aria-hidden="true" />
                <span>{t.detail.totalAmount}</span>
              </div>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-[#F4F3F8] tabular-nums mt-1">
                ₹{record.amount.toLocaleString('en-IN')}
              </div>
              <div className="mt-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-white dark:bg-[#121118] text-slate-900 dark:text-[#D4D2DF] border border-[#E2E8F0] dark:border-[#22202B]">
                  {t.status[record.status]}
                </span>
              </div>
            </div>
          </div>

          {/* Physical Document Location */}
          <div className="p-3.5 rounded-[12px] bg-blue-50/70 dark:bg-[#201E29] border border-blue-200 dark:border-[#2E2B3A] space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-[#8F8C9E] uppercase tracking-wider">
              <span>{t.detail.physicalLocation}</span>
              <button
                type="button"
                onClick={() => {
                  setLocationDraft(record.physical_location || '');
                  setEditingLocation((v) => !v);
                }}
                className="text-[#1E3A8A] dark:text-[#93C5FD] hover:underline flex items-center gap-1 font-semibold text-xs cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            </div>
            {editingLocation ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={locationDraft}
                  onChange={(e) => setLocationDraft(e.target.value)}
                  className="min-h-[44px] flex-1 rounded-[8px] border border-[#E2E8F0] dark:border-[#2E2B3A] bg-white dark:bg-[#121118] text-slate-900 dark:text-[#F4F3F8] px-3 text-sm"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await updateRecordNotesOrLocation(record.id, locationDraft);
                    setEditingLocation(false);
                  }}
                  className="min-h-[44px] px-3 rounded-[8px] bg-[#1E3A8A] text-white text-xs font-bold cursor-pointer"
                >
                  Save
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-[#F4F3F8]">
                <Folder className="w-4 h-4 text-[#1E3A8A] dark:text-[#93C5FD] shrink-0" />
                <span>{record.physical_location || 'Almirah Blue File'}</span>
              </div>
            )}
          </div>

          {/* Quick Renewal Extension Chips */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#8F8C9E]">
              {t.detail.quickRenewal}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => extendRenewal(record, 'month')}
                className="gk-btn-secondary text-xs"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>{t.detail.plus1Month}</span>
              </button>
              <button
                type="button"
                onClick={() => extendRenewal(record, 'year')}
                className="gk-btn-secondary text-xs"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>{t.detail.plus1Year}</span>
              </button>
            </div>
          </div>

          {/* Primary Actions (Strictly Non-Transactional) */}
          <div className="space-y-3 pt-1">
            {!isDone && (
              <div className="flex justify-center">
                <SlideCommit
                  label={record.category === 'insurance' ? t.actions.renewToday : t.actions.markPaid}
                  doneLabel={
                    record.category === 'insurance' ? t.actions.renewedDone : t.actions.paidDone
                  }
                  onConfirm={() => markRecordDone(record)}
                  trackColor="#F1F5F9"
                  handleColor="#2563EB"
                  successColor="#16A34A"
                  width={260}
                  height={46}
                  radius={9999}
                />
              </div>
            )}

            {record.helpline_number && (
              <a
                href={`tel:${record.helpline_number}`}
                className="gk-btn-outline-indigo w-full"
              >
                <Phone className="w-4 h-4" />
                <span>
                  {t.actions.callService} ({record.helpline_number})
                </span>
              </a>
            )}

            <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#22202B]">
              <HoldButton
                label={lang === 'hi' ? 'हटाने के लिए दबाए रखें' : 'Hold to Delete Record'}
                holdingLabel={lang === 'hi' ? 'दबाए रखें...' : 'Keep holding...'}
                onComplete={handleDelete}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Purchased Items Breakdown (for itemized bills) */}
      {record.items && record.items.length > 0 && (
        <section className="gk-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-[#F4F3F8] flex items-center gap-2 font-heading">
              <FileText className="w-5 h-5 text-[#1E3A8A] dark:text-[#93C5FD]" />
              <span>
                {lang === 'hi' ? 'खरीदे गए आइटम्स की सूची' : 'Purchased Items Breakdown'} (
                {record.items.length})
              </span>
            </h3>
            <span className="text-xs font-bold text-[#1E3A8A] dark:text-[#93C5FD] bg-[#EEF2FF] dark:bg-[#201E29] px-3 py-1 rounded-full tabular-nums">
              {lang === 'hi' ? 'कुल भुगतान' : 'Net Payable'}: ₹{record.amount.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="overflow-x-auto rounded-[12px] border border-[#E2E8F0] dark:border-[#2E2B3A]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-[#201E29] border-b border-[#E2E8F0] dark:border-[#2E2B3A] text-xs uppercase tracking-wider text-slate-500 dark:text-[#8F8C9E]">
                  <th className="py-2.5 px-4 font-bold">{lang === 'hi' ? 'आइटम' : 'Item'}</th>
                  <th className="py-2.5 px-3 font-bold text-right">{lang === 'hi' ? 'मात्रा' : 'Qty'}</th>
                  <th className="py-2.5 px-3 font-bold text-right">{lang === 'hi' ? 'दर' : 'Rate'}</th>
                  <th className="py-2.5 px-4 font-bold text-right">{lang === 'hi' ? 'राशि' : 'Amount'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#2E2B3A]">
                {record.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-[#201E29]/60">
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-[#F4F3F8]">
                      {item.name}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-600 dark:text-[#D4D2DF] tabular-nums">
                      {item.qty}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-600 dark:text-[#D4D2DF] tabular-nums">
                      ₹{item.price.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-slate-900 dark:text-[#F4F3F8] tabular-nums">
                      ₹{item.amount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Payment & Service History Timeline */}
      <section className="gk-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-[#F4F3F8] flex items-center gap-2 font-heading">
            <Clock className="w-5 h-5 text-[#1E3A8A] dark:text-[#93C5FD]" />
            <span>{t.detail.historyTitle}</span>
          </h3>
          <span className="text-xs font-semibold text-slate-500 dark:text-[#8F8C9E]">
            {t.detail.syncedAcross} #{vaultCode}
          </span>
        </div>

        {!record.history || record.history.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-[#8F8C9E]">{t.detail.noHistory}</p>
        ) : (
          <div className="space-y-3">
            {record.history.map((h) => (
              <div
                key={h.id}
                className="flex items-start gap-3 p-3.5 rounded-[12px] bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A]"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                    h.type === 'scan' ? 'bg-[#1E3A8A] dark:bg-[#60A5FA]' : 'bg-[#16A34A]'
                  }`}
                />
                <div className="flex-1 min-w-0 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm text-slate-900 dark:text-[#F4F3F8]">
                    <strong className="font-bold tabular-nums">{h.date}</strong> —{' '}
                    {lang === 'hi' && h.descriptionHi ? h.descriptionHi : h.description}
                    {h.reference && (
                      <span className="font-mono text-xs text-slate-500 dark:text-[#8F8C9E] ml-2">
                        • {h.reference}
                      </span>
                    )}
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-[#121118] text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-[#22202B] shrink-0 inline-flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    <span>{lang === 'hi' && h.badgeHi ? h.badgeHi : h.badge}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
