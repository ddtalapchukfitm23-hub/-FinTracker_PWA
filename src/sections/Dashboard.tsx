import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area,
} from 'recharts';
import {
  TrendingUp, TrendingDown, Wallet, PiggyBank,
  Calendar, Zap, Receipt,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getAllCategorized, getClientInfo } from '@/lib/storage';
import { groupByCategory, groupByMonth, calculateBalanceTrend } from '@/lib/categorization';

// ======= Helpers for new analytics =======

/** Top 5 biggest expenses */
function getTopExpenses(items: { amount: number; description: string; time: number }[]) {
  return items
    .filter((t) => t.amount < 0)
    .sort((a, b) => Math.abs(a.amount) - Math.abs(b.amount))
    .slice(-5)
    .reverse()
    .map((t) => ({
      name: t.description.slice(0, 30),
      amount: Math.abs(t.amount) / 100,
    }));
}

/** Spending by day of week */
function getSpendingByDayOfWeek(items: { amount: number; time: number }[]) {
  const dayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
  const spending = [0, 0, 0, 0, 0, 0, 0]; // Mon-Sun

  items.forEach((t) => {
    if (t.amount < 0) {
      const dayIndex = new Date(t.time * 1000).getDay(); // 0=Sun, 1=Mon...
      const adjustedIndex = dayIndex === 0 ? 6 : dayIndex - 1;
      spending[adjustedIndex] += Math.abs(t.amount) / 100;
    }
  });

  return dayNames.map((name, i) => ({
    day: name,
    amount: Math.round(spending[i] * 100) / 100,
  }));
}

/** Total cashback earned */
function getTotalCashback(items: { cashbackAmount: number }[]) {
  return items.reduce((sum, t) => sum + (t.cashbackAmount || 0), 0);
}

/** Daily average spending */
function getDailyAverageSpending(items: { amount: number; time: number }[]) {
  const expenses = items.filter((t) => t.amount < 0);
  if (expenses.length === 0) return 0;

  const uniqueDays = new Set(expenses.map((t) => {
    const d = new Date(t.time * 1000);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  })).size;

  if (uniqueDays === 0) return 0;

  const totalSpent = expenses.reduce((sum, t) => sum + Math.abs(t.amount), 0);
  return (totalSpent / 100) / uniqueDays;
}

/** Income vs Expenses donut data */
function getIncomeVsExpenses(items: { amount: number }[]) {
  const income = items.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const expenses = items.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  return [
    { name: 'Доходи', value: Math.round(income / 100), color: '#10B981' },
    { name: 'Витрати', value: Math.round(expenses / 100), color: '#EF4444' },
  ];
}

export function Dashboard() {
  const transactions = getAllCategorized();
  const clientInfo = getClientInfo();
  const accounts = clientInfo?.accounts || [];

  // Real balance from cards
  const totalBalance = accounts
    .filter((a) => a.currencyCode === 980)
    .reduce((sum, a) => sum + a.balance, 0);

  // Stats (exclude finance transfers from income/expense totals)
  const nonFinanceTx = transactions.filter((t) => t.category !== 'finance');
  const totalIncome = nonFinanceTx.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = nonFinanceTx.filter((t) => t.amount < 0).reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const cashbackTotal = getTotalCashback(transactions);
  const dailyAvg = getDailyAverageSpending(transactions);

  // Chart data
  const categoryData = groupByCategory(transactions);
  const monthlyData = groupByMonth(transactions);
  const trendData = calculateBalanceTrend(transactions);
  const topExpenses = getTopExpenses(transactions);
  const byDayOfWeek = getSpendingByDayOfWeek(transactions);
  const incomeVsExpenses = getIncomeVsExpenses(transactions);

  const hasTxData = transactions.length > 0;
  const hasAccounts = accounts.length > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h2 className="text-2xl font-semibold text-[#0F172A]">Дашборд</h2>
        <p className="text-sm text-[#64748B]">
          {hasTxData ? `${transactions.length} операцій` : 'Завантажте дані для аналітики'}
        </p>
      </div>

      {/* ===== STATS ROW ===== */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {/* 1. Кошти на картках */}
        <Card className="shadow-card col-span-2 lg:col-span-1 xl:col-span-2">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4 text-[#1E40AF]" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-medium text-[#64748B] uppercase tracking-wide">Кошти на картках</p>
                <p className="text-lg font-bold text-[#0F172A] truncate">{(totalBalance / 100).toFixed(2)} UAH</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Доходи */}
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#64748B] uppercase tracking-wide">Доходи</p>
                <p className="text-lg font-bold text-emerald-600">+{(totalIncome / 100).toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 3. Витрати */}
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center shrink-0">
                <TrendingDown className="w-4 h-4 text-red-500" />
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#64748B] uppercase tracking-wide">Витрати</p>
                <p className="text-lg font-bold text-red-500">-{(totalExpenses / 100).toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 4. Середня витрата/день */}
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4 text-orange-500" />
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#64748B] uppercase tracking-wide">В середнь/день</p>
                <p className="text-lg font-bold text-orange-600">{dailyAvg.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 5. Cashback */}
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
                <PiggyBank className="w-4 h-4 text-amber-500" />
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#64748B] uppercase tracking-wide">Cashback</p>
                <p className="text-lg font-bold text-amber-600">+{(cashbackTotal / 100).toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 6. Операцій */}
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4 text-purple-500" />
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#64748B] uppercase tracking-wide">Операцій</p>
                <p className="text-lg font-bold text-[#0F172A]">{transactions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ===== CHARTS ===== */}
      {!hasTxData ? (
        <Card className="shadow-card p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <Zap className="w-8 h-8 text-[#64748B]" />
          </div>
          <h3 className="text-lg font-medium text-[#0F172A] mb-2">
            {hasAccounts
              ? `Кошти: ${(totalBalance / 100).toFixed(2)} UAH`
              : 'Немає даних'}
          </h3>
          <p className="text-sm text-[#64748B] max-w-md mx-auto">
            {hasAccounts
              ? 'Завантажте транзакції у вкладці "Транзакції" для аналітики та графіків.'
              : 'Додайте токен Monobank у налаштуваннях та завантажте дані.'}
          </p>
        </Card>
      ) : (
        <>
          {/* Row 1: Pie Categories + Income/Expenses Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="shadow-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Витрати за категоріями</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                      nameKey="name"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => `${value.toFixed(2)} UAH`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Доходи vs Витрати</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={incomeVsExpenses}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                      nameKey="name"
                    >
                      {incomeVsExpenses.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => `${value.toFixed(2)} UAH`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Row 2: Monthly Bar + Day of Week */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="shadow-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Динаміка по місяцях</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(value: number) => `${value.toFixed(2)} UAH`} />
                    <Legend />
                    <Bar dataKey="income" name="Доходи" fill="#10B981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" name="Витрати" fill="#EF4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Витрати по днях тижня</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={byDayOfWeek}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(value: number) => `${value.toFixed(2)} UAH`} />
                    <Bar dataKey="amount" name="Витрати" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Row 3: Balance Trend (Area) full width */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Тренд балансу</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="balanceGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1E40AF" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#1E40AF" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value: number) => `${value.toFixed(2)} UAH`} />
                  <Area type="monotone" dataKey="balance" stroke="#1E40AF" strokeWidth={2} fill="url(#balanceGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Row 4: Top 5 Expenses */}
          {topExpenses.length > 0 && (
            <Card className="shadow-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Топ-5 найбільших витрат</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={topExpenses} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={180} />
                    <Tooltip formatter={(value: number) => `${value.toFixed(2)} UAH`} />
                    <Bar dataKey="amount" fill="#EF4444" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
