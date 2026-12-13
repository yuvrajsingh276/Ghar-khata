import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpDown,
  FileCheck2,
  Layers,
  Plus,
  Receipt,
  Search,
  ShieldCheck,
  Umbrella,
} from '../components/SolidIcons';
import { RecordCard } from '../components/RecordCard';
import VoicePill from '../components/reactbits/VoicePill';
import { useVault } from '../context/VaultContext';
import { isDailyExpenseRecord } from '../lib/expenseUtils';
import { getActiveMemberCount } from '../lib/supabase';

type FilterTab = 'all' | 'warranties' | 'bills' | 'insurance' | 'property' | 'urgent';
type SortOption = 'urgency' | 'date' | 'amount';

export const AllRecordsPage: React.FC = () => {
  const { records, vaultCode, vault, t, lang, searchQuery, showToast } = useVault();
  const navigate = useNavigate();

  const [localSearch, setLocalSearch] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [sortBy, setSortBy] = useState<SortOption>('urgency');

  const vaultRecords = useMemo(
    () => records.filter((r) => !isDailyExpenseRecord(r)),
    [records]
  );

  const counts = useMemo(
    () => ({
      all: vaultRecords.length,
      warranties: vaultRecords.filter((r) => r.category === 'warranties').length,
      bills: vaultRecords.filter((r) => r.category === 'bills').length,
      insurance: vaultRecords.filter((r) => r.category === 'insurance').length,
      property: vaultRecords.filter((r) => r.category === 'property').length,
      urgent: vaultRecords.filter(
        (r) => r.is_urgent && r.status !== 'paid' && r.status !== 'renewed'
      ).length,
    }),
    [vaultRecords]
  );

  const filtered = useMemo(() => {
    const q = (localSearch || searchQuery).trim().toLowerCase();
    const list = vaultRecords.filter((r) => {
      const tabOk =
        activeTab === 'all'
          ? true
          : activeTab === 'urgent'
          ? r.is_urgent && r.status !== 'paid' && r.status !== 'renewed'
          : r.category === activeTab;

      const searchOk =
        !q ||
        r.title.toLowerCase().includes(q) ||
        (r.title_hi || '').toLowerCase().includes(q) ||
        r.provider.toLowerCase().includes(q) ||
        r.consumer_or_policy_no.toLowerCase().includes(q);

      return tabOk && searchOk;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'urgency') return (a.urgency_rank || 99) - (b.urgency_rank || 99);
      if (sortBy === 'amount') return (b.amount || 0) - (a.amount || 0);
      return a.due_or_expiry_date.localeCompare(b.due_or_expiry_date);
    });
  }, [vaultRecords, localSearch, searchQuery, activeTab, sortBy]);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold text-slate-500 dark:text-[#8F8C9E] uppercase tracking-wider flex items-center gap-1.5">
            <span>{t.records.breadcrumb}</span>
            <span>•</span>
            <span className="text-[#2563EB] dark:text-[#93C5FD] tabular-nums font-semibold">#{vaultCode}</span>
          </div>
          <h1 className="text-2xl font-heading font-bold text-slate-900 dark:text-[#F4F3F8] tracking-tight mt-1">
            {t.records.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8F8C9E] font-medium mt-0.5">
            {vaultRecords.length} {t.dashboard.docsCount} • {getActiveMemberCount(vaultCode)}{' '}
            {t.dashboard.activeMembers}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/scan?vault=${encodeURIComponent(vaultCode || '')}`)}
          className="gk-btn-primary px-5"
        >
          <Plus className="w-4 h-4" />
          <span>{t.nav.scanBill}</span>
        </button>
      </div>

      {/* Controls Card */}
      <div className="gk-card p-5 space-y-4">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-gray-400 dark:text-[#8F8C9E] absolute left-3.5 pointer-events-none" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder={t.records.searchPlaceholder}
            className="w-full min-h-[44px] pl-10 pr-12 text-sm bg-gray-50 dark:bg-[#201E29] rounded-full border border-gray-200 dark:border-[#2E2B3A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] focus:bg-white dark:focus:bg-[#201E29] text-gray-900 dark:text-[#F4F3F8] placeholder:text-gray-400 dark:placeholder:text-[#8F8C9E]"
          />
          <div className="absolute right-1.5 flex items-center">
            <VoicePill
              lang={lang}
              onTranscript={(text) => {
                setLocalSearch(text);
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

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-dashed border-[#E2E8F0] dark:border-[#22202B]">
          <div role="tablist" className="flex items-center gap-1 bg-slate-100/80 dark:bg-[#201E29] p-1 rounded-full border border-[#E2E8F0] dark:border-[#2E2B3A] w-full lg:w-auto overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: `${t.records.allRecords} (${counts.all})`, icon: Layers },
                { id: 'warranties', label: `${t.categories.warranties} (${counts.warranties})`, icon: ShieldCheck },
                { id: 'bills', label: `${t.categories.bills} (${counts.bills})`, icon: Receipt },
                { id: 'insurance', label: `${t.categories.insurance} (${counts.insurance})`, icon: Umbrella },
                { id: 'property', label: `${t.categories.property} (${counts.property})`, icon: FileCheck2 },
                { id: 'urgent', label: `${t.categories.urgent} (${counts.urgent})`, icon: AlertTriangle },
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
                  className={`h-[36px] px-3.5 rounded-full text-xs font-heading transition-all cursor-pointer active:scale-[0.98] inline-flex items-center gap-1.5 whitespace-nowrap ${
                    selected
                      ? tab.id === 'urgent'
                        ? 'bg-[#DC2626] text-white font-semibold shadow-sm'
                        : 'bg-[#2563EB] text-white font-semibold shadow-sm'
                      : tab.id === 'urgent'
                      ? 'bg-transparent text-red-500/60 dark:text-red-400/60 font-medium hover:text-[#DC2626] dark:hover:text-red-400 hover:bg-red-50/60 dark:hover:bg-[#2A2736]'
                      : 'bg-transparent text-slate-400 dark:text-[#787488] font-medium hover:text-slate-700 dark:hover:text-[#D4D2DF] hover:bg-white/70 dark:hover:bg-[#2A2736]'
                  }`}
                >
                  <TabIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end lg:self-auto">
            <label htmlFor="allRecordsSort" className="text-xs text-slate-500 dark:text-[#8F8C9E] font-semibold inline-flex items-center gap-1 whitespace-nowrap">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 dark:text-[#8F8C9E]" aria-hidden="true" />
              <span>{t.dashboard.sortBy}</span>
            </label>
            <select
              id="allRecordsSort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-[44px] py-0 px-3.5 rounded-full bg-slate-50 dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] text-xs font-semibold text-slate-800 dark:text-[#F4F3F8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 cursor-pointer"
            >
              <option value="urgency">{t.dashboard.sortUrgency}</option>
              <option value="date">{t.dashboard.sortDate}</option>
              <option value="amount">{t.dashboard.sortAmount}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="text-xs font-semibold text-[#475569]">
        {t.records.showing} {filtered.length} {t.records.of} {vaultRecords.length} {t.records.items}
      </div>

      {/* 2-Column Records Grid */}
      {filtered.length === 0 ? (
        <div className="gk-card p-12 text-center text-sm text-slate-500">
          {t.dashboard.noRecordsMatch}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((rec) => (
            <RecordCard key={rec.id} record={rec} />
          ))}
        </div>
      )}
    </div>
  );
};
