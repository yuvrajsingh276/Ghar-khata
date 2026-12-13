import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Globe,
  Home,
  KeyRound,
  Lock,
  QrCode,
  RefreshCw,
  ShieldPlus,
  Volume2,
  X,
} from '../components/SolidIcons';
import { AnimatedThemeToggler } from '../components/magicui/AnimatedThemeToggler';
import { PixelBackground } from '../components/PixelBackground';
import SpecularButton from '../components/reactbits/SpecularButton';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { useVault } from '../context/VaultContext';
import {
  generateRandomVaultCode,
  lookupVaultByWhatsapp,
  normalizeVaultCode,
} from '../lib/supabase';

export const OnboardingPage: React.FC = () => {
  const { t, lang, toggleLang, createNewVault, openVaultByCode, showToast } = useVault();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [joinHovered, setJoinHovered] = useState(false);

  // Create vault state
  const [familyName, setFamilyName] = useState('');
  const [previewCode, setPreviewCode] = useState(() => generateRandomVaultCode());
  const [recoveryWhatsapp, setRecoveryWhatsapp] = useState('');
  const [creating, setCreating] = useState(false);

  // Join vault state
  const [joinSuffix, setJoinSuffix] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  // Post-create modal
  const [createdVaultCode, setCreatedVaultCode] = useState<string | null>(null);

  // Forgot code modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupResult, setLookupResult] = useState<string | null>(null);
  const [lookupError, setLookupError] = useState('');

  // QR / Magic Link modal
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [magicInput, setMagicInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const vault = await createNewVault(previewCode, familyName, recoveryWhatsapp);
      setCreatedVaultCode(vault.vault_code);
    } catch (err) {
      console.error('Failed to create vault:', err);
      const errMsg = err instanceof Error ? err.message : 'Please try again.';
      showToast(
        lang === 'hi'
          ? `वॉल्ट बनाने में त्रुटि: ${errMsg}`
          : `Could not create vault: ${errMsg}`
      );
    } finally {
      setCreating(false);
    }
  };

  const handleOpenVault = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    if (joinSuffix.trim().length < 4) {
      setJoinError(
        lang === 'hi' ? 'कृपया मान्य 5-अक्षर कोड दर्ज करें।' : 'Please enter a valid 5-character code.'
      );
      return;
    }
    setJoining(true);
    try {
      const fullCode = normalizeVaultCode(joinSuffix);
      const ok = await openVaultByCode(fullCode);
      if (ok) {
        navigate(`/?vault=${encodeURIComponent(fullCode)}`);
      } else {
        setJoinError(
          lang === 'hi' ? 'यह वॉल्ट कोड नहीं मिला।' : 'Vault not found. Check the code and try again.'
        );
      }
    } catch (err) {
      console.error('Failed to open vault:', err);
      setJoinError(
        lang === 'hi'
          ? 'वॉल्ट खोलने में समस्या आई। कृपया पुनः प्रयास करें।'
          : 'Unable to open vault right now. Please try again.'
      );
    } finally {
      setJoining(false);
    }
  };

  const handleWhatsappSave = () => {
    if (!createdVaultCode) return;
    const magicLink = `${window.location.origin}/?vault=${encodeURIComponent(createdVaultCode)}`;
    const msg =
      lang === 'hi'
        ? `मेरा घरखाता परिवार वॉल्ट कोड: #${createdVaultCode}\nसीधा लिंक: ${magicLink}`
        : `My GharKhata Family Vault Code: #${createdVaultCode}\nMagic Link: ${magicLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    try {
      const found = await lookupVaultByWhatsapp(lookupPhone);
      if (found) {
        setLookupResult(found.vault_code);
      } else {
        setLookupError(t.onboarding.forgotNotFound);
      }
    } catch (err) {
      console.error('WhatsApp lookup failed:', err);
      setLookupError(
        lang === 'hi'
          ? 'वॉल्ट खोजने में समस्या आई। कृपया पुनः प्रयास करें।'
          : 'Unable to look up vault right now. Please try again.'
      );
    }
  };

  const openScannedOrTypedValue = async (rawValue: string) => {
    const raw = rawValue.trim();
    if (!raw) return;
    let code = raw;
    try {
      if (raw.includes('vault=')) {
        const u = new URL(raw.startsWith('http') ? raw : `https://example.com/${raw}`);
        code = u.searchParams.get('vault') || raw;
      }
    } catch {
      // use raw
    }
    const normalized = normalizeVaultCode(code);
    const ok = await openVaultByCode(normalized);
    if (ok) {
      setQrModalOpen(false);
      navigate(`/?vault=${encodeURIComponent(normalized)}`);
    } else {
      showToast(lang === 'hi' ? 'कोड मान्य नहीं है' : 'Invalid vault code or link');
    }
  };

  useEffect(() => {
    if (!qrModalOpen) {
      setCameraActive(false);
      setCameraError('');
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let scanTimer: number | undefined;

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          lang === 'hi'
            ? 'इस ब्राउज़र में कैमरा उपलब्ध नहीं है। नीचे लिंक या कोड पेस्ट करें।'
            : 'Camera not available in this browser. Paste your link or code below.'
        );
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
          setCameraActive(true);
        }

        const BarcodeDetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts?: { formats?: string[] }) => {
              detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
            };
          }
        ).BarcodeDetector;

        if (BarcodeDetectorCtor) {
          const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
          scanTimer = window.setInterval(async () => {
            if (cancelled || !videoRef.current || videoRef.current.readyState < 2) return;
            try {
              const codes = await detector.detect(videoRef.current);
              const hit = codes.find((c) => c.rawValue && c.rawValue.trim().length > 0);
              if (hit?.rawValue) {
                if (scanTimer) window.clearInterval(scanTimer);
                stream?.getTracks().forEach((tr) => tr.stop());
                await openScannedOrTypedValue(hit.rawValue);
              }
            } catch {
              // ignore frame decode error
            }
          }, 300);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            lang === 'hi'
              ? 'कैमरा अनुमति नहीं मिली। कृपया नीचे लिंक या कोड पेस्ट करें।'
              : 'Camera permission denied or unavailable. Paste your vault link or code below.'
          );
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (scanTimer) window.clearInterval(scanTimer);
      stream?.getTracks().forEach((tr) => tr.stop());
    };
  }, [qrModalOpen]);

  const handleMagicLinkOpen = async (e: React.FormEvent) => {
    e.preventDefault();
    await openScannedOrTypedValue(magicInput);
  };

  return (
    <div className="min-h-screen bg-[#F3F5F9] dark:bg-[#0C0B10] text-slate-900 dark:text-[#F4F3F8] flex flex-col justify-between transition-colors duration-200">
      <div className="max-w-[960px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col flex-1 justify-between">
        {/* Minimal Top Utility Bar — aligned flush with card */}
        <header className="flex items-center justify-end gap-2 mb-5 w-full">
          <button
            type="button"
            onClick={toggleLang}
            className="gk-btn-secondary px-4 whitespace-nowrap shrink-0"
          >
            <Globe className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
            <span>{lang === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
          </button>
          <AnimatedThemeToggler />
        </header>

        {/* Single Unified Split Card */}
        <main className="w-full my-auto flex flex-col items-center">
          <div className="w-full max-w-[960px] rounded-[26px] overflow-hidden bg-white dark:bg-[#121118] border border-[#E2E8F0] dark:border-[#22202B] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.14)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* LEFT PANEL — Banner-Design Art Direction + Slow One-Direction Pixel Drift + Big GharKhata */}
            <div
              className="lg:col-span-5 p-7 sm:p-9 text-white flex flex-col justify-between relative overflow-hidden min-h-[320px] lg:min-h-[560px]"
              style={{
                background: 'linear-gradient(145deg, #172554 0%, #1E3A8A 40%, #2563EB 100%)',
              }}
            >
              {/* Soft banner radial highlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-300/15 blur-3xl"
              />

              <PixelBackground />

              <div className="relative z-10 space-y-6">
                <div className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white dark:bg-[#201E29] dark:border dark:border-[#2E2B3A] text-[#1E3A8A] dark:text-[#D4D2DF] text-xs font-bold shadow-sm">
                  <span>{t.onboarding.zeroLoginPill}</span>
                </div>

                <div className="space-y-2.5">
                  <h1 className="text-4xl sm:text-[46px] font-heading font-bold tracking-[-0.03em] leading-none text-white">
                    {t.brandName}
                  </h1>
                  <p className="text-sm sm:text-base font-medium text-white/95 tracking-wide">
                    {t.brandTagline}
                  </p>
                </div>

                <p className="text-sm text-white/90 leading-relaxed max-w-[330px]">
                  {lang === 'hi'
                    ? 'बिना किसी पासवर्ड या OTP के परिवार के सभी बिल, वारंटी और बीमा एक सुरक्षित वॉल्ट में रखें।'
                    : 'Keep every household bill, warranty, and insurance policy in one shared family vault — no passwords or OTPs required.'}
                </p>
              </div>

              <div className="relative z-10 mt-6 mb-[10px] flex justify-center">
                <img
                  src="/onboarding-vault-hero.webp"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none w-56 sm:w-64 lg:w-72 opacity-100 object-contain drop-shadow-[0_16px_28px_rgba(15,23,42,0.35)]"
                />
              </div>

              <div className="relative z-10 pt-5 border-t border-white/20 space-y-2.5">
                <div className="flex items-center gap-2.5 text-xs text-white font-medium">
                  <Lock className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                  <span>{lang === 'hi' ? 'ज़ीरो-लॉगिन परिवार की' : 'Zero-login family vault key'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-white font-medium">
                  <Volume2 className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                  <span>{lang === 'hi' ? 'हिंदी और अंग्रेज़ी वॉइस सपोर्ट' : 'Hindi & English voice read-aloud'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-white font-medium">
                  <RefreshCw className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                  <span>{lang === 'hi' ? 'सभी डिवाइस पर तुरंत सिंक' : 'Real-time family device sync'}</span>
                </div>
              </div>
            </div>

            {/* RIGHT PANEL — Create New Vault (Default) OR Have a Code? */}
            <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between">
              {mode === 'create' ? (
                <form onSubmit={handleCreate} className="flex flex-col justify-between h-full gap-6">
                  <div className="space-y-4">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-blue-400">
                        {lang === 'hi' ? 'नया परिवार खाता' : 'New Household Setup'}
                      </span>
                      <h2 className="text-2xl font-bold text-[#0F172A] dark:text-white font-heading mt-1">
                        {t.onboarding.createTitle}
                      </h2>
                      <p className="text-sm text-[#475569] dark:text-slate-400 mt-1">
                        {t.onboarding.createDesc}
                      </p>
                    </div>

                    {/* Unified Setup Details Card (Part 1) */}
                    <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700/80 divide-y divide-[#E2E8F0] dark:divide-slate-700/80 overflow-hidden">
                      <div className="p-4">
                        <label
                          htmlFor="family-name"
                          className="text-xs font-semibold text-[#0F172A] dark:text-slate-200 uppercase tracking-wider mb-1.5 inline-flex items-center gap-1.5"
                        >
                          <Home className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
                          <span>{t.onboarding.familyNameLabel}</span>
                        </label>
                        <input
                          id="family-name"
                          type="text"
                          value={familyName}
                          onChange={(e) => setFamilyName(e.target.value)}
                          placeholder={t.onboarding.familyNamePlaceholder}
                          className="min-h-[42px] w-full rounded-[12px] border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900/70 px-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#0F172A] dark:text-white"
                        />
                      </div>

                      {/* Allocated Code Preview */}
                      <div className="p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-xs text-[#475569] dark:text-slate-400 font-medium block">
                            {t.onboarding.codePreviewLabel}
                          </span>
                          <span className="text-lg font-mono font-bold tabular-nums tracking-wider text-[#2563EB] dark:text-blue-400 whitespace-nowrap block mt-0.5">
                            #{previewCode}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewCode(generateRandomVaultCode())}
                          className="gk-btn-secondary !min-h-[38px] px-3.5 text-xs shrink-0 bg-white dark:bg-slate-900/70"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-[#475569] dark:text-slate-300" />
                          <span>{t.onboarding.regenerate}</span>
                        </button>
                      </div>

                      {/* Optional Recovery WhatsApp Number */}
                      <div className="p-4">
                        <label
                          htmlFor="recovery-whatsapp"
                          className="text-xs font-semibold text-[#0F172A] dark:text-slate-200 uppercase tracking-wider mb-1.5 inline-flex items-center gap-1.5"
                        >
                          <WhatsAppIcon className="w-4 h-4 text-[#16A34A]" />
                          <span>{t.onboarding.recoveryWhatsappLabel}</span>
                        </label>
                        <input
                          id="recovery-whatsapp"
                          type="tel"
                          value={recoveryWhatsapp}
                          onChange={(e) => setRecoveryWhatsapp(e.target.value)}
                          placeholder={t.onboarding.recoveryWhatsappPlaceholder}
                          className="min-h-[42px] w-full rounded-[12px] border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900/70 px-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#0F172A] dark:text-white tabular-nums"
                        />
                        <p className="text-xs text-[#475569] dark:text-slate-400 mt-1.5">
                          {t.onboarding.recoveryWhatsappHelper}
                        </p>
                        <p className="text-[11px] text-[#475569] dark:text-slate-400 mt-1">
                          {lang === 'hi'
                            ? "डेमो टेस्टिंग के दौरान WhatsApp अलर्ट पाने के लिए, WhatsApp पर एक बार +1 737 250 8034 पर 'join twilio-trial' भेजें।"
                            : "To receive WhatsApp alerts during demo testing, send 'join twilio-trial' to +1 737 250 8034 on WhatsApp once."}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3.5 pt-1">
                    <div className={`transition-all duration-200 ${joinHovered ? 'opacity-45 grayscale-[35%]' : 'opacity-100'}`}>
                      <SpecularButton
                        type="submit"
                        disabled={creating}
                        size="sm"
                        radius={9999}
                        tint="#2563EB"
                        tintOpacity={0.96}
                        textColor="#FFFFFF"
                        lineColor="#93C5FD"
                        baseColor="#1D4ED8"
                        intensity={1.3}
                        idleIntensity={0.85}
                        speed={1.2}
                        className="min-h-[46px] w-full font-heading font-semibold"
                      >
                        <ShieldPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{creating ? t.onboarding.creatingBtn : t.onboarding.createBtn}</span>
                      </SpecularButton>
                    </div>

                    {/* Divider + Have a Code? */}
                    <div className="flex items-center gap-3 py-1">
                      <div className="h-px flex-1 bg-[#E2E8F0] dark:bg-slate-800" />
                      <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                        {lang === 'hi' ? 'या' : 'or'}
                      </span>
                      <div className="h-px flex-1 bg-[#E2E8F0] dark:bg-slate-800" />
                    </div>

                    <button
                      type="button"
                      onClick={() => setMode('join')}
                      onMouseEnter={() => setJoinHovered(true)}
                      onMouseLeave={() => setJoinHovered(false)}
                      onFocus={() => setJoinHovered(true)}
                      onBlur={() => setJoinHovered(false)}
                      className={`min-h-[44px] rounded-full font-heading font-medium text-sm inline-flex items-center justify-center gap-2 transition-all duration-200 ease-in-out cursor-pointer select-none px-5 w-full border ${
                        joinHovered
                          ? 'bg-[#EEF2FF] dark:bg-[#201E29] text-[#2B59F2] dark:text-[#93C5FD] border-[#2B59F2] shadow-sm opacity-100 -translate-y-0.5'
                          : 'bg-slate-100/70 dark:bg-[#201E29]/60 text-slate-400 dark:text-[#787488] border-slate-200 dark:border-[#2E2B3A] opacity-55'
                      }`}
                    >
                      <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'hi'
                          ? 'पहले से परिवार कोड है? वॉल्ट खोलें'
                          : 'Already have a family code? Open Vault'}
                      </span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleOpenVault} className="flex flex-col justify-between h-full gap-6">
                  <div className="space-y-4">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-blue-400">
                        {lang === 'hi' ? 'मौजूदा वॉल्ट खोलें' : 'Existing Family Vault'}
                      </span>
                      <h2 className="text-2xl font-bold text-[#0F172A] dark:text-white font-heading mt-1">
                        {t.onboarding.joinTitle}
                      </h2>
                      <p className="text-sm text-[#475569] dark:text-slate-400 mt-1">
                        {t.onboarding.joinDesc}
                      </p>
                    </div>

                    <div className="rounded-[14px] bg-[#F8FAFC] dark:bg-slate-800/80 p-5 border border-[#E2E8F0] dark:border-slate-700 space-y-3">
                      <label
                        htmlFor="vault-code-input"
                        className="text-xs font-semibold text-[#475569] dark:text-slate-300 block text-center"
                      >
                        {t.onboarding.enterKeyLabel}
                      </label>
                      <div className="flex items-center gap-2">
                        <div className="min-h-[44px] px-3.5 rounded-[10px] bg-slate-200 dark:bg-slate-700 text-[#1E3A8A] dark:text-blue-300 font-bold text-base flex items-center justify-center tracking-wider shrink-0 select-none">
                          GHAR-
                        </div>
                        <input
                          id="vault-code-input"
                          type="text"
                          maxLength={5}
                          value={joinSuffix}
                          onChange={(e) =>
                            setJoinSuffix(
                              e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 5)
                            )
                          }
                          placeholder="XXXXX"
                          className="h-[44px] py-0 leading-[44px] w-full rounded-[10px] bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-center font-mono font-bold text-lg tracking-[0.25em] text-[#0F172A] dark:text-white uppercase focus:outline-none focus:ring-2 focus:ring-[#2563EB] placeholder:text-slate-300 dark:placeholder:text-slate-600"
                        />
                      </div>
                      <p className="text-xs text-center text-[#475569] dark:text-slate-400">
                        {joinSuffix.length >= 4
                          ? `${t.onboarding.joinReady} #GHAR-${joinSuffix}`
                          : t.onboarding.joinHelper}
                      </p>
                      {joinError && (
                        <p className="text-xs text-[#DC2626] dark:text-red-400 font-semibold text-center">
                          {joinError}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <SpecularButton
                      type="submit"
                      disabled={joining}
                      size="sm"
                      radius={9999}
                      tint="#2563EB"
                      tintOpacity={0.96}
                      textColor="#FFFFFF"
                      lineColor="#93C5FD"
                      baseColor="#1D4ED8"
                      intensity={1.3}
                      idleIntensity={0.85}
                      speed={1.2}
                      className="min-h-[44px] w-full font-heading font-semibold"
                    >
                      <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{joining ? t.onboarding.openingBtn : t.onboarding.openVaultBtn}</span>
                    </SpecularButton>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setQrModalOpen(true)}
                        className="gk-btn-secondary flex-1 text-xs whitespace-nowrap px-4"
                      >
                        <QrCode className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400 shrink-0" />
                        <span>{t.onboarding.scanQrBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setLookupResult(null);
                          setLookupError('');
                          setForgotOpen(true);
                        }}
                        className="min-h-[40px] px-3 text-xs font-semibold text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap text-center"
                      >
                        {t.onboarding.forgotCodeLink}
                      </button>
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                      <div className="h-px flex-1 bg-[#E2E8F0] dark:bg-slate-800" />
                      <span className="text-xs font-medium text-slate-400 uppercase">
                        {lang === 'hi' ? 'या' : 'or'}
                      </span>
                      <div className="h-px flex-1 bg-[#E2E8F0] dark:bg-slate-800" />
                    </div>

                    <button
                      type="button"
                      onClick={() => setMode('create')}
                      className="gk-btn-secondary w-full text-xs"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {lang === 'hi'
                          ? 'नए उपयोगकर्ता हैं? नया परिवार वॉल्ट बनाएं'
                          : 'New here? Create New Family Vault'}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </main>

        <footer className="mt-6 text-center text-xs text-[#475569] dark:text-slate-400 flex flex-wrap items-center justify-center gap-3">
          <span>{t.onboarding.footer}</span>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <button
            type="button"
            onClick={() => navigate('/privacy')}
            className="hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            {lang === 'hi' ? 'गोपनीयता नीति' : 'Privacy Policy'}
          </button>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <button
            type="button"
            onClick={() => navigate('/terms')}
            className="hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            {lang === 'hi' ? 'नियम एवं शर्तें' : 'Terms & Conditions'}
          </button>
        </footer>
      </div>

      {/* Post-Create Confirmation Modal */}
      {createdVaultCode && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="relative max-w-[440px] w-full rounded-[16px] bg-white dark:bg-slate-900 p-6 border border-[#E2E8F0] dark:border-slate-800 shadow-2xl space-y-5 text-center">
            <button
              type="button"
              onClick={() => setCreatedVaultCode(null)}
              aria-label="Close modal"
              className="absolute top-4 right-4 w-8 h-8 rounded-full inline-flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#16A34A] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center mx-auto">
              <Check className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-heading font-bold text-[#0F172A] dark:text-white">
                {t.onboarding.postCreateTitle}
              </h2>
              <p className="text-sm text-[#475569] dark:text-slate-400 mt-1">
                {t.onboarding.postCreateSub}
              </p>
            </div>
            <div className="rounded-[12px] bg-[#EEF2FF] dark:bg-blue-950/60 border border-[#1E3A8A]/20 dark:border-blue-800 p-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A] dark:text-blue-300 block">
                {t.vaultCodeLabel}
              </span>
              <div className="text-3xl font-heading font-extrabold tabular-nums tracking-widest text-[#1E3A8A] dark:text-blue-300 mt-1">
                #{createdVaultCode}
              </div>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleWhatsappSave}
                className="gk-btn-whatsapp w-full"
              >
                <WhatsAppIcon className="w-4 h-4" inverse />
                <span>{t.onboarding.saveOnWhatsapp}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(`/?vault=${encodeURIComponent(createdVaultCode)}`)}
                className="gk-btn-primary w-full"
              >
                <span>{t.onboarding.goToDashboard}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Forgot Code Modal */}
      {forgotOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setForgotOpen(false);
          }}
        >
          <div className="max-w-[460px] w-full rounded-[16px] bg-white dark:bg-slate-900 p-6 border border-[#E2E8F0] dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-heading font-bold text-[#0F172A] dark:text-white">
                {t.onboarding.forgotTitle}
              </h2>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-[8px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-[#475569] dark:text-slate-300 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-[12px] bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 p-4 space-y-1">
              <div className="text-sm font-bold text-[#0F172A] dark:text-white">
                {t.onboarding.forgotOptATitle}
              </div>
              <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                {t.onboarding.forgotOptADesc}
              </p>
            </div>

            <form
              onSubmit={handleLookup}
              className="rounded-[12px] bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 p-4 space-y-3"
            >
              <div>
                <div className="text-sm font-bold text-[#0F172A] dark:text-white">
                  {t.onboarding.forgotOptBTitle}
                </div>
                <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
                  {t.onboarding.forgotOptBDesc}
                </p>
              </div>
              <input
                type="tel"
                required
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                placeholder={t.onboarding.recoveryWhatsappPlaceholder}
                className="min-h-[44px] w-full rounded-[8px] border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
              <button
                type="submit"
                className="min-h-[44px] w-full rounded-[8px] bg-[#1E3A8A] hover:bg-blue-900 text-white text-sm font-bold cursor-pointer"
              >
                {t.onboarding.forgotLookupBtn}
              </button>

              {lookupResult && (
                <div className="rounded-[8px] bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 p-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                    {t.onboarding.forgotFoundPrefix} #{lookupResult}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await openVaultByCode(lookupResult);
                      setForgotOpen(false);
                      navigate(`/?vault=${encodeURIComponent(lookupResult)}`);
                    }}
                    className="min-h-[44px] px-3 rounded-[8px] bg-[#16A34A] text-white text-xs font-bold cursor-pointer"
                  >
                    {t.onboarding.openVaultBtn}
                  </button>
                </div>
              )}

              {lookupError && (
                <p className="text-xs text-[#DC2626] dark:text-red-400 font-semibold">
                  {lookupError}
                </p>
              )}
            </form>
          </div>
        </div>
      )}

      {/* QR / Magic Link Entry Modal */}
      {qrModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQrModalOpen(false);
          }}
        >
          <form
            onSubmit={handleMagicLinkOpen}
            className="max-w-[420px] w-full rounded-[16px] bg-white dark:bg-slate-900 p-6 border border-[#E2E8F0] dark:border-slate-800 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-heading font-bold text-[#0F172A] dark:text-white">
                {t.onboarding.qrScannerTitle}
              </h2>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-[8px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-[#475569] dark:text-slate-300 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#475569] dark:text-slate-400">
              {t.onboarding.qrScannerDesc}
            </p>

            {/* Live Camera QR Viewfinder */}
            <div className="relative rounded-[12px] overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-700 aspect-[4/3] flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />
              {cameraActive ? (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-44 h-44 rounded-2xl border-2 border-[#60A5FA] shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]" />
                </div>
              ) : (
                <div className="p-4 text-center space-y-2">
                  <Camera className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-xs text-slate-300">
                    {cameraError ||
                      (lang === 'hi' ? 'कैमरा शुरू हो रहा है...' : 'Starting camera...')}
                  </p>
                </div>
              )}
            </div>

            <input
              type="text"
              required
              value={magicInput}
              onChange={(e) => setMagicInput(e.target.value)}
              placeholder="e.g. ?vault=GHAR-48210 or GHAR-48210"
              className="min-h-[44px] w-full rounded-[8px] border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
            />
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-[8px] bg-[#1E3A8A] hover:bg-blue-900 text-white text-sm font-bold cursor-pointer"
            >
              {t.onboarding.openVaultBtn}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
