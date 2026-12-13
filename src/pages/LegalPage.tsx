import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { AnimatedThemeToggler } from '../components/magicui/AnimatedThemeToggler';
import { ArrowLeft, Globe, Lock, ShieldCheck } from '../components/SolidIcons';
import { useVault } from '../context/VaultContext';

interface LegalPageProps {
  type: 'privacy' | 'terms';
}

export const LegalPage: React.FC<LegalPageProps> = ({ type }) => {
  const { vaultCode, lang, toggleLang } = useVault();
  const navigate = useNavigate();

  const isPrivacy = type === 'privacy';

  const sections = isPrivacy
    ? lang === 'hi'
      ? [
          {
            title: '1. हम कौन-सा डेटा रखते हैं',
            body: 'घरखाता केवल वही घरेलू दस्तावेज़ विवरण रखता है जो आप स्वयं जोड़ते या स्कैन करते हैं — जैसे बिल राशि, देय तिथि, वारंटी समाप्ति, बीमा पॉलिसी नंबर और परिवार के सदस्यों के नाम।',
          },
          {
            title: '2. ज़ीरो-लॉगिन वॉल्ट सुरक्षा',
            body: 'हम पासवर्ड, OTP या व्यक्तिगत ईमेल संग्रह नहीं करते। आपका परिवार वॉल्ट एक साझा #GHAR कोड के माध्यम से खुलता है। डेमो मोड में डेटा आपके ब्राउज़र के Local Storage में रहता है।',
          },
          {
            title: '3. AI स्कैनिंग और क्लाउड सिंक',
            body: 'जब आप बिल स्कैन (AI) का उपयोग करते हैं, तो चुनी गई रसीद छवि केवल आवश्यक फ़ील्ड (शीर्षक, राशि, तिथि) निकालने के लिए प्रोसेस होती है। हम आपका डेटा किसी विज्ञापनदाता को नहीं बेचते।',
          },
          {
            title: '4. डेटा बैकअप और नियंत्रण',
            body: 'आप सेटिंग्स से कभी भी अपने पूरे वॉल्ट का .json बैकअप डाउनलोड कर सकते हैं या परिवार के किसी सदस्य को हटा सकते हैं।',
          },
        ]
      : [
          {
            title: '1. Information You Store',
            body: 'Ghar Khata stores only the household records you choose to add or scan — including bill amounts, due dates, appliance warranty details, insurance policy numbers, and family member labels.',
          },
          {
            title: '2. Zero-Login Vault Architecture',
            body: 'We do not require passwords, OTPs, or personal email sign-ups. Access is scoped to your shared #GHAR vault code. In demo mode, records stay locally in your browser storage.',
          },
          {
            title: '3. AI Bill Scanning & Sync',
            body: 'When you use Scan New Bill (AI), your uploaded receipt is processed solely to extract structured bill and warranty fields. Ghar Khata never sells or shares household data with advertisers.',
          },
          {
            title: '4. Your Data Controls',
            body: 'You can export an offline .json backup of your vault or remove household members anytime from Vault Settings.',
          },
        ]
    : lang === 'hi'
    ? [
        {
          title: '1. सेवा का उद्देश्य',
          body: 'घरखाता एक घरेलू रिकॉर्ड और रिमाइंडर वॉल्ट है। यह केवल बिल, वारंटी और बीमा पॉलिसियों को व्यवस्थित रखने और समय पर याद दिलाने के लिए बनाया गया है।',
        },
        {
          title: '2. कोई वित्तीय लेन-देन नहीं',
          body: 'घरखाता सीधे बैंक भुगतान, UPI या बीमा नवीनीकरण लेन-देन नहीं करता। "भुगतान पूर्ण चिह्नित करें" और "नवीनीकरण" केवल आपके परिवार के लिए स्थिति अपडेट करते हैं।',
        },
        {
          title: '3. वॉल्ट कोड की ज़िम्मेदारी',
          body: 'जिस किसी के पास आपका #GHAR वॉल्ट कोड या मैजिक लिंक है वह वॉल्ट देख सकता है। अपना कोड केवल विश्वसनीय परिवार के सदस्यों के साथ साझा करें।',
        },
        {
          title: '4. AI निष्कर्षण की सटीकता',
          body: 'AI द्वारा निकाले गए बिल विवरण की पुष्टि सहेजने से पहले अवश्य करें। किसी भी त्रुटि के लिए आप रिकॉर्ड को मैन्युअल रूप से संपादित कर सकते हैं।',
        },
      ]
    : [
        {
          title: '1. Purpose of Service',
          body: 'Ghar Khata is a household document and reminder vault designed to help families organize utility bills, appliance warranties, and insurance policies in one place.',
        },
        {
          title: '2. Non-Transactional Tracking',
          body: 'Ghar Khata does not process bank transfers, UPI payments, or policy purchases. Actions such as "Mark as Paid" or "Renew Today" update your household tracking status only.',
        },
        {
          title: '3. Vault Code Stewardship',
          body: 'Anyone with your #GHAR vault code or invite link can access the shared household vault. Share your code and QR link only with trusted family members.',
        },
        {
          title: '4. AI Extraction Review',
          body: 'Please verify AI-extracted bill dates, amounts, and policy numbers before saving. You can edit or remove any record at any time.',
        },
      ];

  const pageTitle = isPrivacy
    ? lang === 'hi'
      ? 'गोपनीयता नीति (Privacy Policy)'
      : 'Privacy Policy'
    : lang === 'hi'
    ? 'नियम एवं शर्तें (Terms & Conditions)'
    : 'Terms & Conditions';

  const pageSub = isPrivacy
    ? lang === 'hi'
      ? 'आपके परिवार के दस्तावेज़ कैसे सुरक्षित और निजी रखे जाते हैं।'
      : 'How Ghar Khata protects your household documents and zero-login vault.'
    : lang === 'hi'
    ? 'घरखाता स्मार्ट परिवार वॉल्ट के उपयोग की स्पष्ट शर्तें।'
    : 'Clear terms for using the Ghar Khata Smart Family Vault.';

  const content = (
    <div className="max-w-[860px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(vaultCode ? `/?vault=${encodeURIComponent(vaultCode)}` : '/onboarding')}
          className="gk-btn-secondary px-4 text-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'hi' ? 'वापस जाएं' : 'Back'}</span>
        </button>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF4FF] dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-400 border border-blue-200 dark:border-blue-800 text-xs font-semibold">
          {isPrivacy ? <Lock className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
          <span>{lang === 'hi' ? 'अपडेटेड: 2026' : 'Updated: 2026'}</span>
        </span>
      </div>

      <div className="gk-card p-6 sm:p-8 space-y-6">
        <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-5">
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900 dark:text-white">
            {pageTitle}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">{pageSub}</p>
        </div>

        <div className="space-y-5">
          {sections.map((sec) => (
            <section key={sec.title} className="space-y-1.5">
              <h2 className="text-base font-heading font-semibold text-slate-900 dark:text-white">
                {sec.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {sec.body}
              </p>
            </section>
          ))}
        </div>

        <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} Ghar Khata • Smart Family Vault
          </span>
          <button
            type="button"
            onClick={() => navigate(isPrivacy ? '/terms' : '/privacy')}
            className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
          >
            {isPrivacy
              ? lang === 'hi'
                ? 'नियम एवं शर्तें पढ़ें →'
                : 'Read Terms & Conditions →'
              : lang === 'hi'
              ? 'गोपनीयता नीति पढ़ें →'
              : 'Read Privacy Policy →'}
          </button>
        </div>
      </div>
    </div>
  );

  if (vaultCode) {
    return <AppShell>{content}</AppShell>;
  }

  return (
    <div className="min-h-screen bg-[#F3F5F9] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 px-4 sm:px-6 py-6">
      <div className="max-w-[860px] mx-auto flex items-center justify-end gap-2 mb-5">
        <button
          type="button"
          onClick={toggleLang}
          className="gk-btn-secondary px-4 whitespace-nowrap shrink-0"
        >
          <Globe className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
          <span>{lang === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
        </button>
        <AnimatedThemeToggler />
      </div>
      {content}
    </div>
  );
};
