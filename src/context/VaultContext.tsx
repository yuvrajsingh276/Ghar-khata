import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getT } from '../data/i18n';
import {
  addActivity,
  addRecord,
  createVault,
  deleteRecord,
  fetchActivities,
  fetchRecords,
  getOrSeedVault,
  isSupabaseConfigured,
  normalizeVaultCode,
  subscribeToVault,
  updateRecord,
  updateVaultProfile,
} from '../lib/supabase';
import { ActivityLog, HouseholdRecord, Language, Vault } from '../types/vault';

const LS_ACTIVE_VAULT_KEY = 'gharkhata_active_vault_code';
const LS_LANG_KEY = 'gharkhata_lang';

interface VaultContextValue {
  vaultCode: string | null;
  vault: Vault | null;
  records: HouseholdRecord[];
  activities: ActivityLog[];
  loading: boolean;
  lang: Language;
  t: ReturnType<typeof getT>;
  toggleLang: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  shareModalOpen: boolean;
  setShareModalOpen: (open: boolean) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  isDemoMode: boolean;
  openVaultByCode: (code: string) => Promise<boolean>;
  createNewVault: (code: string, familyName?: string, recoveryWhatsapp?: string) => Promise<Vault>;
  leaveVault: () => void;
  markRecordDone: (record: HouseholdRecord) => Promise<void>;
  extendRenewal: (record: HouseholdRecord, unit: 'month' | 'year') => Promise<void>;
  saveNewRecord: (record: HouseholdRecord) => Promise<void>;
  removeRecord: (id: string) => Promise<void>;
  updateRecordNotesOrLocation: (id: string, location: string) => Promise<void>;
  saveVaultProfile: (updates: Partial<Pick<Vault, 'family_name' | 'recovery_whatsapp' | 'members_count'>>) => Promise<void>;
}

const VaultContext = createContext<VaultContextValue | undefined>(undefined);

export const VaultProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [vaultCode, setVaultCode] = useState<string | null>(() => {
    localStorage.removeItem(LS_ACTIVE_VAULT_KEY);
    return null;
  });

  const [vault, setVault] = useState<Vault | null>(null);
  const [records, setRecords] = useState<HouseholdRecord[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState<boolean>(Boolean(vaultCode));
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem(LS_LANG_KEY);
    return saved === 'hi' ? 'hi' : 'en';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next = prev === 'en' ? 'hi' : 'en';
      localStorage.setItem(LS_LANG_KEY, next);
      return next;
    });
  }, []);

  const loadVaultData = useCallback(async (code: string) => {
    setLoading(true);
    try {
      const v = await getOrSeedVault(code);
      if (v) {
        setVault(v);
        const [recs, acts] = await Promise.all([
          fetchRecords(v.vault_code),
          fetchActivities(v.vault_code),
        ]);
        setRecords(recs);
        setActivities(acts);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!vaultCode) {
      setVault(null);
      setRecords([]);
      setActivities([]);
      setLoading(false);
      return;
    }

    loadVaultData(vaultCode);

    const unsubscribe = subscribeToVault(
      vaultCode,
      async () => {
        const recs = await fetchRecords(vaultCode);
        setRecords(recs);
      },
      async () => {
        const acts = await fetchActivities(vaultCode);
        setActivities(acts);
      }
    );

    const saveVaultProfile = useCallback(
    async (updates: Partial<Pick<Vault, 'family_name' | 'recovery_whatsapp' | 'members_count'>>) => {
      if (!vaultCode) return;
      await updateVaultProfile(vaultCode, updates);
      setVault((prev) => (prev ? { ...prev, ...updates } : prev));
    },
    [vaultCode]
  );

  return () => {
      unsubscribe();
    };
  }, [vaultCode, loadVaultData]);

  const syncUrlWithVault = (code: string | null) => {
    const url = new URL(window.location.href);
    if (code) {
      url.searchParams.set('vault', code);
    } else {
      url.searchParams.delete('vault');
    }
    window.history.replaceState({}, '', url.toString());
  };

  const openVaultByCode = useCallback(
    async (code: string): Promise<boolean> => {
      const normalized = normalizeVaultCode(code);
      const found = await getOrSeedVault(normalized);
      if (!found) return false;
      localStorage.setItem(LS_ACTIVE_VAULT_KEY, normalized);
      syncUrlWithVault(normalized);
      setVaultCode(normalized);
      return true;
    },
    []
  );

  const createNewVault = useCallback(
    async (code: string, familyName?: string, recoveryWhatsapp?: string): Promise<Vault> => {
      const created = await createVault(code, familyName, recoveryWhatsapp);
      localStorage.setItem(LS_ACTIVE_VAULT_KEY, created.vault_code);
      syncUrlWithVault(created.vault_code);
      setVaultCode(created.vault_code);
      setVault(created);
      const [recs, acts] = await Promise.all([
        fetchRecords(created.vault_code),
        fetchActivities(created.vault_code),
      ]);
      setRecords(recs);
      setActivities(acts);
      return created;
    },
    []
  );

  const leaveVault = useCallback(() => {
    localStorage.removeItem(LS_ACTIVE_VAULT_KEY);
    syncUrlWithVault(null);
    setVaultCode(null);
    setVault(null);
    setRecords([]);
    setActivities([]);
  }, []);

  const markRecordDone = useCallback(
    async (record: HouseholdRecord) => {
      if (!vaultCode) return;
      const isInsurance = record.category === 'insurance';
      const nextStatus = isInsurance ? 'renewed' : 'paid';
      const todayLabel = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      const newHistoryEntry = {
        id: `h-${Date.now()}`,
        date: todayLabel,
        description: isInsurance
          ? `Policy marked as Renewed — ₹${record.amount.toLocaleString('en-IN')}`
          : `Bill marked as Paid — ₹${record.amount.toLocaleString('en-IN')}`,
        descriptionHi: isInsurance
          ? `पॉलिसी नवीनीकृत चिह्नित — ₹${record.amount.toLocaleString('en-IN')}`
          : `बिल भुगतान पूर्ण चिह्नित — ₹${record.amount.toLocaleString('en-IN')}`,
        amount: record.amount,
        badge: isInsurance ? 'Renewed' : 'Paid',
        badgeHi: isInsurance ? 'नवीनीकृत' : 'भुगतान पूर्ण',
        type: (isInsurance ? 'renewal' : 'payment') as 'renewal' | 'payment',
      };

      const nextHistory = [newHistoryEntry, ...(record.history || [])];

      setRecords((prev) =>
        prev.map((r) =>
          r.id === record.id
            ? {
                ...r,
                status: nextStatus,
                is_urgent: false,
                urgency_rank: 5,
                history: nextHistory,
              }
            : r
        )
      );

      await updateRecord(record.id, vaultCode, {
        status: nextStatus,
        is_urgent: false,
        urgency_rank: 5,
        history: nextHistory,
      });

      const act: ActivityLog = {
        id: `act-${Date.now()}`,
        vault_code: vaultCode,
        title: record.title,
        title_hi: record.title_hi || record.title,
        detail: isInsurance ? 'marked as Renewed.' : 'marked as Paid.',
        detail_hi: isInsurance ? 'नवीनीकृत चिह्नित किया गया।' : 'भुगतान पूर्ण चिह्नित किया गया।',
        tone: 'emerald',
        created_at: new Date().toISOString(),
      };
      setActivities((prev) => [act, ...prev]);
      await addActivity(act);

      showToast(
        lang === 'hi'
          ? `${record.title_hi || record.title} — ${isInsurance ? 'नवीनीकृत' : 'भुगतान पूर्ण'}!`
          : `${record.title} marked as ${isInsurance ? 'Renewed' : 'Paid'}!`
      );
    },
    [vaultCode, lang, showToast]
  );

  const extendRenewal = useCallback(
    async (record: HouseholdRecord, unit: 'month' | 'year') => {
      if (!vaultCode) return;
      const base = new Date(record.due_or_expiry_date);
      const validBase = isNaN(base.getTime()) ? new Date() : base;
      if (unit === 'month') {
        validBase.setMonth(validBase.getMonth() + 1);
      } else {
        validBase.setFullYear(validBase.getFullYear() + 1);
      }
      const nextDate = validBase.toISOString().slice(0, 10);

      setRecords((prev) =>
        prev.map((r) =>
          r.id === record.id
            ? { ...r, due_or_expiry_date: nextDate, status: 'active', is_urgent: false }
            : r
        )
      );

      await updateRecord(record.id, vaultCode, {
        due_or_expiry_date: nextDate,
        status: 'active',
        is_urgent: false,
      });

      showToast(
        lang === 'hi'
          ? `अगली तिथि ${nextDate} तक बढ़ाई गई`
          : `Extended date to ${nextDate}`
      );
    },
    [vaultCode, lang, showToast]
  );

  const saveNewRecord = useCallback(
    async (record: HouseholdRecord) => {
      if (!vaultCode) return;
      await addRecord(record);
      setRecords((prev) => [record, ...prev]);

      const act: ActivityLog = {
        id: `act-${Date.now()}`,
        vault_code: vaultCode,
        title: record.title,
        title_hi: record.title_hi || record.title,
        detail: 'scanned & saved via GharKhata AI.',
        detail_hi: 'घरखाता AI द्वारा स्कैन और सहेजा गया।',
        tone: 'blue',
        created_at: new Date().toISOString(),
      };
      setActivities((prev) => [act, ...prev]);
      await addActivity(act);
    },
    [vaultCode]
  );

  const removeRecord = useCallback(
    async (id: string) => {
      if (!vaultCode) return;
      await deleteRecord(id, vaultCode);
      setRecords((prev) => prev.filter((r) => r.id !== id));
      showToast(lang === 'hi' ? 'रिकॉर्ड हटाया गया' : 'Record deleted');
    },
    [vaultCode, lang, showToast]
  );

  const updateRecordNotesOrLocation = useCallback(
    async (id: string, location: string) => {
      if (!vaultCode) return;
      setRecords((prev) =>
        prev.map((r) => (r.id === id ? { ...r, physical_location: location } : r))
      );
      await updateRecord(id, vaultCode, { physical_location: location });
      showToast(lang === 'hi' ? 'स्थान अपडेट किया गया' : 'Physical location updated');
    },
    [vaultCode, lang, showToast]
  );

  const saveVaultProfile = useCallback(
    async (updates: Partial<Pick<Vault, 'family_name' | 'recovery_whatsapp' | 'members_count'>>) => {
      if (!vaultCode) return;
      await updateVaultProfile(vaultCode, updates);
      setVault((prev) => (prev ? { ...prev, ...updates } : prev));
    },
    [vaultCode]
  );

  return (
    <VaultContext.Provider
      value={{
        vaultCode,
        vault,
        records,
        activities,
        loading,
        lang,
        t: getT(lang),
        toggleLang,
        searchQuery,
        setSearchQuery,
        shareModalOpen,
        setShareModalOpen,
        toast,
        showToast,
        isDemoMode: !isSupabaseConfigured,
        openVaultByCode,
        createNewVault,
        leaveVault,
        markRecordDone,
        extendRenewal,
        saveNewRecord,
        removeRecord,
        updateRecordNotesOrLocation,
        saveVaultProfile,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
};

export function useVault(): VaultContextValue {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error('useVault must be used within VaultProvider');
  return ctx;
}
