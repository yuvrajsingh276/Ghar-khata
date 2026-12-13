import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  Copy,
  Download,
  Globe,
  LogOut,
  Share2,
  ShieldCheck,
  UserPlus,
  Users,
  Volume2,
} from '../components/SolidIcons';
import { AnimatedThemeToggler } from '../components/magicui/AnimatedThemeToggler';
import HoldButton from '../components/reactbits/HoldButton';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { useVault } from '../context/VaultContext';

interface FamilyMember {
  id: string;
  name: string;
  role: string;
  phone?: string;
  whatsappSynced?: boolean;
  isAdmin?: boolean;
}

interface AlertPrefs {
  billReminders: boolean;
  warrantyAlerts: boolean;
  voiceReadAloud: boolean;
}

const getDefaultOwnerMember = (familyName?: string, recoveryWhatsapp?: string): FamilyMember[] => [
  {
    id: 'm-1',
    name: familyName?.trim() || 'Family Audit',
    role: 'Admin • Owner',
    phone: recoveryWhatsapp?.trim() || undefined,
    isAdmin: true,
    whatsappSynced: Boolean(recoveryWhatsapp?.trim()),
  },
];

export const SettingsPage: React.FC = () => {
  const {
    vaultCode,
    vault,
    records,
    activities,
    lang,
    toggleLang,
    setShareModalOpen,
    leaveVault,
    showToast,
    saveVaultProfile,
  } = useVault();
  const navigate = useNavigate();

  const membersStorageKey = `gharkhata_members_${vaultCode || 'default'}`;
  const prefsStorageKey = `gharkhata_prefs_${vaultCode || 'default'}`;

  const [familyName, setFamilyName] = useState(
    vault?.family_name && vault.family_name !== 'Family Audit' && vault.family_name !== 'Sharma Family Vault'
      ? vault.family_name
      : ''
  );
  const [recoveryWa, setRecoveryWa] = useState(vault?.recovery_whatsapp || '');
  const [copiedCode, setCopiedCode] = useState(false);
  const [sendingTestWa, setSendingTestWa] = useState(false);

  const [members, setMembers] = useState<FamilyMember[]>(() => {
    try {
      const saved = localStorage.getItem(membersStorageKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return getDefaultOwnerMember(vault?.family_name, vault?.recovery_whatsapp);
  });

  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('');
  const [newMemberPhone, setNewMemberPhone] = useState('');

  const [prefs, setPrefs] = useState<AlertPrefs>(() => {
    try {
      const saved = localStorage.getItem(prefsStorageKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return {
      billReminders: true,
      warrantyAlerts: true,
      voiceReadAloud: true,
    };
  });

  useEffect(() => {
    localStorage.setItem(membersStorageKey, JSON.stringify(members));
  }, [members, membersStorageKey]);

  useEffect(() => {
    localStorage.setItem(prefsStorageKey, JSON.stringify(prefs));
  }, [prefs, prefsStorageKey]);

  const handleCopyCode = async () => {
    if (!vaultCode) return;
    try {
      await navigator.clipboard.writeText(`#${vaultCode}`);
      setCopiedCode(true);
      showToast(lang === 'hi' ? `कोड #${vaultCode} कॉपी किया गया` : `Copied #${vaultCode}`);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast(`#${vaultCode}`);
    }
  };

  const openWhatsappWithCode = (rawPhone: string) => {
    const digits = rawPhone.replace(/\D/g, '');
    if (digits.length < 10 || !vaultCode) return;
    const targetDigits = digits.length === 10 ? `91${digits}` : digits;
    const magicLink = `${window.location.origin}/?vault=${encodeURIComponent(vaultCode)}`;
    const msg =
      lang === 'hi'
        ? `मेरा घरखाता परिवार वॉल्ट कोड: #${vaultCode}\nसीधा लिंक: ${magicLink}`
        : `My GharKhata Family Vault Code: #${vaultCode}\nMagic Link: ${magicLink}`;
    window.open(`https://wa.me/${targetDigits}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const handleSendTestWhatsappAlert = async () => {
    const digits = recoveryWa.replace(/\D/g, '');
    if (digits.length < 10) {
      showToast(
        lang === 'hi'
          ? 'कृपया पहले 10 अंकों का WhatsApp नंबर दर्ज करें'
          : 'Please enter a valid 10-digit WhatsApp number first'
      );
      return;
    }

    setSendingTestWa(true);
    try {
      const resp = await fetch('/api/send-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: recoveryWa,
          familyName: familyName.trim() || vault?.family_name || 'Family Audit',
          itemTitle: 'Sample Insurance Renewal Reminder',
          expiryDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
          amount: 2480,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Failed to send WhatsApp alert');
      }
      showToast(
        lang === 'hi'
          ? 'टेस्ट WhatsApp अलर्ट सफलतापूर्वक भेजा गया!'
          : 'Test WhatsApp alert sent successfully!'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send test alert';
      showToast(msg);
    } finally {
      setSendingTestWa(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextFamilyName = familyName.trim() || 'Family Audit';
    const nextWhatsapp = recoveryWa.trim();
    const waChanged = nextWhatsapp !== (vault?.recovery_whatsapp || '').trim();

    const updatedMembers = members.map((m) =>
      m.isAdmin
        ? {
            ...m,
            name: nextFamilyName,
            phone: nextWhatsapp || undefined,
            whatsappSynced: Boolean(nextWhatsapp),
          }
        : m
    );
    setMembers(updatedMembers);

    await saveVaultProfile({
      family_name: nextFamilyName,
      recovery_whatsapp: nextWhatsapp,
      members_count: updatedMembers.length,
    });

    if (waChanged && nextWhatsapp.replace(/\D/g, '').length >= 10) {
      openWhatsappWithCode(nextWhatsapp);
    }

    showToast(lang === 'hi' ? 'वॉल्ट सेटिंग्स सहेजी गईं' : 'Vault settings saved');
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newMemberName.trim();
    if (!cleanName) return;
    const cleanRole = newMemberRole.trim() || (lang === 'hi' ? 'परिवार सदस्य' : 'Family Member');
    const cleanPhone = newMemberPhone.trim();
    const added: FamilyMember = {
      id: `m-${Date.now()}`,
      name: cleanName,
      role: cleanRole,
      phone: cleanPhone || undefined,
      whatsappSynced: false,
    };
    setMembers((prev) => [...prev, added]);
    setNewMemberName('');
    setNewMemberRole('');
    setNewMemberPhone('');
    showToast(
      lang === 'hi'
        ? `${cleanName} को परिवार वॉल्ट में जोड़ा गया`
        : `${cleanName} added to family vault`
    );
  };

  const handleRemoveMember = (member: FamilyMember) => {
    if (member.isAdmin) {
      showToast(
        lang === 'hi' ? 'मुख्य एडमिन को हटाया नहीं जा सकता' : 'Primary vault admin cannot be removed'
      );
      return;
    }
    setMembers((prev) => prev.filter((m) => m.id !== member.id));
    showToast(
      lang === 'hi'
        ? `${member.name} को हटाया गया`
        : `${member.name} removed from vault`
    );
  };

  const handleSyncMemberWhatsapp = (member: FamilyMember) => {
    const digits = (member.phone || '').replace(/\D/g, '');
    const magicLink = `${window.location.origin}/?vault=${encodeURIComponent(vaultCode || '')}`;
    const msg =
      lang === 'hi'
        ? `नमस्ते ${member.name}! ${familyName} (#${vaultCode}) में जुड़ने के लिए इस लिंक पर क्लिक करें: ${magicLink}`
        : `Hi ${member.name}! Join ${familyName} (#${vaultCode}) on Ghar Khata: ${magicLink}`;
    const waUrl = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setMembers((prev) =>
      prev.map((m) => (m.id === member.id ? { ...m, whatsappSynced: true } : m))
    );
    showToast(
      lang === 'hi'
        ? `${member.name} के लिए WhatsApp सिंक भेजा गया`
        : `WhatsApp sync invite opened for ${member.name}`
    );
  };

  const handleExportBackup = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      vault_code: vaultCode,
      family_name: familyName,
      members,
      records,
      activities,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GharKhata_${vaultCode || 'backup'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(lang === 'hi' ? 'वॉल्ट बैकअप डाउनलोड हो रहा है' : 'Downloading vault backup (.json)');
  };

  const handleLogout = () => {
    leaveVault();
    showToast(lang === 'hi' ? 'आप लॉगआउट हो गए हैं' : 'Logged out of Family Vault');
    navigate('/onboarding');
  };

  return (
    <div className="space-y-6 max-w-[980px] mx-auto">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-semibold tracking-[-0.02em] text-slate-900 dark:text-[#F4F3F8]">
            {lang === 'hi' ? 'वॉल्ट सेटिंग्स' : 'Vault Settings'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8F8C9E] mt-1">
            {lang === 'hi'
              ? 'परिवार के सदस्यों, अलर्ट, भाषा और वॉल्ट बैकअप को प्रबंधित करें।'
              : 'Manage family members, reminders, language, and session security.'}
          </p>
        </div>
      </div>

      {/* 1. Vault Identity & Access */}
      <section className="gk-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0] dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#D4D2DF] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-heading font-semibold text-slate-900 dark:text-white">
                {lang === 'hi' ? 'परिवार वॉल्ट प्रोफ़ाइल' : 'Family Vault Profile'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'hi'
                  ? 'नाम, रिकवरी WhatsApp और साझा कोड प्रबंधित करें'
                  : 'Update household name, WhatsApp recovery, and share access'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-full bg-[#EFF4FF] dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-400 border border-blue-200 dark:border-blue-800 text-xs font-mono font-bold tabular-nums">
              #{vaultCode}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="gk-btn-secondary !min-h-[36px] px-3 text-xs"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? (lang === 'hi' ? 'कॉपी' : 'Copied') : (lang === 'hi' ? 'कॉपी करें' : 'Copy')}</span>
            </button>
            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="gk-btn-secondary !min-h-[36px] px-3 text-xs"
            >
              <Share2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400" />
              <span>{lang === 'hi' ? 'शेयर' : 'Share'}</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label
              htmlFor="settings-family-name"
              className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5"
            >
              {lang === 'hi' ? 'परिवार वॉल्ट का नाम' : 'Family Vault Name'}
            </label>
            <input
              id="settings-family-name"
              type="text"
              value={familyName}
              onChange={(e) => setFamilyName(e.target.value)}
              placeholder="Family Audit"
              className="min-h-[44px] w-full rounded-xl border border-[#E2E8F0] dark:border-[#2E2B3A] bg-[#F8FAFC] dark:bg-[#201E29] px-3.5 text-sm text-slate-900 dark:text-[#F4F3F8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div>
            <label
              htmlFor="settings-recovery-wa"
              className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5"
            >
              {lang === 'hi' ? 'रिकवरी WhatsApp नंबर' : 'Recovery WhatsApp Number'}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="settings-recovery-wa"
                type="tel"
                value={recoveryWa}
                onChange={(e) => setRecoveryWa(e.target.value)}
                className="min-h-[44px] flex-1 rounded-xl border border-[#E2E8F0] dark:border-[#2E2B3A] bg-[#F8FAFC] dark:bg-[#201E29] px-3.5 text-sm text-slate-900 dark:text-[#F4F3F8] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
              <button type="submit" className="gk-btn-primary px-5 shrink-0">
                {lang === 'hi' ? 'सहेजें' : 'Save'}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'hi'
                ? "डेमो टेस्टिंग के दौरान WhatsApp अलर्ट पाने के लिए, WhatsApp पर एक बार +1 737 250 8034 पर 'join twilio-trial' भेजें।"
                : "To receive WhatsApp alerts during demo testing, send 'join twilio-trial' to +1 737 250 8034 on WhatsApp once."}
            </p>
          </div>

          {recoveryWa.replace(/\D/g, '').length >= 10 && (
            <div className="sm:col-span-2 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={sendingTestWa}
                onClick={handleSendTestWhatsappAlert}
                className="gk-btn-secondary text-xs px-4 !min-h-[38px]"
              >
                <WhatsAppIcon className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>
                  {sendingTestWa
                    ? lang === 'hi'
                      ? 'भेजा जा रहा है...'
                      : 'Sending...'
                    : lang === 'hi'
                    ? 'टेस्ट WhatsApp अलर्ट भेजें'
                    : 'Send Test WhatsApp Alert'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => openWhatsappWithCode(recoveryWa)}
                className="gk-btn-whatsapp text-xs px-4 !min-h-[38px]"
              >
                <WhatsAppIcon className="w-3.5 h-3.5" inverse />
                <span>
                  {lang === 'hi'
                    ? 'WhatsApp पर वॉल्ट कोड भेजें'
                    : 'Send Vault Code on WhatsApp'}
                </span>
              </button>
            </div>
          )}
        </form>
      </section>

      {/* 2. Family Members (Add & Remove Member) */}
      <section className="gk-card p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0] dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#D4D2DF] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-heading font-semibold text-slate-900 dark:text-white">
                {lang === 'hi'
                  ? `परिवार के सदस्य (${members.length})`
                  : `Family Members (${members.length})`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'hi'
                  ? 'इस साझा वॉल्ट में सदस्य जोड़ें या हटाएँ'
                  : 'Add or remove household members who share this vault'}
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
          {members.map((member) => (
            <div
              key={member.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[#EFF4FF] dark:bg-blue-950/70 text-[#1E3A8A] dark:text-blue-300 font-heading font-bold text-xs flex items-center justify-center shrink-0">
                  {member.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {member.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {member.role}
                    {member.phone ? ` • ${member.phone}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap pl-12 sm:pl-0 sm:justify-end">
                <button
                  type="button"
                  onClick={() => handleSyncMemberWhatsapp(member)}
                  className="min-h-[38px] px-3 rounded-full bg-emerald-50 dark:bg-[#201E29] hover:bg-emerald-100 dark:hover:bg-[#2A2736] border border-emerald-200 dark:border-[#2E2B3A] text-[#16A34A] dark:text-emerald-400 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {member.whatsappSynced
                      ? lang === 'hi'
                        ? 'सिंक किया गया'
                        : 'Synced'
                      : lang === 'hi'
                      ? 'WhatsApp सिंक'
                      : 'Sync WhatsApp'}
                  </span>
                </button>

                {member.isAdmin ? (
                  <span className="min-w-[132px] h-[38px] px-3 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#16A34A] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold inline-flex items-center justify-center shrink-0">
                    {lang === 'hi' ? 'एडमिन' : 'Owner'}
                  </span>
                ) : (
                  <HoldButton
                    label={lang === 'hi' ? 'हटाने के लिए दबाएँ' : 'Hold to Remove'}
                    holdingLabel={lang === 'hi' ? 'दबाए रखें...' : 'Keep holding...'}
                    onComplete={() => handleRemoveMember(member)}
                    durationMs={850}
                    className="!min-h-[38px] shrink-0"
                  />
                )}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2">
          <input
            type="text"
            value={newMemberName}
            onChange={(e) => setNewMemberName(e.target.value)}
            placeholder={lang === 'hi' ? 'नए सदस्य का नाम' : 'New member name'}
            className="sm:col-span-3 min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#2E2B3A] bg-[#F8FAFC] dark:bg-[#201E29] px-3.5 text-sm text-slate-900 dark:text-[#F4F3F8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          <input
            type="text"
            value={newMemberRole}
            onChange={(e) => setNewMemberRole(e.target.value)}
            placeholder={lang === 'hi' ? 'रिश्ता (जैसे भाई, माँ)' : 'Relation (e.g. Brother, Mom)'}
            className="sm:col-span-3 min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#2E2B3A] bg-[#F8FAFC] dark:bg-[#201E29] px-3.5 text-sm text-slate-900 dark:text-[#F4F3F8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          <input
            type="tel"
            value={newMemberPhone}
            onChange={(e) => setNewMemberPhone(e.target.value)}
            placeholder={lang === 'hi' ? 'मोबाइल / WhatsApp नंबर' : 'Mobile / WhatsApp number'}
            className="sm:col-span-3 min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#2E2B3A] bg-[#F8FAFC] dark:bg-[#201E29] px-3.5 text-sm tabular-nums text-slate-900 dark:text-[#F4F3F8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          <button type="submit" className="sm:col-span-3 gk-btn-outline-indigo px-4">
            <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{lang === 'hi' ? 'सदस्य जोड़ें' : 'Add Member'}</span>
          </button>
        </form>
      </section>

      {/* 3. Preferences, Alerts & Appearance */}
      <section className="gk-card p-6 space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-[#E2E8F0] dark:border-slate-800">
          <div className="w-10 h-10 rounded-full bg-[#EFF4FF] dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-heading font-semibold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'प्राथमिकताएँ और अलर्ट' : 'Preferences & Alerts'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'hi'
                ? 'भाषा, थीम और रिमाइंडर सेट करें'
                : 'Customize language, theme appearance, and reminder channels'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Language Switch */}
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {lang === 'hi' ? 'ऐप भाषा' : 'App Language'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'hi' ? 'हिंदी सक्रिय' : 'English active'}
                </div>
              </div>
            </div>
            <button type="button" onClick={toggleLang} className="gk-btn-secondary !min-h-[38px] px-3.5 text-xs">
              {lang === 'en' ? 'Switch to हिंदी' : 'Switch to English'}
            </button>
          </div>

          {/* Theme Switch */}
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {lang === 'hi' ? 'डार्क / लाइट थीम' : 'Theme Appearance'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'hi' ? 'आँखों के आराम के लिए थीम बदलें' : 'Toggle between light and dark mode'}
              </div>
            </div>
            <AnimatedThemeToggler />
          </div>

          {/* Bill Reminders Toggle */}
          <label className="p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] flex items-center justify-between gap-3 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <WhatsAppIcon className="w-4 h-4 text-[#16A34A]" />
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {lang === 'hi' ? '7-दिन WhatsApp बिल रिमाइंडर' : '7-Day WhatsApp Bill Reminders'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'hi' ? 'अंतिम तिथि से पहले ऑटो अलर्ट' : 'Auto-notify before due dates'}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.billReminders}
              onChange={(e) => setPrefs((p) => ({ ...p, billReminders: e.target.checked }))}
              className="w-5 h-5 accent-[#2563EB] cursor-pointer"
            />
          </label>

          {/* Voice Read-Aloud Toggle */}
          <label className="p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] flex items-center justify-between gap-3 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Volume2 className="w-4 h-4 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {lang === 'hi' ? 'वॉइस रीड-अलाउड' : 'Voice Read-Aloud'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'hi' ? 'वरिष्ठ सदस्यों के लिए बोलकर सुनाएँ' : 'Accessibility audio for elders'}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.voiceReadAloud}
              onChange={(e) => setPrefs((p) => ({ ...p, voiceReadAloud: e.target.checked }))}
              className="w-5 h-5 accent-[#2563EB] cursor-pointer"
            />
          </label>
        </div>
      </section>

      {/* 4. Data Backup & Session Logout */}
      <section className="gk-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-heading font-semibold text-slate-900 dark:text-white">
            {lang === 'hi' ? 'डेटा बैकअप और सेशन' : 'Vault Backup & Session'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {lang === 'hi'
              ? 'अपने परिवार के सभी रिकॉर्ड की JSON कॉपी डाउनलोड करें या लॉगआउट करें।'
              : 'Download an offline JSON backup of your records or sign out of this browser.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={handleExportBackup} className="gk-btn-secondary px-4 text-xs">
            <Download className="w-4 h-4 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
            <span>{lang === 'hi' ? 'बैकअप डाउनलोड (.json)' : 'Export Backup (.json)'}</span>
          </button>

          <button type="button" onClick={handleLogout} className="gk-btn-pdf px-5 text-xs">
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{lang === 'hi' ? 'वॉल्ट से लॉगआउट करें' : 'Logout from Vault'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
