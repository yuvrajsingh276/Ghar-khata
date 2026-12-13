import React from 'react';
export {
  ArrowDownTrayIcon as Download,
  ArrowLeftIcon as ArrowLeft,
  ArrowPathIcon as RefreshCw,
  ArrowRightIcon as ArrowRight,
  ArrowRightStartOnRectangleIcon as LogOut,
  ArrowsUpDownIcon as ArrowUpDown,
  ArrowUpIcon as ArrowUp,
  ArrowUpTrayIcon as Upload,
  BellIcon as Bell,
  BoltIcon as Zap,
  BuildingOffice2Icon as Building2,
  CalendarDaysIcon as CalendarClock,
  CalendarDaysIcon as CalendarPlus,
  CameraIcon as Camera,
  ChatBubbleLeftEllipsisIcon as MessageCircle,
  CheckCircleIcon as CheckCircle2,
  CheckIcon as Check,
  ChevronLeftIcon as ChevronLeft,
  ChevronRightIcon as ChevronRight,
  ClockIcon as Clock,
  CogIcon as Settings,
  DocumentCheckIcon as FileCheck2,
  DocumentCurrencyRupeeIcon as IndianRupee,
  DocumentDuplicateIcon as Copy,
  DocumentTextIcon as FileText,
  ExclamationTriangleIcon as AlertTriangle,
  FolderIcon as Folder,
  FolderIcon as FolderKanban,
  FolderOpenIcon as FolderOpen,
  GlobeAltIcon as Globe,
  HashtagIcon as Hash,
  HomeIcon as Home,
  InformationCircleIcon as Info,
  KeyIcon as KeyRound,
  LockClosedIcon as Lock,
  MagnifyingGlassIcon as Search,
  MapPinIcon as MapPin,
  MicrophoneIcon as Mic,
  MinusIcon as Minus,
  MoonIcon as Moon,
  PencilIcon as Pencil,
  PhoneIcon as Phone,
  PhoneIcon as PhoneCall,
  PlusIcon as Plus,
  QrCodeIcon as QrCode,
  ReceiptPercentIcon as Receipt,
  ShareIcon as Share2,
  ShieldCheckIcon as ShieldCheck,
  ShieldCheckIcon as ShieldPlus,
  SparklesIcon as Sparkles,
  SpeakerWaveIcon as Volume2,
  Square3Stack3DIcon as Layers,
  Squares2X2Icon as LayoutGrid,
  SunIcon as Sun,
  TagIcon as Tag,
  TrashIcon as Trash2,
  TruckIcon as Car,
  UserPlusIcon as UserPlus,
  UsersIcon as Users,
  XMarkIcon as X,
} from '@heroicons/react/24/solid';

type IconProps = React.SVGProps<SVGSVGElement>;

export const Umbrella: React.FC<IconProps> = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M12 2a1 1 0 0 1 1 1v.06A9.004 9.004 0 0 1 21 12a1 1 0 0 1-1 1h-7v6a3 3 0 1 1-6 0 1 1 0 1 1 2 0 1 1 0 1 0 2 0v-6H4a1 1 0 0 1-1-1 9.004 9.004 0 0 1 8-8.94V3a1 1 0 0 1 1-1Z" />
  </svg>
);

export const Droplets: React.FC<IconProps> = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M12.75 2.4a1 1 0 0 0-1.5 0C8.42 5.64 5 10.12 5 14a7 7 0 1 0 14 0c0-3.88-3.42-8.36-6.25-11.6Z" />
  </svg>
);

export const WashingMachine: React.FC<IconProps> = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M5 2a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H5Zm2 3.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm3 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2ZM12 9a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z"
    />
  </svg>
);

export const Loader2: React.FC<IconProps> = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M12 2a10 10 0 1 0 10 10h-2.5A7.5 7.5 0 1 1 12 4.5V2Z" />
  </svg>
);
