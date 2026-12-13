import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import {
  ArrowUpDown,
  Camera,
  Check,
  ChevronRight,
  FolderOpen,
  Globe,
  Info,
  LayoutGrid,
  Receipt,
  Settings,
  Share2,
  ShieldCheck,
} from './SolidIcons';
import { useVault } from '../context/VaultContext';
import { AnimatedThemeToggler } from './magicui/AnimatedThemeToggler';
import { PixelBackground } from './PixelBackground';
import VoicePill from './reactbits/VoicePill';
import { ShareModal } from './ShareModal';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    vaultCode,
    t,
    lang,
    toggleLang,
    setShareModalOpen,
    toast,
    isDemoMode,
    leaveVault,
    setSearchQuery,
    showToast,
  } = useVault();
  const [footerSearch, setFooterSearch] = useState('');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const navTo = (path: string) => {
    const suffix = vaultCode ? `?vault=${encodeURIComponent(vaultCode)}` : '';
    navigate(`${path}${suffix}`);
  };

  const navItems = [
    {
      id: 'dashboard',
      icon: LayoutGrid,
      label: t.nav.dashboard,
      shortLabel: t.nav.dashboard,
      active: isActive('/'),
      onClick: () => navTo('/'),
    },
    {
      id: 'scan',
      icon: Camera,
      label: t.nav.scanBill,
      shortLabel: t.nav.scanShort,
      active: isActive('/scan'),
      onClick: () => navTo('/scan'),
    },
    {
      id: 'records',
      icon: FolderOpen,
      label: t.nav.allRecords,
      shortLabel: t.nav.recordsShort,
      active: isActive('/records') || isActive('/record/'),
      onClick: () => navTo('/records'),
    },
    {
      id: 'expenses',
      icon: Receipt,
      label: lang === 'hi' ? 'दैनिक खर्च' : 'Daily Expenses',
      shortLabel: lang === 'hi' ? 'खर्च' : 'Expenses',
      active: isActive('/expenses'),
      onClick: () => navTo('/expenses'),
    },
    {
      id: 'share',
      icon: Share2,
      label: t.nav.shareLink,
      shortLabel: t.nav.shareShort,
      active: false,
      onClick: () => setShareModalOpen(true),
    },
    {
      id: 'settings',
      icon: Settings,
      label: t.nav.settings,
      shortLabel: t.nav.settingsShort,
      active: isActive('/settings'),
      onClick: () => navTo('/settings'),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F3F5F9] dark:bg-[#0C0B10] text-slate-900 dark:text-[#F4F3F8] flex flex-col lg:flex-row overflow-x-hidden transition-colors duration-200">
      {/* Desktop Fixed 240px Left Navigation Bar — Pure White / Deep Plum-Obsidian, Icon + Name, No Icon BG, Color-Only Hover */}
      <aside className="hidden lg:flex lg:w-[240px] lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-[#121118] border-r border-[#E2E8F0] dark:border-[#22202B] flex-col justify-between py-6 px-4 z-30 shadow-[2px_0_20px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col space-y-6">
          {/* Brand */}
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-xl bg-[#2563EB] text-white font-bold flex items-center justify-center text-base shrink-0 select-none">
              GK
            </div>
            <div>
              <div className="font-heading font-bold text-lg text-slate-900 dark:text-white tracking-tight leading-none">
                {t.brandName}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">{t.brandTagline}</div>
            </div>
          </div>

          {/* Single Family Vault Code Card */}
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A]">
            <div className="text-[11px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
              {t.vaultCodeLabel}
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white tracking-wide mt-1 flex items-center justify-between gap-2">
              <span className="tabular-nums text-[#2563EB] dark:text-blue-400">#{vaultCode}</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#16A34A] dark:text-emerald-400 text-[11px] font-bold border border-emerald-200 dark:border-emerald-800">
                {t.activeBadge}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-snug">{t.sharedVaultSub}</div>
          </div>

          {/* Navigation Links: Icon + Name, Transparent BG (No Box Behind Icon), Only Icon/Text Color Changes on Hover */}
          <nav aria-label="Main Navigation" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`group w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-heading transition-colors cursor-pointer ${
                    item.active
                      ? 'bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#93C5FD] border border-blue-200/70 dark:border-[#2E2B3A] font-semibold'
                      : 'bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-[#201E29]/60 hover:text-slate-900 dark:hover:text-white font-medium border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 transition-colors ${
                      item.active
                        ? 'text-[#2563EB] dark:text-blue-400'
                        : 'text-slate-400 dark:text-slate-500 group-hover:text-[#2563EB] dark:group-hover:text-blue-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Vault Sync & Switch Vault */}
        <div className="pt-4 space-y-2.5 border-t border-[#E2E8F0] dark:border-[#22202B]">
          <div className="w-full min-h-[40px] rounded-2xl bg-[#F8FAFC] dark:bg-[#201E29] border border-[#E2E8F0] dark:border-[#2E2B3A] px-3.5 py-2 text-xs text-[#16A34A] dark:text-emerald-400 flex items-center justify-center gap-2 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] dark:bg-emerald-400 shrink-0" />
            <span>{t.allMembersSynced}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              leaveVault();
              navigate('/onboarding');
            }}
            className="w-full min-h-[42px] rounded-2xl bg-[#F8FAFC] dark:bg-[#201E29] hover:bg-[#EFF4FF] dark:hover:bg-[#2A2736] border border-[#E2E8F0] dark:border-[#2E2B3A] px-3.5 py-2 flex items-center justify-center gap-2 text-xs font-semibold text-slate-900 dark:text-[#F4F3F8] transition-colors cursor-pointer"
          >
            <ArrowUpDown className="w-4 h-4 shrink-0 text-[#1E3A8A] dark:text-[#93C5FD]" aria-hidden="true" />
            <span>{t.header.switchVault}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-[240px] flex flex-col min-w-0 w-full overflow-x-hidden pb-10">
        {/* Clean Minimal Top Utility Bar (fixed/frozen on mobile, sticky on desktop) */}
        <header className="fixed top-0 inset-x-0 lg:sticky lg:inset-x-auto z-20 w-full px-4 lg:px-6 pt-3.5 pb-2 bg-[#F3F5F9]/75 dark:bg-[#0C0B10]/75 backdrop-blur-md">
          <div className="max-w-[1280px] mx-auto flex items-center gap-2.5">
            {/* Main Status + Language Pill */}
            <div className="flex-1 min-w-0 rounded-full bg-white/95 dark:bg-[#121118]/95 backdrop-blur-md border border-[#E2E8F0] dark:border-[#22202B] shadow-[0_4px_24px_-4px_rgba(15,23,42,0.05)] px-2.5 sm:px-4 py-2 flex items-center justify-between gap-2 sm:gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((o) => !o)}
                  aria-label="Toggle navigation menu"
                  aria-expanded={mobileMenuOpen}
                  className="lg:hidden w-8 h-8 rounded-full bg-slate-100 dark:bg-[#201E29] text-slate-700 dark:text-[#F4F3F8] flex items-center justify-center shrink-0 hover:bg-slate-200 dark:hover:bg-[#2A2736] transition-colors cursor-pointer"
                >
                  {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                </button>
                <div className="lg:hidden w-8 h-8 rounded-lg bg-[#2563EB] text-white font-bold flex items-center justify-center text-xs shrink-0 select-none">
                  GK
                </div>
                <span className="hidden sm:inline lg:hidden font-heading font-bold text-sm text-slate-900 dark:text-white truncate">
                  {t.brandName}
                </span>
                <span className="lg:hidden px-2 sm:px-2.5 py-0.5 rounded-full bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#93C5FD] border border-blue-200 dark:border-[#2E2B3A] text-[11px] sm:text-xs font-bold tabular-nums whitespace-nowrap">
                  #{vaultCode}
                </span>

                <span className="hidden lg:inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-[#F4F3F8] truncate">
                  <ShieldCheck className="w-4 h-4 text-[#16A34A] dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {lang === 'hi'
                      ? 'परिवार वॉल्ट सक्रिय • सभी दस्तावेज़ सुरक्षित'
                      : 'Family Vault active • Encrypted & ready for everyone'}
                  </span>
                </span>
              </div>

              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setLangMenuOpen((o) => !o)}
                  aria-label="Toggle language"
                  aria-expanded={langMenuOpen}
                  className="inline-flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1 rounded-full hover:bg-slate-100 dark:hover:bg-[#201E29] text-xs font-semibold text-slate-800 dark:text-[#F4F3F8] transition-colors cursor-pointer shrink-0"
                >
                  <Globe className="w-4 h-4 text-[#1E3A8A] dark:text-[#93C5FD] shrink-0" aria-hidden="true" />
                  <span>{lang === 'en' ? 'EN' : 'हिं'}</span>
                  <ChevronRight
                    className={`w-3.5 h-3.5 text-slate-500 dark:text-[#8F8C9E] transition-transform ${
                      langMenuOpen ? '-rotate-90' : 'rotate-90'
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {langMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      aria-hidden="true"
                      onClick={() => setLangMenuOpen(false)}
                    />
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-40 rounded-2xl bg-white dark:bg-[#121118] border border-[#E2E8F0] dark:border-[#22202B] shadow-xl p-1.5 z-30 space-y-0.5"
                    >
                      {(
                        [
                          { id: 'en', label: 'English (EN)' },
                          { id: 'hi', label: 'हिंदी (HI)' },
                        ] as { id: 'en' | 'hi'; label: string }[]
                      ).map((opt) => {
                        const active = lang === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              if (!active) toggleLang();
                              setLangMenuOpen(false);
                            }}
                            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer flex items-center justify-between ${
                              active
                                ? 'bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#93C5FD] font-semibold'
                                : 'text-slate-700 dark:text-[#D4D2DF] hover:bg-slate-50 dark:hover:bg-[#201E29]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {active && <Check className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#93C5FD]" />}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Right Actions: Share Link (desktop only) + Theme Toggler */}
            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="hidden lg:inline-flex gk-btn-primary px-4 whitespace-nowrap shrink-0"
            >
              <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t.header.shareLink}</span>
            </button>

            <AnimatedThemeToggler />
          </div>
        </header>



        {/* Page Body */}
        <main className="p-4 pt-[80px] lg:p-6 flex-1 w-full max-w-[1280px] mx-auto">{children}</main>

        {/* Workspace Footer — Editorial Deep Navy + Cobalt Glow + Pixel Texture (No Socials) */}
        <footer className="w-full px-4 lg:px-6 mt-6">
          <div className="max-w-[1280px] mx-auto rounded-[24px] bg-[#0F172A] dark:bg-[#121118] text-white border border-slate-800 dark:border-[#22202B] shadow-[0_20px_50px_-15px_rgba(15,23,42,0.5)] relative overflow-hidden px-6 sm:px-9 py-8 sm:py-10">
            {/* Theme Cobalt/Indigo Ambient Glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-20 w-80 h-80 rounded-full bg-[#2563EB]/30 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 right-10 w-80 h-80 rounded-full bg-[#1E3A8A]/40 blur-3xl"
            />

            <PixelBackground pixelSize={2} gap={14} speed={0.0003} />

            <div className="relative z-10 space-y-8">
              {/* Top Row: Brand Lockup + Website Columns */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-5 flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#2563EB] text-white font-heading font-bold flex items-center justify-center text-lg shadow-sm shrink-0 select-none">
                    GK
                  </div>
                  <div className="leading-tight">
                    <div className="font-heading font-bold text-lg sm:text-xl tracking-tight text-white uppercase">
                      {t.brandName}
                    </div>
                    <div className="text-xs font-medium text-blue-200 tracking-wide uppercase mt-0.5">
                      {t.brandTagline}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
                      {lang === 'hi' ? 'नेविगेशन' : 'Navigation'}
                    </div>
                    <ul className="space-y-2 text-xs font-medium text-slate-200">
                      <li>
                        <button
                          type="button"
                          onClick={() => navTo('/')}
                          className="hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {t.nav.dashboard}
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => navTo('/records')}
                          className="hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {t.nav.allRecords}
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => navTo('/scan')}
                          className="hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {t.nav.scanBill}
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => navTo('/settings')}
                          className="hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {t.nav.settings}
                        </button>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
                      {lang === 'hi' ? 'हमारे बारे में' : 'About Vault'}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed max-w-[200px]">
                      {lang === 'hi'
                        ? 'बिना लॉगिन के पूरे परिवार के बिल, वारंटी और बीमा सुरक्षित रखने का साझा स्थान।'
                        : 'A shared household vault for bills, warranties, and insurance with zero login friction.'}
                    </p>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
                      {lang === 'hi' ? 'वॉल्ट एक्सेस' : 'Vault Access'}
                    </div>
                    <ul className="space-y-2 text-xs font-medium text-slate-200">
                      <li>
                        <button
                          type="button"
                          onClick={() => setShareModalOpen(true)}
                          className="hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {t.header.shareLink}
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => {
                            leaveVault();
                            navigate('/onboarding');
                          }}
                          className="hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {t.header.switchVault}
                        </button>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Bottom Row: Copyright/Trust + Quick Vault Search Pill */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pt-4 border-t border-white/10">
                <div className="lg:col-span-5 text-[11px] text-slate-400 space-y-1.5">
                  <div>
                    © {new Date().getFullYear()} {t.brandName} • {t.brandTagline}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-slate-300">
                    <button
                      type="button"
                      onClick={() => navTo('/privacy')}
                      className="hover:text-[#60A5FA] transition-colors cursor-pointer"
                    >
                      {lang === 'hi' ? 'गोपनीयता नीति' : 'Privacy Policy'}
                    </button>
                    <span className="text-slate-600">•</span>
                    <button
                      type="button"
                      onClick={() => navTo('/terms')}
                      className="hover:text-[#60A5FA] transition-colors cursor-pointer"
                    >
                      {lang === 'hi' ? 'नियम एवं शर्तें' : 'Terms & Conditions'}
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {lang === 'hi' ? 'त्वरित रिकॉर्ड खोज' : 'Quick Vault Search'}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setSearchQuery(footerSearch);
                      navTo('/records');
                    }}
                    className="flex items-center rounded-full border border-white/25 bg-white/5 pl-4 pr-1.5 py-1.5 gap-2 focus-within:border-[#60A5FA]"
                  >
                    <input
                      type="search"
                      aria-label={t.header.searchPlaceholder}
                      value={footerSearch}
                      onChange={(e) => setFooterSearch(e.target.value)}
                      placeholder={t.header.searchPlaceholder}
                      className="flex-1 min-w-0 bg-transparent text-xs text-white placeholder:text-slate-400 focus:outline-none"
                    />
                    <VoicePill
                      lang={lang}
                      onTranscript={(text) => {
                        setFooterSearch(text);
                        setSearchQuery(text);
                        navTo('/records');
                      }}
                      onUnsupported={() =>
                        showToast(
                          lang === 'hi'
                            ? 'इस ब्राउज़र में वॉइस खोज उपलब्ध नहीं है'
                            : 'Voice search is not supported in this browser'
                        )
                      }
                    />
                    <button
                      type="submit"
                      className="min-h-[34px] px-4 rounded-full bg-white text-[#0F172A] hover:bg-blue-50 dark:bg-[#2A2736] dark:hover:bg-[#333042] dark:text-[#F4F3F8] dark:border dark:border-[#3D394C] text-[11px] font-heading font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0"
                    >
                      {lang === 'hi' ? 'खोजें' : 'Search Vault'}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Slide-Down Navigation Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[68px] z-30 px-4">
          <nav
            aria-label="Mobile Navigation"
            className="rounded-2xl bg-white dark:bg-[#121118] border border-[#E2E8F0] dark:border-[#22202B] shadow-2xl p-2.5 space-y-1"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    item.onClick();
                  }}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-heading transition-colors cursor-pointer ${
                    item.active
                      ? 'bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-blue-400 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#201E29]'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                leaveVault();
                navigate('/onboarding');
              }}
              className="w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-heading text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-[#201E29] border-t border-slate-100 dark:border-[#22202B] mt-1 pt-2.5 cursor-pointer"
            >
              <ArrowUpDown className="w-5 h-5 shrink-0" />
              <span>{t.header.switchVault}</span>
            </button>
          </nav>
        </div>
      )}

      {/* Share Modal */}
      <ShareModal />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-4 lg:right-6 z-50 bg-[#0F172A] text-white px-4 py-3 rounded-[14px] shadow-xl border border-slate-700 flex items-center gap-2.5 text-sm font-medium max-w-sm">
          <Check className="w-4 h-4 text-[#4ADE80] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};
