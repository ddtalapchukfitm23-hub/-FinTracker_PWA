// ============================================================
// MCC + Description-Based Transaction Categorization
// ============================================================

import type { StatementItem, CategoryName, TransactionCategory } from '@/types/monobank';

export const CATEGORIES: TransactionCategory[] = [
  {
    id: 'products',
    name: 'Продукти',
    color: '#F59E0B',
    mccCodes: [5411, 5422, 5441, 5451, 5462, 5499, 5300, 5310, 5311, 5331, 5399, 5719],
  },
  {
    id: 'food',
    name: 'Їжа / Кафе',
    color: '#F97316',
    mccCodes: [5812, 5813, 5814, 5811],
  },
  {
    id: 'transport',
    name: 'Транспорт',
    color: '#3B82F6',
    mccCodes: [4111, 4112, 4121, 4131, 4784, 5541, 5542, 7531, 7538, 7523, 7512, 7513, 7519],
  },
  {
    id: 'utilities',
    name: 'Комунальні',
    color: '#8B5CF6',
    mccCodes: [4900, 4814, 4899, 6300, 6381, 6399, 5960],
  },
  {
    id: 'shopping',
    name: 'Шопінг',
    color: '#EC4899',
    mccCodes: [5262, 5311, 5331, 5399, 5691, 5942, 5945, 5651, 5621, 5631],
  },
  {
    id: 'entertainment',
    name: 'Розваги',
    color: '#A855F7',
    mccCodes: [7832, 7922, 7991, 7992, 7994, 7996, 7997, 7998, 7999, 7829, 7841, 5937],
  },
  {
    id: 'health',
    name: "Здоров'я",
    color: '#10B981',
    mccCodes: [5912, 5122, 8011, 8021, 8031, 8041, 8042, 8043, 8044, 8049, 8050, 8062, 8071, 8099, 7298],
  },
  {
    id: 'subscriptions',
    name: 'Підписки / SaaS',
    color: '#06B6D4',
    mccCodes: [4899, 7372, 7375, 7392, 7399, 5968],
  },
  {
    id: 'finance',
    name: 'Фінанси / Перекази',
    color: '#64748B',
    mccCodes: [4829, 6012, 6051],
  },
  {
    id: 'income',
    name: 'Доходи',
    color: '#059669',
    mccCodes: [],
  },
  {
    id: 'other',
    name: 'Інше',
    color: '#9CA3AF',
    mccCodes: [],
  },
];

export const CATEGORY_MAP: Record<CategoryName, TransactionCategory> = {
  products: CATEGORIES[0],
  food: CATEGORIES[1],
  transport: CATEGORIES[2],
  utilities: CATEGORIES[3],
  shopping: CATEGORIES[4],
  entertainment: CATEGORIES[5],
  health: CATEGORIES[6],
  subscriptions: CATEGORIES[7],
  finance: CATEGORIES[8],
  income: CATEGORIES[9],
  other: CATEGORIES[10],
};

/** Detect transaction type by description ( overrides MCC ) */
export function detectByDescription(item: StatementItem): CategoryName | null {
  const desc = item.description.toLowerCase();

  // === DEPOSITS (should NOT count as expenses) ===
  if (desc.includes('відкриття депозиту') || desc.includes('відкриття вкладу')) {
    return 'finance';
  }
  if (desc.includes('виплата депозиту') || desc.includes('закриття депозиту') || desc.includes('закриття вкладу')) {
    return 'finance';
  }

  // === STATE CASHBACK (єПідтримка etc) ===
  if (desc.includes('виплата кешбеку від держави') || desc.includes('єпідтримка') || desc.includes('є підтримка')) {
    return 'finance';
  }

  // === SPECIFIC PEOPLE (transfers to known recipients) ===
  // These are P2P transfers, not purchases
  if (desc.includes('марк о.')) {
    return 'finance';
  }

  // === SALARY / INCOME ===
  if (desc.includes('зарплата') || desc.includes('заробітна плата') || desc.includes('винагорода')) {
    return 'income';
  }

  // === SPECIFIC MERCHANTS ===
  if (desc.includes('google') && (item.mcc === 7399 || item.mcc === 7372)) {
    return 'subscriptions';
  }
  if (desc.includes('rozetka') || desc.includes('розетка')) {
    return 'shopping';
  }

  return null;
}

/** Main categorization function */
export function categorizeByMcc(item: StatementItem): CategoryName {
  // 1. Check description first (highest priority)
  const byDesc = detectByDescription(item);
  if (byDesc) return byDesc;

  // 2. Income check
  if (item.amount > 0) {
    // Check if it's "from: Person" — it's a transfer, not income
    if (item.description.toLowerCase().startsWith('від: ')) {
      return 'finance';
    }
    return 'income';
  }

  // 3. MCC-based categorization
  const absMcc = item.originalMcc || item.mcc;
  for (const cat of CATEGORIES) {
    if (cat.id === 'income' || cat.id === 'other' || cat.id === 'finance') continue;
    if (cat.mccCodes.includes(absMcc)) {
      return cat.id;
    }
  }

  // 4. MCC 4829 / 6012 — money transfers (finance)
  if (absMcc === 4829 || absMcc === 6012) {
    return 'finance';
  }

  return 'other';
}

export function autoCategorize(items: StatementItem[]): CategoryName[] {
  return items.map(categorizeByMcc);
}

export function getCategoryColor(category: CategoryName): string {
  return CATEGORY_MAP[category]?.color || '#9CA3AF';
}

export function getCategoryName(category: CategoryName): string {
  return CATEGORY_MAP[category]?.name || 'Інше';
}

/** Group by category for Pie Chart */
export function groupByCategory(
  items: { amount: number; category: CategoryName }[]
): { name: string; color: string; value: number }[] {
  const grouped: Record<CategoryName, number> = {
    products: 0,
    food: 0,
    transport: 0,
    utilities: 0,
    shopping: 0,
    entertainment: 0,
    health: 0,
    subscriptions: 0,
    finance: 0,
    income: 0,
    other: 0,
  };

  items.forEach((item) => {
    if (item.amount < 0 && item.category !== 'finance' && item.category !== 'income') {
      grouped[item.category] += Math.abs(item.amount) / 100;
    }
  });

  return (Object.keys(CATEGORY_MAP) as CategoryName[])
    .filter((key) => key !== 'income' && key !== 'finance' && grouped[key] > 0)
    .map((key) => ({
      name: CATEGORY_MAP[key].name,
      color: CATEGORY_MAP[key].color,
      value: Math.round(grouped[key] * 100) / 100,
    }));
}

/** Group by month for Bar Chart */
export function groupByMonth(
  items: { amount: number; time: number; category: CategoryName }[]
): { month: string; income: number; expenses: number }[] {
  const months: Record<string, { income: number; expenses: number }> = {};

  items.forEach((item) => {
    const date = new Date(item.time * 1000);
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

    if (!months[month]) {
      months[month] = { income: 0, expenses: 0 };
    }

    const amount = item.amount / 100;
    if (amount > 0) {
      months[month].income += amount;
    } else {
      months[month].expenses += Math.abs(amount);
    }
  });

  return Object.entries(months)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      income: Math.round(data.income * 100) / 100,
      expenses: Math.round(data.expenses * 100) / 100,
    }));
}

/** Balance trend for Area Chart */
export function calculateBalanceTrend(
  items: { amount: number; time: number }[]
): { date: string; balance: number }[] {
  const sorted = [...items].sort((a, b) => a.time - b.time);
  return sorted.map((item) => ({
    date: new Date(item.time * 1000).toLocaleDateString('uk-UA'),
    balance: item.amount / 100,
  }));
}

/** Exclude deposits/withdrawals from expense analytics */
export function isRealExpense(category: CategoryName): boolean {
  return category !== 'finance' && category !== 'income';
}
