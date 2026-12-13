import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Layers,
  MessageCircle,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Umbrella,
  Users,
  X,
} from '../components/SolidIcons';
import { PixelBackground } from '../components/PixelBackground';
import { RecordCard } from '../components/RecordCard';
import BorderGlow from '../components/reactbits/BorderGlow';
import CountUp from '../components/reactbits/CountUp';
import VoicePill from '../components/reactbits/VoicePill';
import SpecularButton from '../components/reactbits/SpecularButton';
import { useVault } from '../context/VaultContext';
import { isDailyExpenseRecord } from '../lib/expenseUtils';
import { askGharKhataAI } from '../lib/gemini';
import { getActiveMemberCount } from '../lib/supabase';

type FilterTab = 'all' | 'warranties' | 'bills' | 'insurance' | 'urgent';
type SortOption = 'urgency' | 'name' | 'amount';

export const DashboardPage: React.FC = () => {
  const {
    vaultCode,
    vault,
    records,
    activities,
    t,
    lang,
    searchQuery,
    setSearchQuery,
    showToast,
  } = useVault();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [sortBy, setSortBy] = useState<SortOption>('urgency');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);

  const [aiQuery, setAiQuery] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiVoiceActive, setAiVoiceActive] = useState(false);
  const [voicePendingText, setVoicePendingText] = useState<string | null>(null);
  const [voiceRecordPreview, setVoiceRecordPreview] = useState<typeof records[number] | null>(null);
  const [mobileAiOpen, setMobileAiOpen] = useState(false);

  const vaultRecords = useMemo(
    () => records.filter((r) => !isDailyExpenseRecord(r)),
    [records]
  );

  const urgentRecords = useMemo(
    () =>
      vaultRecords.filter(
        (r) => r.is_urgent && r.status !== 'paid' && r.status !== 'renewed'
      ),
    [vaultRecords]
  );

  const coveredAmount = useMemo(
    () =>
      vaultRecords
        .filter((r) => r.category === 'warranties' || r.category === 'insurance')
        .reduce((acc, r) => acc + (r.amount || 0), 0),
    [vaultRecords]
  );

  const warrantyCount = useMemo(
    () => vaultRecords.filter((r) => r.category === 'warranties').length,
    [vaultRecords]
  );

  const billCount = useMemo(
    () => vaultRecords.filter((r) => r.category === 'bills').length,
    [vaultRecords]
  );

  const insuranceCount = useMemo(
    () => vaultRecords.filter((r) => r.category === 'insurance').length,
    [vaultRecords]
  );

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = vaultRecords.filter((r) => {
      const matchesTab =
        activeTab === 'all'
          ? true
          : activeTab === 'urgent'
          ? r.is_urgent && r.status !== 'paid' && r.status !== 'renewed'
          : r.category === activeTab;

      const matchesSearch =
        !q ||
        r.title.toLowerCase().includes(q) ||
        (r.title_hi || '').toLowerCase().includes(q) ||
        r.provider.toLowerCase().includes(q) ||
        r.consumer_or_policy_no.toLowerCase().includes(q);

      return matchesTab && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'urgency') return (a.urgency_rank || 99) - (b.urgency_rank || 99);
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      return (b.amount || 0) - (a.amount || 0);
    });
  }, [vaultRecords, activeTab, searchQuery, sortBy]);

  const handleAiSubmit = async (customPrompt?: string) => {
    const q = (customPrompt ?? aiQuery).trim();
    if (!q) return;
    if (customPrompt) setAiQuery(customPrompt);
    setAiLoading(true);
    setAiAnswer(null);
    try {
      const answer = await askGharKhataAI(q, records, lang);
      setAiAnswer(answer);
    } finally {
      setAiLoading(false);
    }
  };

  const goScan = () => {
    const suffix = vaultCode ? `?vault=${encodeURIComponent(vaultCode)}` : '';
    navigate(`/scan${suffix}`);
  };

  const openWhatsAppBot = () => {
    const msg =
      lang === 'hi'
        ? `नमस्ते घरखाता बॉट! मेरा परिवार वॉल्ट कोड #${vaultCode} है।`
        : `Hi Ghar Khata Bot! Syncing document to Family Vault #${vaultCode}.`;
    window.open(
      `https://wa.me/919829048210?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer'
    );
    showToast(
      lang === 'hi'
        ? 'घरखाता WhatsApp बॉट खुल रहा है...'
        : 'Opening Ghar Khata WhatsApp Bot...'
    );
  };

  const securedPercent = useMemo(() => {
    if (vaultRecords.length === 0) return 100;
    return Math.round(((vaultRecords.length - urgentRecords.length) / vaultRecords.length) * 100);
  }, [vaultRecords.length, urgentRecords.length]);

  return (
    <div className="space-y-6">
      {/* 1. 3-CARD BENTO GRID (1 MAIN CARD + 2 MORE CARDS) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch pt-1">
        {/* CARD 1 (Main Card — Family Vault in Royal Indigo-Cobalt with Ambient Pixel Background) */}
        <div
          className="lg:col-span-7 rounded-[22px] p-6 sm:p-7 flex flex-col justify-between min-h-[290px] text-white border border-white/15 shadow-[0_16px_38px_-10px_rgba(30,58,138,0.42)] relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 55%, #1D4ED8 100%)',
          }}
        >
          <PixelBackground />

          <img
            src="/onboarding-vault-hero.webp"
            alt=""
            aria-hidden="true"
            className="hidden sm:block pointer-events-none select-none absolute right-6 bottom-[92px] w-40 md:w-44 opacity-100 object-contain drop-shadow-[0_14px_24px_rgba(15,23,42,0.35)] z-10"
          />

          <div className="relative z-10 space-y-3">
            <span className="text-xs font-semibold tracking-wide text-blue-200 block">
              {vault?.family_name || 'Family Audit'}
            </span>
            <h1 className="text-2xl sm:text-[34px] font-heading font-semibold tracking-[-0.02em] leading-[1.12] text-white max-w-[460px]">
              {lang === 'hi' ? 'सब कुछ एक जगह सुरक्षित।' : 'Everything in one place.'}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed max-w-[440px]">
              {lang === 'hi'
                ? 'बिना लॉगिन के परिवार के सभी बिल, वारंटी और बीमा एक साझा वॉल्ट में रखें।'
                : 'Track household bills, appliance warranties, and policies together with zero logins.'}
            </p>
            <div className="pt-0.5">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/12 border border-white/20 text-xs sm:text-[13px] font-semibold text-white tabular-nums backdrop-blur-sm">
                {lang === 'hi'
                  ? `संपत्ति मूल्य: ₹${coveredAmount.toLocaleString('en-IN')} • ${vaultRecords.length} दस्तावेज़`
                  : `Value Assets: ₹${coveredAmount.toLocaleString('en-IN')} • ${vaultRecords.length} Documents`}
              </span>
            </div>
          </div>

          <div className="relative z-10 mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => document.getElementById('records-list')?.scrollIntoView({ behavior: 'smooth' })}
              className="min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-semibold text-white/95 bg-white/10 hover:bg-white/18 border border-white/20 transition-colors cursor-pointer"
            >
              {lang === 'hi' ? 'सभी रिकॉर्ड →' : 'All Records →'}
            </button>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-white/15 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white dark:bg-[#201E29] dark:border dark:border-[#2E2B3A] shadow-sm flex items-center justify-center text-[#1E3A8A] dark:text-[#D4D2DF]">
                <Users className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">
                  {getActiveMemberCount(vaultCode)} {t.dashboard.activeMembers}
                </div>
                <div className="text-[11px] text-blue-100">{t.dashboard.membersNames}</div>
              </div>
            </div>

            <SpecularButton
              type="button"
              onClick={goScan}
              size="sm"
              radius={9999}
              tint="#FFFFFF"
              tintOpacity={0.98}
              textColor="#1E3A8A"
              lineColor="#93C5FD"
              baseColor="#F8FAFC"
              intensity={1.15}
              idleIntensity={0.75}
              speed={1.2}
              className="min-h-[40px] font-heading font-semibold shadow-[0_8px_20px_-6px_rgba(15,23,42,0.35)]"
            >
              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.dashboard.scanCta}</span>
            </SpecularButton>
          </div>
        </div>

        {/* RIGHT 2-CARD STACK (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4 justify-between">
          {/* CARD 01 (White / Dark Starter Card — Attention Items with BorderGlow) */}
          <BorderGlow
            className="flex-1 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.05)]"
            glowColor="rgba(220, 38, 38, 0.25)"
            glowAccent="rgba(248, 113, 113, 0.65)"
            durationSec={6.5}
          >
            <div className="h-full bg-white dark:bg-[#121118] rounded-[20.5px] p-5 flex flex-col justify-between gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-red-50 dark:bg-[#201E29] text-[#DC2626] dark:text-red-400 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-[#D4D2DF]">
                    {t.dashboard.attentionTitle}
                  </span>
                </div>

                {urgentRecords.length > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 dark:bg-[#201E29] border border-red-200/70 dark:border-[#2E2B3A] text-[11px] font-semibold text-[#DC2626] dark:text-red-400">
                    <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                    <span>{lang === 'hi' ? 'तत्काल' : 'Urgent'}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-[#201E29] border border-emerald-200/70 dark:border-[#2E2B3A] text-[11px] font-semibold text-[#16A34A] dark:text-emerald-400">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    <span>{lang === 'hi' ? 'सब समय पर' : 'All caught up'}</span>
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl sm:text-[38px] font-heading font-bold tracking-tight tabular-nums text-slate-900 dark:text-[#F4F3F8] leading-none">
                    <CountUp to={urgentRecords.length} duration={0.8} trigger="load" />
                  </span>
                  <span className="text-xs sm:text-sm text-slate-500 dark:text-[#8F8C9E] font-medium">
                    {t.dashboard.itemsUnit}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-[#8F8C9E] font-medium truncate">
                  {urgentRecords.length > 0
                    ? urgentRecords
                        .slice(0, 2)
                        .map((r) => (lang === 'hi' && r.title_hi ? r.title_hi : r.title))
                        .join(' + ')
                    : t.dashboard.allClearSub}
                </p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setActiveTab('urgent')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-50 dark:bg-[#201E29] hover:bg-red-100/80 dark:hover:bg-[#2A2736] border border-red-200/60 dark:border-[#2E2B3A] text-xs font-semibold text-[#DC2626] dark:text-red-400 transition-colors cursor-pointer"
                >
                  <span>{t.dashboard.reviewNow}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </BorderGlow>

          {/* CARD 02 (Light White / Dark #121118 — Covered Assets Only) */}
          <BorderGlow
            className="flex-1 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.05)]"
            glowColor="rgba(37, 99, 235, 0.3)"
            glowAccent="rgba(96, 165, 250, 0.7)"
            durationSec={7.5}
          >
            <div className="h-full bg-white dark:bg-[#121118] rounded-[20.5px] p-5 flex flex-col justify-between gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#D4D2DF] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-[#D4D2DF]">
                    {t.dashboard.coveredTitle}
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-[#201E29] text-[#16A34A] dark:text-emerald-400 border border-emerald-200/70 dark:border-[#2E2B3A] text-[11px] font-semibold">
                  {securedPercent}% {t.dashboard.secured}
                </span>
              </div>

              <div className="text-3xl sm:text-[36px] font-heading font-bold tabular-nums text-slate-900 dark:text-[#F4F3F8] leading-none">
                <CountUp to={coveredAmount} prefix="₹" separator="," duration={1.1} trigger="load" />
              </div>

              <div className="space-y-1.5">
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-[#201E29] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2563EB] dark:bg-[#3B82F6]"
                    style={{ width: `${securedPercent}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-[#8F8C9E]">
                  {warrantyCount} {t.dashboard.activeWarranties} • {insuranceCount}{' '}
                  {insuranceCount === 1
                    ? lang === 'hi'
                      ? 'बीमा पॉलिसी'
                      : 'Insurance Policy'
                    : lang === 'hi'
                    ? 'बीमा पॉलिसियाँ'
                    : 'Insurance Policies'}
                </p>
              </div>
            </div>
          </BorderGlow>
        </div>
      </section>

      {/* 3. FILTER & SEARCH TOOLBAR */}
      <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-3 pt-1">
        <div
          role="tablist"
          className="flex items-center gap-1 bg-white dark:bg-[#121118] p-1 rounded-full border border-[#E2E8F0] dark:border-[#22202B] w-full sm:w-auto overflow-x-auto no-scrollbar min-h-[46px]"
        >
          {(
            [
              { id: 'all', label: `${t.categories.all} (${vaultRecords.length})`, icon: Layers },
              { id: 'warranties', label: `${t.categories.warranties} (${warrantyCount})`, icon: ShieldCheck },
              { id: 'bills', label: `${t.categories.bills} (${billCount})`, icon: Receipt },
              { id: 'insurance', label: `${t.categories.insurance} (${insuranceCount})`, icon: Umbrella },
              { id: 'urgent', label: `${t.categories.urgent} (${urgentRecords.length})`, icon: AlertTriangle },
            ] as { id: FilterTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((tab) => {
            const selected = activeTab === tab.id;
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`h-[36px] px-3 rounded-full text-xs font-heading transition-all cursor-pointer active:scale-[0.98] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  selected
                    ? tab.id === 'urgent'
                      ? 'bg-[#DC2626] text-white font-semibold shadow-sm'
                      : 'bg-[#2563EB] text-white font-semibold shadow-sm'
                    : tab.id === 'urgent'
                    ? 'bg-transparent text-red-500/60 dark:text-red-400/60 font-medium hover:text-[#DC2626] dark:hover:text-red-400 hover:bg-red-50/60 dark:hover:bg-[#201E29]'
                    : 'bg-transparent text-slate-400 dark:text-[#787488] font-medium hover:text-slate-700 dark:hover:text-[#D4D2DF] hover:bg-slate-100/70 dark:hover:bg-[#201E29]'
                }`}
              >
                <TabIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label={t.dashboard.sortBy}
              aria-expanded={sortMenuOpen}
              onClick={() => setSortMenuOpen((o) => !o)}
              className="h-[46px] px-4 rounded-full bg-white dark:bg-[#121118] border border-[#E2E8F0] dark:border-[#22202B] hover:border-[#2563EB]/40 text-xs font-semibold text-slate-800 dark:text-[#F4F3F8] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 dark:text-[#8F8C9E] shrink-0" aria-hidden="true" />
              <span>
                {sortBy === 'urgency'
                  ? t.dashboard.sortUrgency
                  : sortBy === 'name'
                  ? t.dashboard.sortName
                  : t.dashboard.sortAmount}
              </span>
              <ChevronRight
                className={`w-3.5 h-3.5 text-slate-400 dark:text-[#8F8C9E] transition-transform shrink-0 ${
                  sortMenuOpen ? '-rotate-90' : 'rotate-90'
                }`}
                aria-hidden="true"
              />
            </button>

            {sortMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  aria-hidden="true"
                  onClick={() => setSortMenuOpen(false)}
                />
                <div
                  role="menu"
                  className="absolute left-0 mt-2 w-44 rounded-2xl bg-white dark:bg-[#121118] border border-[#E2E8F0] dark:border-[#22202B] shadow-xl p-1.5 z-30 space-y-0.5"
                >
                  {(
                    [
                      { id: 'urgency', label: t.dashboard.sortUrgency },
                      { id: 'name', label: t.dashboard.sortName },
                      { id: 'amount', label: t.dashboard.sortAmount },
                    ] as { id: SortOption; label: string }[]
                  ).map((opt) => {
                    const active = sortBy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSortBy(opt.id);
                          setSortMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer flex items-center justify-between ${
                          active
                            ? 'bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#93C5FD] font-semibold'
                            : 'text-slate-700 dark:text-[#D4D2DF] hover:bg-slate-50 dark:hover:bg-[#201E29]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <div className="relative flex items-center flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-slate-500 dark:text-[#8F8C9E] absolute left-3.5 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              aria-label={t.header.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'hi' ? 'बिल, पॉलिसी खोजें...' : 'Search bills & policies...'}
              className="h-[46px] w-full sm:w-64 pl-9 pr-12 text-xs bg-white dark:bg-[#121118] rounded-full border border-[#E2E8F0] dark:border-[#22202B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/40 focus:border-[#2563EB] text-slate-800 dark:text-[#F4F3F8] placeholder:text-slate-400 dark:placeholder:text-[#8F8C9E]"
            />
            <div className="absolute right-1.5 flex items-center">
              <VoicePill
                lang={lang}
                onTranscript={(text) => {
                  setSearchQuery(text);
                  showToast(
                    lang === 'hi' ? `"${text}" खोजा जा रहा है...` : `Searching for "${text}"`
                  );
                }}
                onUnsupported={() =>
                  showToast(
                    lang === 'hi'
                      ? 'इस ब्राउज़र में वॉइस खोज उपलब्ध नहीं है'
                      : 'Voice search is not supported in this browser'
                  )
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4. RECORDS GRID + GHAR-KHATA AI & ACTIVITY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-8 space-y-4">
          {filteredRecords.length === 0 ? (
            <div className="gk-card p-12 text-center text-sm text-slate-500">
              {t.dashboard.noRecordsMatch}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRecords.map((rec) => (
                <RecordCard key={rec.id} record={rec} />
              ))}
            </div>
          )}
        </section>

        <aside className="lg:col-span-4 space-y-4 w-full">
          {/* GharKhata AI Card (Desktop inline; on mobile opened via floating AI button) */}
          <div className={`hidden lg:block ${aiVoiceActive ? 'gk-ai-multicolor-glow transition-all duration-300' : ''}`}>
            <div className={`gk-card p-5 space-y-3.5 ${aiVoiceActive ? 'border-transparent dark:border-transparent' : ''}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#EFF4FF] dark:bg-[#201E29] dark:border dark:border-[#2E2B3A] text-[#2563EB] dark:text-[#D4D2DF] flex items-center justify-center">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="text-base font-heading font-semibold text-slate-900 dark:text-[#F4F3F8]">
                  {t.dashboard.aiTitle}
                </h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#D4D2DF] border border-blue-200 dark:border-[#2E2B3A] text-xs font-semibold">
                {t.dashboard.aiBadge}
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-[#8F8C9E] leading-relaxed">{t.dashboard.aiDesc}</p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAiSubmit();
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1 min-w-0 flex items-center">
                <input
                  type="text"
                  aria-label={t.dashboard.aiTitle}
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder={lang === 'hi' ? 'AI से पूछें...' : 'Ask AI about any bill...'}
                  className="w-full min-h-[44px] pl-4 pr-11 rounded-full bg-slate-50 dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] text-sm text-slate-900 dark:text-[#F4F3F8] placeholder:text-slate-400 dark:placeholder:text-[#8F8C9E] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:bg-white dark:focus:bg-[#201E29]"
                />
                <div className="absolute right-1.5 flex items-center">
                  <VoicePill
                    lang={lang}
                    onListeningChange={setAiVoiceActive}
                    onStart={() => {
                      setVoicePendingText(null);
                      setAiQuery('');
                    }}
                    onInterim={(text) => {
                      setAiQuery(text);
                    }}
                    onTranscript={(text) => {
                      setAiQuery(text);
                      setVoicePendingText(text);
                    }}
                    onUnsupported={() => {
                      showToast(
                        lang === 'hi'
                          ? 'इस ब्राउज़र में वॉइस खोज उपलब्ध नहीं है'
                          : 'Voice search is not supported in this browser'
                      );
                    }}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={aiLoading}
                aria-label="Send query"
                className="gk-btn-primary min-w-[44px] !px-0 shrink-0"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </form>

            {aiVoiceActive && (
              <div className="flex items-center gap-2.5 rounded-2xl bg-[#EFF4FF] dark:bg-[#201E29] border border-blue-200 dark:border-blue-800/60 px-3.5 py-2.5 text-xs font-semibold text-[#2563EB] dark:text-[#93C5FD]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] animate-ping shrink-0" />
                <span>
                  {lang === 'hi'
                    ? 'सुन रहा हूँ... कृपया अपना सवाल बोलें'
                    : 'Listening... Speak your question now'}
                </span>
              </div>
            )}

            {!aiVoiceActive && voicePendingText && (
              <div className="flex items-center justify-between gap-2.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 px-3.5 py-2.5">
                <div className="min-w-0 text-xs text-slate-800 dark:text-slate-200">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400 mr-1.5">
                    {lang === 'hi' ? 'सुना गया:' : 'Captured:'}
                  </span>
                  <span className="italic truncate">&ldquo;{voicePendingText}&rdquo;</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const q = voicePendingText;
                      setVoicePendingText(null);
                      handleAiSubmit(q);
                    }}
                    aria-label="Accept voice query"
                    className="min-h-[32px] px-3 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'सही है' : 'Ask'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVoicePendingText(null);
                      setAiQuery('');
                    }}
                    aria-label="Discard voice query"
                    className="min-h-[32px] w-[32px] rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-700 inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {voiceRecordPreview && (
              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#93C5FD]">
                    {lang === 'hi' ? 'पहला खाता विवरण' : 'First Khata Record'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#EFF4FF] dark:bg-[#121118] text-[#1E3A8A] dark:text-[#D4D2DF] text-[10px] font-semibold">
                    {t.status[voiceRecordPreview.status] || voiceRecordPreview.status}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="text-sm font-heading font-bold text-slate-900 dark:text-[#F4F3F8]">
                    {lang === 'hi' && voiceRecordPreview.title_hi
                      ? voiceRecordPreview.title_hi
                      : voiceRecordPreview.title}
                  </div>
                  <div className="text-lg font-heading font-bold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                    ₹{voiceRecordPreview.amount.toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="flex flex-col gap-1 text-xs text-slate-600 dark:text-[#8F8C9E] pt-1 border-t border-dashed border-slate-200 dark:border-[#2E2B3A]">
                  <div>
                    <span className="font-semibold text-slate-700 dark:text-[#D4D2DF]">
                      {lang === 'hi' ? 'प्रदाता: ' : 'Provider: '}
                    </span>
                    {voiceRecordPreview.provider}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700 dark:text-[#D4D2DF]">
                      {lang === 'hi' ? 'अंतिम तिथि: ' : 'Due / Expiry: '}
                    </span>
                    <span className="tabular-nums">{voiceRecordPreview.due_or_expiry_date}</span>
                  </div>
                  {voiceRecordPreview.physical_location && (
                    <div>
                      <span className="font-semibold text-slate-700 dark:text-[#D4D2DF]">
                        {lang === 'hi' ? 'स्थान: ' : 'Location: '}
                      </span>
                      {voiceRecordPreview.physical_location}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/record/${voiceRecordPreview.id}?vault=${encodeURIComponent(vaultCode || '')}`
                    )
                  }
                  className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1 self-start cursor-pointer pt-0.5"
                >
                  <span>{lang === 'hi' ? 'पूरा रिकॉर्ड देखें' : 'Open Record'}</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            )}

            {(aiLoading || aiAnswer) && (
              <div className="rounded-2xl bg-[#EFF4FF] dark:bg-[#201E29] border border-blue-200 dark:border-[#2E2B3A] p-3.5 text-sm text-[#1E3A8A] dark:text-[#D4D2DF] leading-relaxed font-medium">
                {aiLoading ? t.dashboard.aiThinking : aiAnswer}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {t.dashboard.aiChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleAiSubmit(chip)}
                  className="min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-medium bg-slate-50 dark:bg-[#201E29] hover:bg-[#EFF4FF] dark:hover:bg-[#2A2736] border border-[#E2E8F0] dark:border-[#2E2B3A] text-slate-700 dark:text-[#D4D2DF] hover:text-[#2563EB] dark:hover:text-[#F4F3F8] transition-colors cursor-pointer text-left"
                >
                  {chip}
                </button>
              ))}
            </div>
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="gk-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-heading font-semibold text-slate-900 dark:text-white">
                {t.dashboard.recentActivity}
              </span>
              <Clock className="w-4 h-4 text-slate-400" aria-hidden="true" />
            </div>

            <div className="space-y-3.5 text-sm text-slate-600 dark:text-slate-300">
              {activities.slice(0, 5).map((act) => (
                <div key={act.id} className="flex items-start gap-3">
                  <span
                    className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                      act.tone === 'red'
                        ? 'bg-[#DC2626]'
                        : act.tone === 'emerald'
                        ? 'bg-[#16A34A]'
                        : 'bg-[#2563EB]'
                    }`}
                  />
                  <div className="text-xs leading-relaxed">
                    <strong className="text-slate-900 dark:text-white font-semibold">
                      {lang === 'hi' && act.title_hi ? act.title_hi : act.title}
                    </strong>{' '}
                    {lang === 'hi' && act.detail_hi ? act.detail_hi : act.detail}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Floating Round AI Button (hidden when popup is open) */}
      {!mobileAiOpen && (
        <div
          className={`fixed bottom-20 right-4 z-30 lg:hidden rounded-full transition-all duration-300 ${
            aiLoading || aiVoiceActive
              ? 'gk-ai-multicolor-glow p-[2.5px] shadow-[0_12px_30px_-6px_rgba(37,99,235,0.55)]'
              : 'shadow-[0_10px_25px_-5px_rgba(15,23,42,0.22)]'
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileAiOpen(true)}
            aria-label="Open Ghar Khata AI"
            className="w-13 h-13 rounded-full bg-white dark:bg-[#121118] border border-[#E2E8F0] dark:border-[#2E2B3A] text-[#2563EB] dark:text-[#93C5FD] flex items-center justify-center cursor-pointer active:scale-95 transition-transform focus:outline-none"
          >
            <Sparkles className="w-6 h-6 shrink-0" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Mobile Colorful AI Sheet */}
      {mobileAiOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm p-3 pb-20"
          onClick={() => setMobileAiOpen(false)}
        >
          <div
            className="w-full max-w-md gk-ai-multicolor-glow rounded-[22px] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gk-card p-5 space-y-3.5 border-transparent dark:border-transparent max-h-[75vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#D4D2DF] flex items-center justify-center">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="text-base font-heading font-semibold text-slate-900 dark:text-[#F4F3F8]">
                    {t.dashboard.aiTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileAiOpen(false)}
                  aria-label="Close AI"
                  className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#201E29] text-slate-600 dark:text-slate-300 flex items-center justify-center text-sm font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <p className="text-xs text-slate-500 dark:text-[#8F8C9E] leading-relaxed">
                {lang === 'hi'
                  ? 'अपने सभी बिल, वारंटी और रसीदों के बारे में तुरंत पूछें।'
                  : 'Instant answers across all household receipts, warranties & bills.'}
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAiSubmit();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder={lang === 'hi' ? 'AI से पूछें...' : 'Ask AI about any bill...'}
                  className="h-[42px] flex-1 min-w-0 rounded-full border border-[#E2E8F0] dark:border-[#2E2B3A] bg-slate-50/70 dark:bg-[#201E29] px-4 text-xs text-slate-900 dark:text-[#F4F3F8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
                />
                <div className={`rounded-full shrink-0 ${aiLoading ? 'gk-ai-multicolor-glow p-[2px]' : ''}`}>
                  <button
                    type="submit"
                    disabled={aiLoading}
                    aria-label="Ask AI"
                    className="w-11 h-11 rounded-full bg-white dark:bg-[#121118] border border-[#E2E8F0] dark:border-[#2E2B3A] text-[#2563EB] dark:text-[#93C5FD] flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
                  >
                    <Sparkles className={`w-5 h-5 shrink-0 ${aiLoading ? 'animate-pulse' : ''}`} aria-hidden="true" />
                  </button>
                </div>
              </form>

              {aiAnswer && (
                <div className="rounded-xl bg-[#EFF4FF] dark:bg-[#201E29] border border-blue-200/70 dark:border-[#2E2B3A] p-3 text-xs text-slate-800 dark:text-[#F4F3F8] leading-relaxed">
                  {aiAnswer}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
