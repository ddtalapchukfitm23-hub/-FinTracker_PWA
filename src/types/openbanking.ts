// ============================================================
// Open Banking PrivatBank API Types (MVP0)
// Based on openapi.json specification
// ============================================================

// --- Request/Response Schemas ---

export interface ConsentCreateRequest {
  access: Access;
  consentType: 'detailed' | 'global' | 'aspspManaged' | 'accountList';
  recurringIndicator: boolean;
  validTo?: string; // date format
  frequencyPerDay: number; // 1-4
}

export interface Access {
  payments: PaymentAccess[];
}

export interface PaymentAccess {
  account: Account;
  rights: ('accountDetails' | 'balances' | 'transactions')[];
}

export interface Account {
  iban: string;
  bban?: string;
  pan?: string;
  maskedPan?: string;
  msisdn?: string;
  typeCode?: string;
  typeProprietary?: string;
  currency: 'EUR' | 'USD' | 'UAH';
}

export interface ConsentCreateResponse {
  consentStatus: ConsentStatus;
  consentId: string;
  get_links?: Record<string, Link>;
  psuMessage?: string;
}

export interface ConsentAuthorizeResponse {
  scaStatus: ScaStatus;
  authorisationId: string;
  get_links?: Record<string, Link>;
  psuMessage?: string;
}

export interface ConsentResponse {
  access: Access;
  consentType: 'detailed' | 'global' | 'aspspManaged' | 'accountList';
  recurringIndicator: boolean;
  validTo?: string;
  frequencyPerDay: number;
  consentStatus: ConsentStatus;
}

export interface ConsentStatusResponse {
  consentStatus: ConsentStatus;
  psuMessage?: string;
}

export type ConsentStatus =
  | 'received'
  | 'rejected'
  | 'valid'
  | 'partiallyAuthorised'
  | 'revokedByPsu'
  | 'terminatedByTpp'
  | 'replacedByTpp'
  | 'expired';

export type ScaStatus =
  | 'psuIdentified'
  | 'psuAuthenticated'
  | 'started'
  | 'failed'
  | 'finalised';

export interface Link {
  href: string;
}

// --- Account Resources ---

export interface AccountResources {
  accounts: AccountResource[];
}

export interface AccountResource {
  resourceId: string;
  iban: string;
  currency: 'EUR' | 'USD' | 'UAH';
}

// --- Balance ---

export interface AccountBalanceResponse {
  account: Account;
  balances: Balance[];
}

export interface Balance {
  balanceAmount: BalanceAmount;
  balanceType: 'interimAvailable';
}

export interface BalanceAmount {
  currency: 'EUR' | 'USD' | 'UAH';
  amount: number;
}

// --- Transactions ---

export interface AccountTransactionsResponse {
  account: Account;
  transactions: Transactions;
  nextOffset?: number;
}

export interface Transactions {
  booked: TranDetails[];
  pending: TranDetails[];
}

export interface TranDetails {
  transactionId?: string;
  transactionFee?: number;
  bookingDate?: string; // date format
  creditorAccount?: unknown;
  debtorAccount?: string;
  remittanceInformationUnstructured?: string;
  additionalTransactionInformation?: string;
  bankTransactionCodeProprietary?: string;
  transactionAmount: TransactionAmount;
  cardTransaction?: CardTransaction;
  creditor?: unknown;
  debtor?: Debtor;
}

export interface TransactionAmount {
  amount: string;
  currency: 'EUR' | 'USD' | 'UAH';
}

export interface CardTransaction {
  transactionDateTime?: string; // date-time format
  merchantCategoryCode?: string;
}

export interface Debtor {
  name?: string;
}

// --- API Error ---

export interface ApiErrorResponse {
  apiClientMessages: ApiMessage[];
}

export interface ApiMessage {
  code: string;
  text: string;
  category: 'ERROR' | 'WARNING' | 'INFO';
}

// --- App-specific types ---

export interface ApiConfig {
  psuId: string;
  psuIpAddress: string;
  baseUrl: string;
  tppId?: string;
}

export interface StoredConsentData {
  consentId: string;
  consentStatus: string;
  authorisationId?: string;
  scaStatus?: string;
  createdAt: string;
  validTo?: string;
  psuId: string;
}

export interface TransactionCategory {
  id: string;
  name: string;
  color: string;
  keywords: string[];
}

export type CategoryName = 'products' | 'transport' | 'utilities' | 'entertainment' | 'health' | 'other';

export interface CategorizedTransaction extends TranDetails {
  accountId: string;
  category: CategoryName;
  resourceId?: string;
}

export type Screen = 'dashboard' | 'accounts' | 'transactions' | 'settings';
