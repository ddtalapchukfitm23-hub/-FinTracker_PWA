// ============================================================
// Monobank Open API Client
// Docs: https://api.monobank.ua/docs/
// ============================================================

import type {
  CurrencyRate,
  ClientInfo,
  StatementItem,
  MonobankConfig,
} from '@/types/monobank';

const BASE_URL = 'https://api.monobank.ua';

// --- Error ---

export class ApiError extends Error {
  code: string;
  status?: number;
  constructor(code: string, message: string, status?: number) {
    super(message);
    this.code = code;
    this.status = status;
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorData: { errorDescription?: string } | null = null;
    try {
      errorData = await response.json();
    } catch {
      // ignore
    }
    const message = errorData?.errorDescription || `HTTP ${response.status}: ${response.statusText}`;
    throw new ApiError(`HTTP_${response.status}`, message, response.status);
  }
  return response.json() as Promise<T>;
}

function getAuthHeaders(token: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    'X-Token': token,
  };
}

// --- Storage ---

const CONFIG_KEY = 'monobank_config';

export function getStoredConfig(): MonobankConfig | null {
  const data = localStorage.getItem(CONFIG_KEY);
  return data ? JSON.parse(data) : null;
}

export function saveConfig(config: MonobankConfig): void {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

// --- API ---

/** GET /bank/currency — Курси валют (публічний) */
export async function getCurrencyRates(): Promise<CurrencyRate[]> {
  const response = await fetch(`${BASE_URL}/bank/currency`);
  return handleResponse<CurrencyRate[]>(response);
}

/** GET /personal/client-info — Клієнт та рахунки */
export async function getClientInfo(token: string): Promise<ClientInfo> {
  const response = await fetch(`${BASE_URL}/personal/client-info`, {
    headers: getAuthHeaders(token),
  });
  return handleResponse<ClientInfo>(response);
}

/** GET /personal/statement/{account}/{from}/{to} — Виписка */
export async function getStatement(
  token: string,
  account: string,
  from: number, // Unix timestamp in seconds
  to?: number   // Unix timestamp in seconds, optional
): Promise<StatementItem[]> {
  let url = `${BASE_URL}/personal/statement/${account}/${from}`;
  if (to) {
    url += `/${to}`;
  }
  const response = await fetch(url, {
    headers: getAuthHeaders(token),
  });
  return handleResponse<StatementItem[]>(response);
}

/** GET /personal/statement/{account}/{from} — Виписка до поточного часу */
export async function getStatementUntilNow(
  token: string,
  account: string,
  from: number
): Promise<StatementItem[]> {
  return getStatement(token, account, from);
}

/** Отримати виписку за останні N днів */
export async function getStatementForDays(
  token: string,
  account: string,
  days: number
): Promise<StatementItem[]> {
  const now = Math.floor(Date.now() / 1000);
  const from = now - days * 24 * 60 * 60;
  return getStatement(token, account, from, now);
}

// --- Helpers ---

/** Конвертувати суму з мінорних одиниць у основні (копійки → грн) */
export function formatAmount(minorUnits: number): string {
  return (minorUnits / 100).toFixed(2);
}

/** Отримати назву валюти за кодом */
export function getCurrencyName(code: number): string {
  const CURRENCY_CODES: Record<number, string> = {
    980: 'UAH', 840: 'USD', 978: 'EUR', 826: 'GBP',
    392: 'JPY', 756: 'CHF', 156: 'CNY', 643: 'RUB',
    985: 'PLN', 124: 'CAD', 36: 'AUD',
  };
  return CURRENCY_CODES[code] || String(code);
}

/** Форматувати Unix timestamp у читаємий формат */
export function formatUnixTime(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleDateString('uk-UA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Отримати Unix timestamp N днів тому */
export function getDaysAgo(days: number): number {
  return Math.floor(Date.now() / 1000) - days * 24 * 60 * 60;
}
