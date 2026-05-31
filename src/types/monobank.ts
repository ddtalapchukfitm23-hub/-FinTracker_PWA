// ============================================================
// Monobank Open API Types
// Docs: https://api.monobank.ua/docs/
// ============================================================

// --- Currency ---

export interface CurrencyRate {
  currencyCodeA: number;
  currencyCodeB: number;
  date: number;
  rateSell?: number;
  rateBuy?: number;
  rateCross?: number;
}

// --- Account Types ---

export type AccountType = 'black' | 'white' | 'platinum' | 'iron' | 'fop' | 'yellow';

export const ACCOUNT_TYPE_NAMES: Record<AccountType, string> = {
  black: 'Universal Black',
  white: 'Universal White',
  platinum: 'Platinum',
  iron: 'Iron',
  fop: 'ФОП',
  yellow: 'єПідтримка',
};

// --- Client Info ---

export interface ClientInfo {
  clientId: string;
  name: string;
  webHookUrl: string;
  permissions: string;
  accounts: Account[];
  jars: Jar[];
}

export interface Account {
  id: string;
  sendId: string;
  balance: number;
  creditLimit: number;
  type: AccountType;
  currencyCode: number;
  cashbackType: string;
  maskedPan: string[];
  iban: string;
}

export interface Jar {
  id: string;
  sendId: string;
  title: string;
  description: string;
  currencyCode: number;
  balance: number;
  goal: number;
}

// --- Statement (Transaction) ---

export interface StatementItem {
  id: string;
  time: number; // Unix timestamp in seconds
  description: string;
  mcc: number;
  originalMcc: number;
  hold: boolean;
  amount: number; // in minor units (kopiykas), negative = expense
  operationAmount: number;
  currencyCode: number;
  commissionRate: number;
  cashbackAmount: number;
  balance: number; // account balance after transaction
  comment?: string;
  receiptId?: string;
  invoiceId?: string;
  counterEdrpou?: string;
  counterIban?: string;
  counterName?: string;
}

// --- App Types ---

export type Screen = 'dashboard' | 'accounts' | 'transactions' | 'settings';

export type CategoryName = 'products' | 'food' | 'transport' | 'utilities' | 'shopping' | 'entertainment' | 'health' | 'subscriptions' | 'finance' | 'income' | 'other';

export interface CategorizedStatement extends StatementItem {
  accountId: string;
  category: CategoryName;
}

export interface MonobankConfig {
  token: string;
}

export interface TransactionCategory {
  id: CategoryName;
  name: string;
  color: string;
  mccCodes: number[];
}

// Currency codes
export const CURRENCY_CODES: Record<number, string> = {
  980: 'UAH',
  840: 'USD',
  978: 'EUR',
  826: 'GBP',
  392: 'JPY',
  756: 'CHF',
  156: 'CNY',
  643: 'RUB',
  985: 'PLN',
  124: 'CAD',
  36: 'AUD',
};
