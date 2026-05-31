// ============================================================
// Local Storage for Monobank Data
// ============================================================

import type { ClientInfo, Account, StatementItem, CategoryName, Jar } from '@/types/monobank';
import { categorizeByMcc } from './categorization';

const KEYS = {
  CLIENT_INFO: 'monobank_client_info',
  ACCOUNTS: 'monobank_accounts',
  JARS: 'monobank_jars',
  STATEMENTS: 'monobank_statements',
  CATEGORIES: 'monobank_categories',
  LAST_FETCH: 'monobank_last_fetch',
};

// --- Client Info ---

export function saveClientInfo(info: ClientInfo): void {
  localStorage.setItem(KEYS.CLIENT_INFO, JSON.stringify(info));
}

export function getClientInfo(): ClientInfo | null {
  const data = localStorage.getItem(KEYS.CLIENT_INFO);
  return data ? JSON.parse(data) : null;
}

// --- Accounts ---

export function saveAccounts(accounts: Account[]): void {
  localStorage.setItem(KEYS.ACCOUNTS, JSON.stringify(accounts));
}

export function getAccounts(): Account[] {
  const data = localStorage.getItem(KEYS.ACCOUNTS);
  return data ? JSON.parse(data) : [];
}

// --- Jars ---

export function saveJars(jars: Jar[]): void {
  localStorage.setItem(KEYS.JARS, JSON.stringify(jars));
}

export function getJars(): Jar[] {
  const data = localStorage.getItem(KEYS.JARS);
  return data ? JSON.parse(data) : [];
}

// --- Statements ---

export function saveStatements(accountId: string, statements: StatementItem[]): void {
  const all = getAllStatements();
  all[accountId] = statements;
  localStorage.setItem(KEYS.STATEMENTS, JSON.stringify(all));
}

export function getStatements(accountId: string): StatementItem[] {
  const all = getAllStatements();
  return all[accountId] || [];
}

export function getAllStatements(): Record<string, StatementItem[]> {
  const data = localStorage.getItem(KEYS.STATEMENTS);
  return data ? JSON.parse(data) : {};
}

// --- Category Overrides ---

export function saveCategoryOverride(txId: string, category: CategoryName): void {
  const overrides = getCategoryOverrides();
  overrides[txId] = category;
  localStorage.setItem(KEYS.CATEGORIES, JSON.stringify(overrides));
}

export function getCategoryOverrides(): Record<string, CategoryName> {
  const data = localStorage.getItem(KEYS.CATEGORIES);
  return data ? JSON.parse(data) : {};
}

// --- Last Fetch ---

export function saveLastFetch(timestamp: number): void {
  localStorage.setItem(KEYS.LAST_FETCH, String(timestamp));
}

export function getLastFetch(): number | null {
  const data = localStorage.getItem(KEYS.LAST_FETCH);
  return data ? Number(data) : null;
}

// --- Combined categorized statements ---

export interface CategorizedItem {
  id: string;
  time: number;
  description: string;
  mcc: number;
  amount: number;
  currencyCode: number;
  comment?: string;
  counterName?: string;
  cashbackAmount: number;
  accountId: string;
  category: CategoryName;
}

export function getAllCategorized(): CategorizedItem[] {
  const allStatements = getAllStatements();
  const overrides = getCategoryOverrides();
  const result: CategorizedItem[] = [];

  Object.entries(allStatements).forEach(([accountId, statements]) => {
    statements.forEach((s) => {
      const id = s.id || `${accountId}_${s.time}_${s.amount}`;
      const override = overrides[id];

      let category: CategoryName;
      if (override) {
        category = override;
      } else {
        // Use full categorization engine (description + MCC)
        category = categorizeByMcc(s);
      }

      result.push({
        id,
        time: s.time,
        description: s.description,
        mcc: s.mcc,
        amount: s.amount,
        currencyCode: s.currencyCode,
        comment: s.comment,
        counterName: s.counterName,
        cashbackAmount: s.cashbackAmount || 0,
        accountId,
        category,
      });
    });
  });

  return result.sort((a, b) => b.time - a.time);
}

// --- Clear All ---

export function clearAllData(): void {
  Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
}

// --- Export ---

export function exportData(): string {
  const data = {
    clientInfo: getClientInfo(),
    accounts: getAccounts(),
    jars: getJars(),
    statements: getAllStatements(),
    categories: getCategoryOverrides(),
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
}

// --- Storage Size ---

export function getStorageSize(): string {
  let total = 0;
  Object.values(KEYS).forEach((key) => {
    const item = localStorage.getItem(key);
    if (item) total += item.length * 2;
  });
  return `${(total / 1024).toFixed(1)} KB`;
}
