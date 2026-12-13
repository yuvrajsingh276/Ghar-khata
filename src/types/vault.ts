export type Language = 'en' | 'hi';

export type RecordCategory = 'bills' | 'insurance' | 'warranties' | 'property' | 'expenses';

export type RecordStatus =
  | 'overdue'
  | 'expires_today'
  | 'due_soon'
  | 'paid'
  | 'renewed'
  | 'active';

export interface HistoryEntry {
  id: string;
  date: string;
  description: string;
  descriptionHi?: string;
  amount?: number;
  reference?: string;
  badge: string;
  badgeHi?: string;
  type: 'payment' | 'service' | 'scan' | 'renewal';
}

export interface BillLineItem {
  name: string;
  qty: number;
  price: number;
  amount: number;
}

export interface HouseholdRecord {
  id: string;
  vault_code: string;
  title: string;
  title_hi?: string;
  category: RecordCategory;
  sub_category: string;
  sub_category_hi?: string;
  provider: string;
  amount: number;
  due_or_expiry_date: string; // ISO YYYY-MM-DD or displayable date
  due_label?: string;
  status: RecordStatus;
  is_urgent: boolean;
  urgency_rank: number;
  consumer_or_policy_no: string;
  helpline_number?: string;
  physical_location?: string;
  notes?: string;
  notes_hi?: string;
  file_url?: string;
  file_name?: string;
  file_type?: string;
  items?: BillLineItem[];
  history?: HistoryEntry[];
  created_at: string;
  updated_at?: string;
}

export interface Vault {
  id?: string;
  vault_code: string; // e.g. "GHAR-48210"
  family_name: string;
  recovery_whatsapp?: string;
  members_count: number;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  vault_code: string;
  title: string;
  title_hi?: string;
  detail: string;
  detail_hi?: string;
  tone: 'blue' | 'red' | 'emerald';
  created_at: string;
}

export interface ExtractedBillData {
  itemName: string;
  category: RecordCategory;
  provider: string;
  amount: number;
  dueOrExpiryDate: string;
  consumerOrPolicyNo: string;
  helplineNumber: string;
  notes: string;
  confidence: number;
  subCategory?: string;
  isPaid?: boolean;
  items?: BillLineItem[];
}
