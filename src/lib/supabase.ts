import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ActivityLog, HouseholdRecord, Vault } from '../types/vault';
import { compressImageFile } from './imageCompression';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('http') &&
    supabaseAnonKey.length > 10
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

const LS_VAULTS_KEY = 'gharkhata_vaults_v1';
const LS_RECORDS_PREFIX = 'gharkhata_records_v1_';
const LS_ACTIVITIES_PREFIX = 'gharkhata_activities_v1_';

function readLocalVaults(): Record<string, Vault> {
  try {
    const raw = localStorage.getItem(LS_VAULTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalVaults(vaults: Record<string, Vault>): void {
  try {
    localStorage.setItem(LS_VAULTS_KEY, JSON.stringify(vaults));
  } catch {
    // ignore storage quota errors
  }
}

function readLocalRecords(vaultCode: string): HouseholdRecord[] {
  try {
    const raw = localStorage.getItem(LS_RECORDS_PREFIX + vaultCode);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalRecords(vaultCode: string, records: HouseholdRecord[]): void {
  try {
    localStorage.setItem(LS_RECORDS_PREFIX + vaultCode, JSON.stringify(records));
  } catch {
    // ignore
  }
}

function readLocalActivities(vaultCode: string): ActivityLog[] {
  try {
    const raw = localStorage.getItem(LS_ACTIVITIES_PREFIX + vaultCode);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalActivities(vaultCode: string, logs: ActivityLog[]): void {
  try {
    localStorage.setItem(LS_ACTIVITIES_PREFIX + vaultCode, JSON.stringify(logs));
  } catch {
    // ignore
  }
}

export function getActiveMemberCount(vaultCode?: string | null): number {
  if (!vaultCode) return 1;
  try {
    const raw = localStorage.getItem(`gharkhata_members_${vaultCode}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.length;
      }
    }
  } catch {
    // ignore
  }
  return 1;
}

export function normalizeVaultCode(input: string): string {
  const cleaned = input.trim().toUpperCase().replace(/^#/, '');
  if (cleaned.startsWith('GHAR-')) {
    return cleaned;
  }
  return `GHAR-${cleaned}`;
}

export function generateRandomVaultCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `GHAR-${suffix}`;
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10);
}

export async function createVault(
  vaultCode: string,
  familyName?: string,
  recoveryWhatsapp?: string
): Promise<Vault> {
  const normalizedCode = normalizeVaultCode(vaultCode);
  const cleanedPhone = recoveryWhatsapp?.trim() ? normalizePhone(recoveryWhatsapp.trim()) : '';
  const vault: Vault = {
    vault_code: normalizedCode,
    family_name: familyName?.trim() || 'Family Audit',
    recovery_whatsapp: cleanedPhone.length >= 6 ? cleanedPhone : undefined,
    members_count: 1,
    created_at: new Date().toISOString(),
  };

  const seedRecords: HouseholdRecord[] = [];
  const seedActivities: ActivityLog[] = [];

  if (supabase) {
    const { error } = await supabase.from('vaults').upsert(vault, {
      onConflict: 'vault_code',
    });
    if (error) {
      throw new Error(error.message);
    }
  }

  const localVaults = readLocalVaults();
  localVaults[normalizedCode] = vault;
  writeLocalVaults(localVaults);
  writeLocalRecords(normalizedCode, seedRecords);
  writeLocalActivities(normalizedCode, seedActivities);

  return vault;
}

export async function getOrSeedVault(vaultCode: string): Promise<Vault | null> {
  const normalizedCode = normalizeVaultCode(vaultCode);

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('vaults')
        .select('*')
        .eq('vault_code', normalizedCode)
        .maybeSingle();
      if (!error && data) {
        return data as Vault;
      }
    } catch {
      // fallback
    }
  }

  const localVaults = readLocalVaults();
  if (localVaults[normalizedCode]) {
    return localVaults[normalizedCode];
  }

  // If user enters a code in demo mode or opens ?vault=GHAR-48210, seed it seamlessly
  if (!supabase || normalizedCode === 'GHAR-48210' || normalizedCode === 'GHAR-4821') {
    return createVault(normalizedCode, 'Family Audit');
  }

  return null;
}

export async function updateVaultProfile(
  vaultCode: string,
  updates: Partial<Pick<Vault, 'family_name' | 'recovery_whatsapp' | 'members_count'>>
): Promise<void> {
  const normalizedCode = normalizeVaultCode(vaultCode);
  if (supabase) {
    try {
      await supabase
        .from('vaults')
        .update(updates)
        .eq('vault_code', normalizedCode);
    } catch {
      // fallback to localStorage
    }
  }

  const localVaults = readLocalVaults();
  if (localVaults[normalizedCode]) {
    localVaults[normalizedCode] = {
      ...localVaults[normalizedCode],
      ...updates,
    };
    writeLocalVaults(localVaults);
  }
}

export async function lookupVaultByWhatsapp(phone: string): Promise<Vault | null> {
  const target = normalizePhone(phone);
  if (target.length < 6) return null;

  if (supabase) {
    const { data, error } = await supabase
      .from('vaults')
      .select('vault_code, family_name, recovery_whatsapp')
      .eq('recovery_whatsapp', target)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }
    if (data) {
      return {
        vault_code: data.vault_code,
        family_name: data.family_name,
        recovery_whatsapp: data.recovery_whatsapp,
        members_count: 1,
        created_at: '',
      };
    }
    return null;
  }

  const localVaults = readLocalVaults();
  const match = Object.values(localVaults).find(
    (v) => v.recovery_whatsapp && normalizePhone(v.recovery_whatsapp) === target
  );
  return match || null;
}

export async function fetchRecords(vaultCode: string): Promise<HouseholdRecord[]> {
  const normalizedCode = normalizeVaultCode(vaultCode);

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('records')
        .select('*')
        .eq('vault_code', normalizedCode)
        .order('urgency_rank', { ascending: true });
      if (!error && data && data.length > 0) {
        writeLocalRecords(normalizedCode, data as HouseholdRecord[]);
        return data as HouseholdRecord[];
      }
    } catch {
      // fallback
    }
  }

  const local = readLocalRecords(normalizedCode);
  if (local.length > 0) return local;

  return [];
}

export async function addRecord(record: HouseholdRecord): Promise<HouseholdRecord> {
  const normalizedCode = normalizeVaultCode(record.vault_code);
  const recWithCode = { ...record, vault_code: normalizedCode };

  if (supabase) {
    const { error } = await supabase.from('records').insert(recWithCode);
    if (error) {
      if (error.message.includes("'items'") && 'items' in recWithCode) {
        const { items: _omit, ...withoutItems } = recWithCode;
        const retry = await supabase.from('records').insert(withoutItems);
        if (retry.error) {
          throw new Error(retry.error.message);
        }
      } else {
        throw new Error(error.message);
      }
    }
  }

  const existing = readLocalRecords(normalizedCode);
  writeLocalRecords(normalizedCode, [recWithCode, ...existing]);
  return recWithCode;
}

export async function updateRecord(
  id: string,
  vaultCode: string,
  updates: Partial<HouseholdRecord>
): Promise<HouseholdRecord | null> {
  const normalizedCode = normalizeVaultCode(vaultCode);
  const patched = { ...updates, updated_at: new Date().toISOString() };

  if (supabase) {
    const { error } = await supabase
      .from('records')
      .update(patched)
      .eq('id', id)
      .eq('vault_code', normalizedCode);
    if (error) {
      throw new Error(error.message);
    }
  }

  const existing = readLocalRecords(normalizedCode);
  let updatedItem: HouseholdRecord | null = null;
  const next = existing.map((item) => {
    if (item.id === id) {
      updatedItem = { ...item, ...patched };
      return updatedItem;
    }
    return item;
  });
  writeLocalRecords(normalizedCode, next);
  return updatedItem;
}

export async function deleteRecord(id: string, vaultCode: string): Promise<void> {
  const normalizedCode = normalizeVaultCode(vaultCode);

  if (supabase) {
    const { error } = await supabase
      .from('records')
      .delete()
      .eq('id', id)
      .eq('vault_code', normalizedCode);
    if (error) {
      throw new Error(error.message);
    }
  }

  const existing = readLocalRecords(normalizedCode);
  writeLocalRecords(
    normalizedCode,
    existing.filter((r) => r.id !== id)
  );
}

export async function fetchActivities(vaultCode: string): Promise<ActivityLog[]> {
  const normalizedCode = normalizeVaultCode(vaultCode);

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .eq('vault_code', normalizedCode)
        .order('created_at', { ascending: false })
        .limit(10);
      if (!error && data && data.length > 0) {
        writeLocalActivities(normalizedCode, data as ActivityLog[]);
        return data as ActivityLog[];
      }
    } catch {
      // fallback
    }
  }

  const local = readLocalActivities(normalizedCode);
  if (local.length > 0) return local;

  return [];
}

export async function addActivity(log: ActivityLog): Promise<void> {
  const normalizedCode = normalizeVaultCode(log.vault_code);
  const entry = { ...log, vault_code: normalizedCode };

  if (supabase) {
    const { error } = await supabase.from('activity_logs').insert(entry);
    if (error) {
      throw new Error(error.message);
    }
  }

  const existing = readLocalActivities(normalizedCode);
  writeLocalActivities(normalizedCode, [entry, ...existing].slice(0, 15));
}

const ALLOWED_UPLOAD_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB post-compression limit

export async function uploadDocument(
  vaultCode: string,
  file: File
): Promise<{ fileUrl: string; fileName: string; fileType: string }> {
  if (file.type && !ALLOWED_UPLOAD_TYPES.has(file.type)) {
    throw new Error(`Unsupported file type: ${file.type}`);
  }
  const fileToUpload = await compressImageFile(file);
  if (fileToUpload.size > MAX_UPLOAD_BYTES) {
    throw new Error('File size exceeds 10 MB limit');
  }
  const normalizedCode = normalizeVaultCode(vaultCode);
  const safeName = fileToUpload.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${normalizedCode}/${Date.now()}_${safeName}`;

  const bucketName = 'vault-documents';
  if (import.meta.env.DEV) {
    console.log('[Supabase Upload]', { bucket: bucketName, path });
  }

  if (supabase) {
    try {
      const { error } = await supabase.storage
        .from(bucketName)
        .upload(path, fileToUpload, { upsert: true });
      if (!error) {
        const { data } = supabase.storage.from(bucketName).getPublicUrl(path);
        if (data?.publicUrl) {
          return {
            fileUrl: data.publicUrl,
            fileName: fileToUpload.name,
            fileType: fileToUpload.type,
          };
        }
      }
    } catch {
      // fallback to local Data URL
    }
  }

  const dataUrl = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(fileToUpload);
  });

  return {
    fileUrl: dataUrl,
    fileName: fileToUpload.name,
    fileType: fileToUpload.type,
  };
}

export function subscribeToVault(
  vaultCode: string,
  onRecordsChange: () => void,
  onActivitiesChange: () => void
): () => void {
  if (!supabase) return () => {};
  const normalizedCode = normalizeVaultCode(vaultCode);

  const channel = supabase
    .channel(`vault-${normalizedCode}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'records',
        filter: `vault_code=eq.${normalizedCode}`,
      },
      () => onRecordsChange()
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'activity_logs',
        filter: `vault_code=eq.${normalizedCode}`,
      },
      () => onActivitiesChange()
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
