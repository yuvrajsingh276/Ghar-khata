import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, TrendingUp, Utensils } from 'lucide-react';
import {
  CalendarClock,
  Camera,
  CheckCircle2,
  ChevronRight,
  FileText,
  IndianRupee,
  Receipt,
  Search,
} from '../components/SolidIcons';
import BorderGlow from '../components/reactbits/BorderGlow';
import { useVault } from '../context/VaultContext';
import { isDailyExpenseRecord } from '../lib/expenseUtils';
import { HouseholdRecord } from '../types/vault';

export const DailyExpensesPage: React.FC = () => {
  const { records, lang } = useVault();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [activeSub, setActiveSub] = useState<string>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const expenseRecords = useMemo(
    () =>
      records
        .filter((r) => isDailyExpenseRecord(r))
        .sort((a, b) => (b.due_or_expiry_date || b.created_at || '').localeCompare(a.due_or_expiry_date || a.created_at || '')),
    [records]
  );

  const subCategoryStats = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    expenseRecords.forEach((r) => {
      const label = r.sub_category && r.sub_category !== 'Utility Bill' ? r.sub_category : 'Daily Expense';
      const cur = map.get(label) || { count: 0, total: 0 };
      cur.count += 1;
      cur.total += Number(r.amount) || 0;
      map.set(label, cur);
    });
    return Array.from(map.entries())
      .map(([name, stat]) => ({ name, ...stat }))
      .sort((a, b) => b.total - a.total);
  }, [expenseRecords]);

  const totalSpent = useMemo(
    () => expenseRecords.reduce((sum, r) => sum + (Number(r.amount) || 0), 0),
    [expenseRecords]
  );

  const currentMonthSpent = useMemo(() => {
    const prefix = new Date().toISOString().slice(0, 7); // YYYY-MM
    return expenseRecords
      .filter((r) => (r.due_or_expiry_date || r.created_at || '').startsWith(prefix))
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  }, [expenseRecords]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenseRecords.filter((r) => {
      const label = r.sub_category && r.sub_category !== 'Utility Bill' ? r.sub_category : 'Daily Expense';
      const subOk = activeSub === 'all' || label === activeSub;
      if (!subOk) return false;
      if (!q) return true;
      const inItems = r.items?.some((it) => it.name.toLowerCase().includes(q));
      return (
        r.title.toLowerCase().includes(q) ||
        r.provider.toLowerCase().includes(q) ||
        label.toLowerCase().includes(q) ||
        Boolean(inItems)
      );
    });
  }, [expenseRecords, activeSub, search]);

  const filteredTotal = useMemo(
    () => filtered.reduce((sum, r) => sum + (Number(r.amount) || 0), 0),
    [filtered]
  );

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getSubIcon = (sub: string) => {
    const s = sub.toLowerCase();
    if (s.includes('rest') || s.includes('food') || s.includes('cafe') || s.includes('din')) {
      return Utensils;
    }
    if (s.includes('groc') || s.includes('shop') || s.includes('mart')) {
      return ShoppingBag;
    }
    return Receipt;
  };

  const topCategory = subCategoryStats[0];

  return (
    <div className="space-y-6">
      {/* Page Header — Distinct Spend-Tracker Identity */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#93C5FD]">
            <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'hi' ? 'दैनिक खर्च खाता' : 'Personal Spend Ledger'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900 dark:text-[#F4F3F8] tracking-tight mt-0.5">
            {lang === 'hi' ? 'दैनिक खर्च (Daily Expenses)' : 'Daily Expenses'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8F8C9E] mt-0.5">
            {lang === 'hi'
              ? 'रेस्टोरेंट, किराना और रोज़मर्रा की रसीदों का आइटम-वार हिसाब'
              : 'Itemized log of restaurant, grocery, and everyday receipts — separate from your Household Vault.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/scan')}
          className="gk-btn-primary px-5"
        >
          <Camera className="w-4 h-4" />
          <span>{lang === 'hi' ? 'नई रसीद जोड़ें' : 'Scan Receipt'}</span>
        </button>
      </div>

      {/* 3-Column Spend KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <BorderGlow
          className="shadow-[0_10px_28px_-12px_rgba(37,99,235,0.28)]"
          glowColor="rgba(59, 130, 246, 0.25)"
          glowAccent="rgba(147, 197, 253, 0.7)"
          durationSec={7}
        >
          <div className="rounded-[20.5px] bg-gradient-to-br from-[#2B59F2] to-[#1E3A8A] p-5 text-white h-full flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-semibold text-blue-100">
              <span>{lang === 'hi' ? 'कुल खर्च' : 'Total Spent'}</span>
              <IndianRupee className="w-4 h-4 opacity-80" />
            </div>
            <div className="mt-2">
              <div className="text-2xl sm:text-3xl font-heading font-extrabold tabular-nums">
                ₹{totalSpent.toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-blue-100/90 mt-1">
                {expenseRecords.length} {lang === 'hi' ? 'रसीदें सेव हैं' : 'receipts logged'}
              </div>
            </div>
          </div>
        </BorderGlow>

        <div className="gk-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-[#8F8C9E]">
            <span>{lang === 'hi' ? 'इस महीने का खर्च' : 'This Month'}</span>
            <CalendarClock className="w-4 h-4 text-[#2563EB] dark:text-[#93C5FD]" />
          </div>
          <div className="mt-2">
            <div className="text-2xl sm:text-3xl font-heading font-extrabold text-slate-900 dark:text-[#F4F3F8] tabular-nums">
              ₹{currentMonthSpent.toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
              {lang === 'hi' ? 'सभी भुगतान पूर्ण' : 'All receipts settled'}
            </div>
          </div>
        </div>

        <div className="gk-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-[#8F8C9E]">
            <span>{lang === 'hi' ? 'सबसे ज़्यादा खर्च' : 'Top Spend Category'}</span>
            <TrendingUp className="w-4 h-4 text-[#16A34A] dark:text-emerald-400" />
          </div>
          {topCategory ? (
            <div className="mt-2">
              <div className="text-xl font-heading font-bold text-slate-900 dark:text-[#F4F3F8] truncate">
                {topCategory.name}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8F8C9E] mt-1 tabular-nums">
                <span>₹{topCategory.total.toLocaleString('en-IN')}</span>
                <span className="font-semibold text-[#2563EB] dark:text-[#93C5FD]">
                  {totalSpent > 0 ? Math.round((topCategory.total / totalSpent) * 100) : 0}%
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-2 text-sm text-slate-400 dark:text-[#8F8C9E]">
              {lang === 'hi' ? 'कोई डेटा नहीं' : 'No data yet'}
            </div>
          )}
        </div>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="gk-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === 'hi'
                ? 'दुकान या आइटम खोजें (जैसे Paneer, Atta, Coffee)...'
                : 'Search store or item (e.g. Paneer, Atta, Coffee)...'
            }
            className="min-h-[42px] w-full rounded-full border border-slate-200 dark:border-[#2E2B3A] bg-slate-50/70 dark:bg-[#201E29] pl-10 pr-4 text-sm text-slate-900 dark:text-[#F4F3F8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveSub('all')}
            className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeSub === 'all'
                ? 'bg-[#2563EB] text-white shadow-sm'
                : 'bg-slate-100 dark:bg-[#201E29] text-slate-600 dark:text-[#D4D2DF] hover:bg-slate-200 dark:hover:bg-[#2A2736]'
            }`}
          >
            {lang === 'hi' ? 'सभी' : 'All'} ({expenseRecords.length})
          </button>
          {subCategoryStats.map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => setActiveSub(cat.name)}
              className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                activeSub === cat.name
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-[#201E29] text-slate-600 dark:text-[#D4D2DF] hover:bg-slate-200 dark:hover:bg-[#2A2736]'
              }`}
            >
              {cat.name} ({cat.count})
            </button>
          ))}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-[#8F8C9E] px-1">
        <span>
          {lang === 'hi' ? 'दिखा रहे हैं' : 'Showing'} {filtered.length}{' '}
          {lang === 'hi' ? 'रसीदें' : 'receipts'}
        </span>
        {filtered.length > 0 && (
          <span className="tabular-nums font-bold text-slate-700 dark:text-[#F4F3F8]">
            {lang === 'hi' ? 'कुल राशि' : 'Filtered Total'}: ₹{filteredTotal.toLocaleString('en-IN')}
          </span>
        )}
      </div>

      {/* Itemized Receipt Cards */}
      {filtered.length === 0 ? (
        <div className="gk-card p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#93C5FD] flex items-center justify-center mx-auto">
            <Receipt className="w-6 h-6" />
          </div>
          <h2 className="text-base font-heading font-bold text-slate-900 dark:text-[#F4F3F8]">
            {lang === 'hi' ? 'अभी कोई दैनिक खर्च नहीं है' : 'No daily expenses logged yet'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-[#8F8C9E] max-w-md mx-auto">
            {lang === 'hi'
              ? 'कोई भी रेस्टोरेंट, किराना या शॉपिंग रसीद स्कैन करें—हर आइटम की कीमत और कुल खर्च यहाँ साफ-साफ दिखेगा।'
              : 'Scan any restaurant, grocery, or shopping receipt—every item and its price will appear neatly here.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/scan')}
            className="gk-btn-primary mt-2"
          >
            <Camera className="w-4 h-4" />
            <span>{lang === 'hi' ? 'रसीद स्कैन करें' : 'Scan a Receipt'}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {filtered.map((rec: HouseholdRecord) => {
            const label =
              rec.sub_category && rec.sub_category !== 'Utility Bill'
                ? rec.sub_category
                : 'Daily Expense';
            const SubIcon = getSubIcon(label);
            const items = rec.items || [];
            const isExpanded = Boolean(expandedIds[rec.id]);
            const visibleItems = isExpanded ? items : items.slice(0, 4);

            return (
              <article
                key={rec.id}
                onClick={() => navigate(`/record/${rec.id}`)}
                className="gk-card p-5 space-y-4 cursor-pointer hover:border-[#2563EB]/40 dark:hover:border-blue-500/40 transition-all group"
              >
                {/* Receipt Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#93C5FD] flex items-center justify-center shrink-0">
                      <SubIcon className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-heading font-bold text-base text-slate-900 dark:text-[#F4F3F8] truncate group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                        {rec.provider || rec.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-[#8F8C9E] truncate">
                        {rec.due_or_expiry_date}
                        {rec.consumer_or_policy_no ? ` • #${rec.consumer_or_policy_no}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-lg font-heading font-extrabold text-slate-900 dark:text-[#F4F3F8] tabular-nums">
                      ₹{Number(rec.amount || 0).toLocaleString('en-IN')}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#16A34A] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{label}</span>
                    </span>
                  </div>
                </div>

                {/* Clean Itemized Receipt Table */}
                {items.length > 0 ? (
                  <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] overflow-hidden">
                    <div className="grid grid-cols-12 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8F8C9E] border-b border-dashed border-slate-200 dark:border-[#2E2B3A]">
                      <span className="col-span-7">{lang === 'hi' ? 'आइटम' : 'Item'}</span>
                      <span className="col-span-2 text-right">{lang === 'hi' ? 'मात्रा' : 'Qty'}</span>
                      <span className="col-span-3 text-right">{lang === 'hi' ? 'राशि' : 'Amount'}</span>
                    </div>
                    <div className="divide-y divide-slate-200/60 dark:divide-[#2E2B3A]">
                      {visibleItems.map((it, idx) => (
                        <div key={idx} className="grid grid-cols-12 px-3 py-2 text-xs items-center">
                          <span className="col-span-7 font-medium text-slate-800 dark:text-[#F4F3F8] truncate pr-2">
                            {it.name}
                          </span>
                          <span className="col-span-2 text-right text-slate-500 dark:text-[#8F8C9E] tabular-nums">
                            ×{it.qty}
                          </span>
                          <span className="col-span-3 text-right font-semibold text-slate-900 dark:text-[#F4F3F8] tabular-nums">
                            ₹{it.amount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>
                    {items.length > 4 && (
                      <button
                        type="button"
                        onClick={(e) => toggleExpand(rec.id, e)}
                        className="w-full py-2 text-[11px] font-bold text-[#2563EB] dark:text-[#93C5FD] bg-white/60 dark:bg-[#121118]/50 hover:bg-white dark:hover:bg-[#121118] border-t border-slate-200/70 dark:border-[#2E2B3A] transition-colors cursor-pointer"
                      >
                        {isExpanded
                          ? lang === 'hi'
                            ? 'कम दिखाएं'
                            : 'Show fewer items'
                          : lang === 'hi'
                          ? `सभी ${items.length} आइटम्स देखें`
                          : `Show all ${items.length} items`}
                      </button>
                    )}
                  </div>
                ) : (
                  rec.notes && (
                    <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] px-3.5 py-2.5 text-xs text-slate-600 dark:text-[#D4D2DF] line-clamp-2">
                      {rec.notes}
                    </div>
                  )
                )}

                {/* Card Footer */}
                <div className="flex items-center justify-between pt-1 text-xs font-semibold text-[#2563EB] dark:text-[#93C5FD]">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'पूरी रसीद फोटो देखें' : 'Open Full Receipt & Photo'}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
