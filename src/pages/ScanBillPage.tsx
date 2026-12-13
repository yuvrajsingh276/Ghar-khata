import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  FolderKanban,
  Hash,
  IndianRupee,
  Loader2,
  MapPin,
  Pencil,
  PhoneCall,
  RefreshCw,
  Tag,
  Upload,
} from '../components/SolidIcons';
import BorderGlow from '../components/reactbits/BorderGlow';
import { useVault } from '../context/VaultContext';
import { extractBillWithGemini } from '../lib/gemini';
import { compressImageFile } from '../lib/imageCompression';
import { uploadDocument } from '../lib/supabase';
import { BillLineItem, ExtractedBillData, HouseholdRecord, RecordCategory } from '../types/vault';

export const ScanBillPage: React.FC = () => {
  const { vaultCode, t, lang, saveNewRecord, showToast } = useVault();
  const navigate = useNavigate();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [confidence, setConfidence] = useState<number>(98);

  const [form, setForm] = useState<{
    itemName: string;
    category: RecordCategory;
    provider: string;
    amount: string;
    dueDate: string;
    consumerNo: string;
    helpline: string;
    notes: string;
    otherDetails: string;
  }>({
    itemName: '',
    category: 'bills',
    provider: '',
    amount: '',
    dueDate: '',
    consumerNo: '',
    helpline: '',
    notes: '',
    otherDetails: '',
  });
  const [isOtherCategory, setIsOtherCategory] = useState(false);
  const [customCategory, setCustomCategory] = useState('');
  const [extractedItems, setExtractedItems] = useState<BillLineItem[]>([]);
  const [extractedSubCategory, setExtractedSubCategory] = useState<string>('');
  const [extractedIsPaid, setExtractedIsPaid] = useState<boolean>(false);

  const handleFilePicked = async (file: File | undefined) => {
    if (!file) return;

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }

    setCompressing(true);
    setExtractProgress(3);
    if (file.type.startsWith('image/') && file.size > 900 * 1024) {
      showToast(
        lang === 'hi'
          ? 'इमेज को तेज़ अपलोड के लिए कंप्रेस किया जा रहा है...'
          : 'Compressing bill image for faster upload...'
      );
    }

    const processedFile = await compressImageFile(file);
    setCompressing(false);
    setSelectedFile(processedFile);

    if (processedFile !== file && processedFile.type.startsWith('image/')) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(processedFile);
      });
    }

    setExtracting(true);
    setExtractProgress(5);
    setExtractedItems([]);
    setExtractedSubCategory('');
    setExtractedIsPaid(false);
    setForm({
      itemName: '',
      category: 'bills',
      provider: '',
      amount: '',
      dueDate: '',
      consumerNo: '',
      helpline: '',
      notes: '',
      otherDetails: '',
    });

    const progressTimer = window.setInterval(() => {
      setExtractProgress((prev) => {
        if (prev >= 92) return 92;
        return Math.min(92, prev + Math.max(1, Math.round((92 - prev) * 0.14)));
      });
    }, 120);

    try {
      const extracted: ExtractedBillData = await extractBillWithGemini(processedFile);
      setConfidence(extracted.confidence || 96);
      setExtractedItems(extracted.items || []);
      setExtractedSubCategory(extracted.subCategory || '');
      setExtractedIsPaid(Boolean(extracted.isPaid));
      setForm({
        itemName: extracted.itemName,
        category: extracted.category,
        provider: extracted.provider,
        amount: String(extracted.amount || 0),
        dueDate: extracted.dueOrExpiryDate,
        consumerNo: extracted.consumerOrPolicyNo || '',
        helpline: extracted.helplineNumber || '',
        notes: extracted.notes || '',
        otherDetails: '',
      });
      setExtractProgress(100);
      showToast(
        lang === 'hi'
          ? `'${file.name}' से AI विवरण सफलतापूर्वक निकाला गया!`
          : `Extracted details from '${file.name}' (${extracted.confidence}% confidence)`
      );
    } catch (err) {
      console.error('AI extraction error:', err);
      setExtractProgress(0);
      showToast(
        lang === 'hi'
          ? 'AI से विवरण नहीं निकल सका — कृपया नीचे विवरण मैन्युअल रूप से दर्ज करें।'
          : 'AI extraction failed — please enter the bill details manually.'
      );
    } finally {
      window.clearInterval(progressTimer);
      setExtracting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultCode) return;
    setSaving(true);

    try {
      let uploaded = {
        fileUrl: '',
        fileName: selectedFile?.name || 'Scanned_Bill.pdf',
        fileType: selectedFile?.type || 'application/pdf',
      };

      if (selectedFile) {
        uploaded = await uploadDocument(vaultCode, selectedFile);
      }

      const subCategoryMap: Record<RecordCategory, { en: string; hi: string }> = {
        bills: { en: 'Utility Bill', hi: 'उपयोगिता बिल' },
        warranties: { en: 'Appliance Warranty', hi: 'उपकरण वारंटी' },
        insurance: { en: 'Insurance Policy', hi: 'बीमा पॉलिसी' },
        property: { en: 'Property & Docs', hi: 'संपत्ति और दस्तावेज़' },
        expenses: { en: extractedSubCategory || 'Daily Expense', hi: extractedSubCategory || 'दैनिक खर्च' },
      };

      const isExpense = form.category === 'expenses';
      const isPaidRecord = isExpense || extractedIsPaid;

      const newRec: HouseholdRecord = {
        id: `${vaultCode}-rec-${Date.now()}`,
        vault_code: vaultCode,
        title: form.itemName.trim(),
        category: form.category,
        sub_category: isOtherCategory && customCategory.trim() ? customCategory.trim() : subCategoryMap[form.category].en,
        sub_category_hi: subCategoryMap[form.category].hi,
        provider: form.provider.trim() || 'Household Provider',
        amount: Number(form.amount.replace(/[^0-9.]/g, '')) || 0,
        due_or_expiry_date: form.dueDate.trim(),
        status: isPaidRecord ? 'paid' : form.category === 'bills' ? 'due_soon' : 'active',
        is_urgent: !isPaidRecord && form.category === 'bills',
        urgency_rank: isExpense ? 5 : form.category === 'bills' ? 2 : 3,
        consumer_or_policy_no: form.consumerNo.trim(),
        helpline_number: form.helpline.trim(),
        physical_location: isExpense ? 'Digital Receipt' : form.notes.trim().slice(0, 80) || 'Almirah Blue File',
        notes: [form.notes.trim(), form.otherDetails.trim()].filter(Boolean).join(' • '),
        file_url: uploaded.fileUrl || undefined,
        file_name: uploaded.fileName,
        file_type: uploaded.fileType,
        items: extractedItems.length > 0 ? extractedItems : undefined,
        history: [
          {
            id: `h-${Date.now()}`,
            date: new Date().toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }),
            description: 'Scanned & Added via Ghar Khata AI',
            descriptionHi: 'घरखाता AI द्वारा स्कैन और जोड़ा गया',
            badge: 'AI Extracted',
            badgeHi: 'AI द्वारा निकाला गया',
            type: 'scan',
          },
        ],
        created_at: new Date().toISOString(),
      };

      await saveNewRecord(newRec);
      showToast(
        lang === 'hi'
          ? `"${newRec.title}" घरखाता वॉल्ट में सहेजा गया!`
          : `Saved "${newRec.title}" to Ghar Khata Vault!`
      );
      navigate(
        isExpense
          ? `/expenses?vault=${encodeURIComponent(vaultCode)}`
          : `/?vault=${encodeURIComponent(vaultCode)}`
      );
    } catch (err) {
      console.error('Failed to save record:', err);
      const errMsg = err instanceof Error ? err.message : 'Please try again.';
      showToast(
        lang === 'hi'
          ? `रिकॉर्ड सहेजने में त्रुटि: ${errMsg}`
          : `Could not save record: ${errMsg}`
      );
    } finally {
      setSaving(false);
    }
  };

  const goBack = () => {
    const suffix = vaultCode ? `?vault=${encodeURIComponent(vaultCode)}` : '';
    navigate(`/${suffix}`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#E2E8F0]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#475569] uppercase tracking-wider">
            <button
              type="button"
              onClick={goBack}
              className="hover:text-[#1E3A8A] transition-colors flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{t.scan.backToDashboard}</span>
            </button>
            <span>/</span>
            <span className="text-[#2563EB] dark:text-[#93C5FD]">{t.scan.breadcrumb}</span>
          </div>
          <h1 className="text-2xl sm:text-[28px] font-heading font-bold text-slate-900 dark:text-[#F4F3F8] tracking-tight">
            {t.scan.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8F8C9E]">{t.scan.subtitle}</p>
        </div>

        <span className="rounded-full bg-emerald-50 dark:bg-[#201E29] text-[#16A34A] dark:text-emerald-400 border border-emerald-200 dark:border-[#2E2B3A] px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5">
          {extracting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{t.scan.extracting}</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t.scan.aiReady}</span>
            </>
          )}
        </span>
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFilePicked(e.dataTransfer.files?.[0]);
        }}
        className="gk-card p-6 border-2 border-dashed border-[#2B59F2]/30 text-center flex flex-col items-center justify-center hover:border-[#2B59F2] transition-colors"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf"
          className="hidden"
          onChange={(e) => handleFilePicked(e.target.files?.[0])}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => handleFilePicked(e.target.files?.[0])}
        />

        <div className="w-14 h-14 rounded-full bg-[#EFF4FF] dark:bg-[#201E29] border border-blue-200 dark:border-[#2E2B3A] flex items-center justify-center text-[#2B59F2] dark:text-[#93C5FD] mb-2">
          <Camera className="w-7 h-7" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-[#F4F3F8] font-heading">{t.scan.dropTitle}</h2>
        <p className="text-sm text-slate-500 dark:text-[#8F8C9E] mt-1">{t.scan.dropDesc}</p>

        <div className="flex items-center gap-3 mt-4 flex-wrap justify-center">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="gk-btn-secondary"
          >
            <Upload className="w-4 h-4 text-[#1E3A8A] dark:text-[#D4D2DF]" />
            <span>{t.scan.chooseFile}</span>
          </button>

          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="gk-btn-primary"
          >
            <Camera className="w-4 h-4" />
            <span>{t.scan.takePhoto}</span>
          </button>
        </div>
      </div>

      {/* 2-Column Review State (visible only after a bill is uploaded) */}
      {(selectedFile || compressing || extracting) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Scanned Document Preview */}
        <BorderGlow
          className="lg:col-span-5 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.05)]"
          glowColor="rgba(22, 163, 74, 0.22)"
          glowAccent="rgba(74, 222, 128, 0.55)"
          durationSec={7.5}
        >
          <div className="bg-white dark:bg-[#121118] rounded-[20.5px] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#D4D2DF] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" aria-hidden="true" />
                </span>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F4F3F8] font-heading">
                  {t.scan.previewTitle}
                </h2>
              </div>
              <span className="rounded-full bg-emerald-50 dark:bg-[#201E29] text-[#16A34A] dark:text-emerald-400 border border-emerald-200 dark:border-[#2E2B3A] px-2.5 py-0.5 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {confidence}% {t.scan.confidence}
                </span>
              </span>
            </div>

            <div
              className="relative rounded-2xl p-[2.5px] transition-all duration-200"
              style={{
                background:
                  compressing || extracting || extractProgress > 0
                    ? `conic-gradient(from 0deg, ${
                        extractProgress >= 100 ? '#16A34A' : '#2563EB'
                      } ${extractProgress * 3.6}deg, rgba(148, 163, 184, 0.25) 0deg)`
                    : 'transparent',
              }}
            >
              {compressing && (
                <div className="absolute inset-[2.5px] z-10 rounded-[14px] bg-white/80 dark:bg-[#121118]/85 backdrop-blur-sm flex flex-col items-center justify-center gap-2.5 p-4 text-center">
                  <Loader2 className="w-7 h-7 text-[#2563EB] animate-spin" aria-hidden="true" />
                  <div className="text-sm font-heading font-bold text-slate-900 dark:text-[#F4F3F8]">
                    {lang === 'hi' ? 'बिल इमेज कंप्रेस हो रही है...' : 'Compressing bill image...'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-[#8F8C9E]">
                    {lang === 'hi' ? 'अपलोड और AI स्कैन के लिए तैयार किया जा रहा है' : 'Optimizing size for fast upload & AI scan'}
                  </div>
                </div>
              )}
              {previewUrl ? (
                <div className="rounded-[14px] border border-[#E2E8F0] dark:border-[#2E2B3A] bg-[#F8FAFC] dark:bg-[#201E29] p-3">
                  <img
                    src={previewUrl}
                    alt="Scanned document"
                    className="w-full max-h-[360px] object-contain rounded-xl bg-white dark:bg-[#121118]"
                  />
                </div>
              ) : (
                <div className="rounded-[14px] bg-[#F8FAFC] dark:bg-[#201E29] p-4 border border-[#E2E8F0] dark:border-[#2E2B3A] space-y-3.5">
                  <div className="flex items-start justify-between border-b border-dashed border-[#E2E8F0] dark:border-[#2E2B3A] pb-3 gap-2">
                    <div className="min-w-0">
                      <div className="font-heading font-bold text-sm text-slate-900 dark:text-[#F4F3F8] truncate">
                        {form.itemName || 'Scanned Document'}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-[#8F8C9E] truncate">{form.provider || '—'}</div>
                    </div>
                    <span className="rounded-full bg-blue-50 dark:bg-[#121118] text-[#2B59F2] dark:text-[#93C5FD] border border-blue-200 dark:border-[#2E2B3A] px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap shrink-0">
                      {selectedFile ? selectedFile.name : 'No File'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 dark:text-[#8F8C9E] block">{t.scan.consumerNo}</span>
                      <strong className="text-slate-900 dark:text-[#F4F3F8] tabular-nums font-mono">{form.consumerNo || '—'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-[#8F8C9E] block">{t.scan.dueDate}</span>
                      <strong className="text-[#DC2626] dark:text-red-400 tabular-nums font-mono">{form.dueDate || '—'}</strong>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#121118] border border-[#E2E8F0] dark:border-[#22202B] px-3.5 py-2.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 dark:text-[#8F8C9E] uppercase">
                      {t.scan.amount}
                    </span>
                    <span className="text-xl font-heading font-bold text-slate-900 dark:text-[#F4F3F8] tabular-nums">
                      ₹{Number(form.amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {(compressing || extracting || extractProgress > 0) && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className={extractProgress >= 100 ? 'text-[#16A34A] dark:text-emerald-400' : 'text-[#2563EB] dark:text-blue-400'}>
                    {compressing
                      ? lang === 'hi'
                        ? 'इमेज कंप्रेस हो रही है...'
                        : 'Compressing image...'
                      : extractProgress >= 100
                      ? lang === 'hi'
                        ? 'एक्सट्रैक्शन पूरा हुआ'
                        : 'Extraction complete'
                      : lang === 'hi'
                      ? 'डॉक्यूमेंट एक्सट्रैक्ट हो रहा है...'
                      : 'Extracting document...'}
                  </span>
                  <span className="tabular-nums font-bold text-slate-700 dark:text-[#F4F3F8]">
                    {extractProgress}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-[#201E29] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 rounded-full ${
                      extractProgress >= 100 ? 'bg-[#16A34A]' : 'bg-[#2563EB]'
                    }`}
                    style={{ width: `${extractProgress}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="gk-btn-secondary w-full text-xs"
            >
              <RefreshCw className="w-4 h-4 text-slate-500 dark:text-[#D4D2DF]" />
              <span>{t.scan.reupload}</span>
            </button>
          </div>
        </BorderGlow>

        {/* Right: Editable AI Extracted Details Form */}
        <BorderGlow
          className="lg:col-span-7 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.05)]"
          glowColor="rgba(37, 99, 235, 0.28)"
          glowAccent="rgba(96, 165, 250, 0.7)"
          durationSec={6.5}
        >
          <div className="bg-white dark:bg-[#121118] rounded-[20.5px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[#EFF4FF] dark:bg-[#201E29] text-[#2B59F2] dark:text-[#D4D2DF] flex items-center justify-center shrink-0">
                  <Pencil className="w-4 h-4" aria-hidden="true" />
                </span>
                <h2 className="text-base font-bold text-slate-900 dark:text-[#F4F3F8] font-heading">
                  {t.scan.formTitle}
                </h2>
              </div>
              <span className="rounded-full bg-[#EFF4FF] dark:bg-[#201E29] text-[#2B59F2] dark:text-[#93C5FD] border border-blue-200 dark:border-[#2E2B3A] text-xs px-2.5 py-0.5 font-semibold">
                {t.scan.editableBadge}
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-[#8F8C9E]">{t.scan.formDesc}</p>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label htmlFor="scan-item-name" className="inline-flex items-center gap-1.5 text-xs uppercase font-bold text-slate-700 dark:text-[#D4D2DF] tracking-wider">
                    <Tag className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#93C5FD]" aria-hidden="true" />
                    <span>{t.scan.itemName}</span>
                  </label>
                  <input
                    id="scan-item-name"
                    required
                    type="text"
                    value={form.itemName}
                    onChange={(e) => setForm({ ...form, itemName: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-[#2E2B3A] px-3.5 text-sm bg-slate-50/60 dark:bg-[#201E29] text-slate-900 dark:text-[#F4F3F8] focus:bg-white dark:focus:bg-[#201E29] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="scan-category" className="inline-flex items-center gap-1.5 text-xs uppercase font-bold text-slate-700 dark:text-[#D4D2DF] tracking-wider">
                    <FolderKanban className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#93C5FD]" aria-hidden="true" />
                    <span>{t.scan.category}</span>
                  </label>
                  <div className="relative flex items-center">
                    <select
                      id="scan-category"
                      value={isOtherCategory ? 'other' : form.category}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === 'other') {
                          setIsOtherCategory(true);
                          setForm({ ...form, category: 'property' });
                        } else {
                          setIsOtherCategory(false);
                          setForm({ ...form, category: val as RecordCategory });
                        }
                      }}
                      className="[-webkit-appearance:none] [appearance:none] h-[44px] w-full rounded-xl border border-slate-200 dark:border-[#2E2B3A] py-0 pl-3.5 pr-9 text-sm leading-[42px] bg-slate-50/60 dark:bg-[#201E29] text-slate-900 dark:text-[#F4F3F8] focus:bg-white dark:focus:bg-[#201E29] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] cursor-pointer"
                    >
                      <option value="bills">{t.categories.bills}</option>
                      <option value="expenses">{lang === 'hi' ? 'दैनिक खर्च (Daily Expenses)' : 'Daily Expenses'}</option>
                      <option value="warranties">{t.categories.warranties}</option>
                      <option value="insurance">{t.categories.insurance}</option>
                      <option value="property">{t.categories.property}</option>
                      <option value="other">{lang === 'hi' ? 'अन्य (कस्टम)' : 'Other (Custom)'}</option>
                    </select>
                    <ChevronRight className="w-4 h-4 text-slate-400 dark:text-[#8F8C9E] absolute right-3 pointer-events-none rotate-90" aria-hidden="true" />
                  </div>
                  {isOtherCategory && (
                    <input
                      type="text"
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      placeholder={lang === 'hi' ? 'अपनी श्रेणी लिखें (जैसे वाहन, शिक्षा)...' : 'Enter custom category (e.g. Vehicle, Education)...'}
                      className="mt-2 h-[42px] w-full rounded-xl border border-slate-200 dark:border-[#2E2B3A] px-3.5 text-sm bg-slate-50/60 dark:bg-[#201E29] text-slate-900 dark:text-[#F4F3F8] focus:bg-white dark:focus:bg-[#201E29] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                    />
                  )}
                </div>
              </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label htmlFor="scan-provider" className="inline-flex items-center gap-1.5 text-xs uppercase font-bold text-slate-700 dark:text-[#D4D2DF] tracking-wider">
                  <Building2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#93C5FD]" aria-hidden="true" />
                  <span>{t.scan.provider}</span>
                </label>
                <input
                  id="scan-provider"
                  type="text"
                  value={form.provider}
                  onChange={(e) => setForm({ ...form, provider: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-[#2E2B3A] px-3.5 text-sm bg-slate-50/60 dark:bg-[#201E29] text-slate-900 dark:text-[#F4F3F8] focus:bg-white dark:focus:bg-[#201E29] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="scan-amount" className="inline-flex items-center gap-1.5 text-xs uppercase font-bold text-slate-700 dark:text-[#D4D2DF] tracking-wider">
                  <IndianRupee className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#93C5FD]" aria-hidden="true" />
                  <span>{t.scan.amount}</span>
                </label>
                <input
                  id="scan-amount"
                  required
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-[#2E2B3A] px-3.5 text-sm font-semibold tabular-nums bg-slate-50/60 dark:bg-[#201E29] text-slate-900 dark:text-[#F4F3F8] focus:bg-white dark:focus:bg-[#201E29] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label htmlFor="scan-due-date" className="inline-flex items-center gap-1.5 text-xs uppercase font-bold text-slate-700 dark:text-[#D4D2DF] tracking-wider">
                  <CalendarClock className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#93C5FD]" aria-hidden="true" />
                  <span>{t.scan.dueDate}</span>
                </label>
                <input
                  id="scan-due-date"
                  required
                  type="text"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-[#2E2B3A] px-3.5 text-sm bg-slate-50/60 dark:bg-[#201E29] text-slate-900 dark:text-[#F4F3F8] focus:bg-white dark:focus:bg-[#201E29] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="scan-consumer-no" className="inline-flex items-center gap-1.5 text-xs uppercase font-bold text-slate-700 dark:text-[#D4D2DF] tracking-wider">
                  <Hash className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#93C5FD]" aria-hidden="true" />
                  <span>{t.scan.consumerNo}</span>
                </label>
                <input
                  id="scan-consumer-no"
                  type="text"
                  value={form.consumerNo}
                  onChange={(e) => setForm({ ...form, consumerNo: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-[#2E2B3A] px-3.5 text-sm tabular-nums bg-slate-50/60 dark:bg-[#201E29] text-slate-900 dark:text-[#F4F3F8] focus:bg-white dark:focus:bg-[#201E29] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label htmlFor="scan-helpline" className="inline-flex items-center gap-1.5 text-xs uppercase font-bold text-slate-700 dark:text-[#D4D2DF] tracking-wider">
                  <PhoneCall className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#93C5FD]" aria-hidden="true" />
                  <span>{t.scan.helpline}</span>
                </label>
                <input
                  id="scan-helpline"
                  type="text"
                  value={form.helpline}
                  onChange={(e) => setForm({ ...form, helpline: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-[#2E2B3A] px-3.5 text-sm tabular-nums bg-slate-50/60 dark:bg-[#201E29] text-slate-900 dark:text-[#F4F3F8] focus:bg-white dark:focus:bg-[#201E29] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="scan-notes" className="inline-flex items-center gap-1.5 text-xs uppercase font-bold text-slate-700 dark:text-[#D4D2DF] tracking-wider">
                  <MapPin className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#93C5FD]" aria-hidden="true" />
                  <span>{t.scan.notes}</span>
                </label>
                <input
                  id="scan-notes"
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-[#2E2B3A] px-3.5 text-sm bg-slate-50/60 dark:bg-[#201E29] text-slate-900 dark:text-[#F4F3F8] focus:bg-white dark:focus:bg-[#201E29] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="scan-other-details" className="inline-flex items-center gap-1.5 text-xs uppercase font-bold text-slate-700 dark:text-[#D4D2DF] tracking-wider">
                  <span>{lang === 'hi' ? 'अन्य विवरण (मैन्युअल)' : 'Others (Manual Details)'}</span>
                </label>
                <textarea
                  id="scan-other-details"
                  rows={2}
                  value={form.otherDetails}
                  onChange={(e) => setForm({ ...form, otherDetails: e.target.value })}
                  placeholder={lang === 'hi' ? 'यदि कोई अतिरिक्त जानकारी लिखनी हो तो यहाँ लिखें...' : 'Write any extra details manually...'}
                  className="w-full rounded-xl border border-slate-200 dark:border-[#2E2B3A] px-3.5 py-2.5 text-sm bg-slate-50/60 dark:bg-[#201E29] text-slate-900 dark:text-[#F4F3F8] focus:bg-white dark:focus:bg-[#201E29] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] resize-y"
                />
              </div>

              {extractedItems.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-[#2E2B3A] bg-slate-50/60 dark:bg-[#201E29] overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-[#2E2B3A] flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#D4D2DF]">
                      {lang === 'hi' ? 'खरीदे गए आइटम्स' : 'Purchased Items'} ({extractedItems.length})
                    </span>
                    <span className="text-xs font-semibold text-[#2563EB] dark:text-[#93C5FD] tabular-nums">
                      ₹{Number(form.amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-200/70 dark:divide-[#2E2B3A]">
                    {extractedItems.map((item, idx) => (
                      <div key={idx} className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-[#F4F3F8] truncate">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-[#8F8C9E] tabular-nums">
                            {lang === 'hi' ? 'मात्रा' : 'Qty'}: {item.qty} × ₹{item.price.toLocaleString('en-IN')}
                          </div>
                        </div>
                        <span className="font-bold text-slate-900 dark:text-[#F4F3F8] tabular-nums shrink-0">
                          ₹{item.amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8F0] dark:border-[#22202B]">
              <button
                type="button"
                onClick={goBack}
                className="gk-btn-secondary px-5"
              >
                {t.actions.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="gk-btn-primary px-6"
              >
                <Check className="w-4 h-4" />
                <span>{saving ? t.scan.savingBtn : t.scan.saveBtn}</span>
              </button>
            </div>
          </form>
          </div>
        </BorderGlow>
        </div>
      )}
    </div>
  );
};
