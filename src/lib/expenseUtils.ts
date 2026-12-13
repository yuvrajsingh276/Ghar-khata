import { HouseholdRecord } from '../types/vault';

const EXPENSE_KEYWORDS =
  /\b(restaurant|rasoi|dhaba|cafe|coffee|dining|food|supermart|grocery|kirana|bakery|sweets|pizza|burger|zomato|swiggy|canteen|bistro)\b/i;

export function isDailyExpenseText(text: string): boolean {
  return EXPENSE_KEYWORDS.test(text);
}

/**
 * Returns true if a record belongs in the dedicated Daily Expenses section
 * rather than the main Household Vault (Bills, Warranties, Insurance, Property).
 */
export function isDailyExpenseRecord(record: HouseholdRecord): boolean {
  if (record.category === 'expenses') return true;
  if (record.category !== 'bills') return false;
  const combined = `${record.title} ${record.provider} ${record.sub_category || ''}`;
  return isDailyExpenseText(combined);
}
