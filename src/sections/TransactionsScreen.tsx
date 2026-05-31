import { useState, useMemo, useCallback } from 'react';
import { Receipt, RefreshCw, Loader2, Search, Filter } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getStoredConfig, getStatementForDays, getCurrencyName, formatUnixTime } from '@/lib/api';
import { getAccounts, saveStatements, saveCategoryOverride, getAllCategorized } from '@/lib/storage';
import { CATEGORIES, getCategoryColor, getCategoryName } from '@/lib/categorization';
import type { CategoryName } from '@/types/monobank';
import { toast } from 'sonner';

export function TransactionsScreen() {
  const [transactions, setTransactions] = useState(getAllCategorized());
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [accountFilter, setAccountFilter] = useState<string>('all');
  const [days, setDays] = useState(30);

  const accounts = getAccounts();

  const fetchTransactions = useCallback(async () => {
    const config = getStoredConfig();
    if (!config || !config.token) {
      toast.error('Спочатку додайте токен у налаштуваннях');
      return;
    }

    const accs = getAccounts();
    if (accs.length === 0) {
      toast.error('Спочатку отримайте список рахунків');
      return;
    }

    setLoading(true);
    let totalFetched = 0;

    for (const account of accs) {
      try {
        const statements = await getStatementForDays(config.token, account.id, days);
        saveStatements(account.id, statements);
        totalFetched += statements.length;
      } catch (err) {
        console.warn(`Failed for account ${account.id}:`, err);
      }
    }

    const all = getAllCategorized();
    setTransactions(all);
    setLoading(false);
    toast.success(`Отримано ${totalFetched} транзакцій`);
  }, [days]);

  const handleCategoryChange = useCallback((txId: string, newCategory: CategoryName) => {
    saveCategoryOverride(txId, newCategory);
    setTransactions((prev) =>
      prev.map((t) => (t.id === txId ? { ...t, category: newCategory } : t))
    );
    toast.success('Категорію оновлено');
  }, []);

  const autoCategorizeAll = useCallback(() => {
    setTransactions((prev) =>
      prev.map((t) => {
        if (t.category === 'other' || t.category === 'income') {
          const matched = CATEGORIES.find((c) =>
            c.id !== 'income' && c.id !== 'other' && c.mccCodes.includes(t.mcc)
          );
          if (matched) {
            saveCategoryOverride(t.id, matched.id);
            return { ...t, category: matched.id };
          }
        }
        return t;
      })
    );
    toast.success('Транзакції категоризовано за MCC-кодами');
  }, []);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        searchQuery === '' ||
        t.description.toLowerCase().includes(q) ||
        (t.comment || '').toLowerCase().includes(q) ||
        (t.counterName || '').toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;
      const matchesAccount = accountFilter === 'all' || t.accountId === accountFilter;
      return matchesSearch && matchesCategory && matchesAccount;
    });
  }, [transactions, searchQuery, categoryFilter, accountFilter]);

  const totalIncome = filtered.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const totalExpenses = filtered.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold text-[#0F172A]">Транзакції</h2>
        <div className="flex gap-2 flex-wrap">
          <Select value={String(days)} onValueChange={(v) => setDays(Number(v))}>
            <SelectTrigger className="w-[100px] h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 днів</SelectItem>
              <SelectItem value="14">14 днів</SelectItem>
              <SelectItem value="30">30 днів</SelectItem>
              <SelectItem value="31">31 день</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={autoCategorizeAll} size="sm" className="h-9">
            <Filter className="w-4 h-4 mr-1.5" />
            <span className="hidden sm:inline">Авто-категоризація</span>
            <span className="sm:hidden">Категорії</span>
          </Button>
          <Button onClick={fetchTransactions} disabled={loading} className="bg-[#1E40AF] hover:bg-[#1E3A8A] h-9" size="sm">
            {loading ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-1.5" />}
            Оновити
          </Button>
        </div>
      </div>

      {/* Filters — stacked on mobile */}
      <Card className="shadow-card">
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B]" />
              <Input
                placeholder="Пошук..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
            <div className="flex gap-2">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[130px] sm:w-[160px] h-9">
                  <SelectValue placeholder="Категорія" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Всі категорії</SelectItem>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={accountFilter} onValueChange={setAccountFilter}>
                <SelectTrigger className="w-[130px] sm:w-[180px] h-9">
                  <SelectValue placeholder="Рахунок" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Всі рахунки</SelectItem>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.maskedPan?.[0] || a.id.slice(0, 8)}...
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      {filtered.length > 0 && (
        <div className="flex items-center gap-4 text-sm text-[#64748B] flex-wrap">
          <span>Показано: <strong className="text-[#0F172A]">{filtered.length}</strong></span>
          <span className="text-emerald-600">Доходи: <strong>+{(totalIncome / 100).toFixed(2)}</strong></span>
          <span className="text-red-500">Витрати: <strong>-{(totalExpenses / 100).toFixed(2)}</strong></span>
        </div>
      )}

      {/* Transaction Cards for Mobile / Table for Desktop */}
      {filtered.length === 0 ? (
        <Card className="shadow-card p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <Receipt className="w-8 h-8 text-[#64748B]" />
          </div>
          <h3 className="text-lg font-medium text-[#0F172A] mb-2">Немає транзакцій</h3>
          <p className="text-sm text-[#64748B]">Натисніть "Оновити" для завантаження виписки.</p>
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="shadow-card overflow-hidden hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-slate-50">
                    <th className="text-left px-4 py-3 text-xs font-medium text-[#64748B] uppercase">Дата</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-[#64748B] uppercase">Опис</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-[#64748B] uppercase">MCC</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-[#64748B] uppercase">Категорія</th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-[#64748B] uppercase">Сума</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filtered.map((tx) => {
                    const isIncome = tx.amount > 0;
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 text-sm text-[#0F172A] whitespace-nowrap">
                          {formatUnixTime(tx.time)}
                        </td>
                        <td className="px-4 py-3 text-sm text-[#0F172A] max-w-[300px]">
                          <div className="truncate" title={tx.description}>{tx.description}</div>
                          {tx.comment && <div className="text-xs text-[#64748B] truncate">{tx.comment}</div>}
                          {tx.counterName && <div className="text-xs text-[#64748B] truncate">{tx.counterName}</div>}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#64748B] font-mono">{tx.mcc}</td>
                        <td className="px-4 py-3">
                          <Select value={tx.category} onValueChange={(val) => handleCategoryChange(tx.id, val as CategoryName)}>
                            <SelectTrigger className="w-[130px] h-7 text-xs">
                              <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: getCategoryColor(tx.category) }} />
                                <span>{getCategoryName(tx.category)}</span>
                              </div>
                            </SelectTrigger>
                            <SelectContent>
                              {CATEGORIES.map((c) => (
                                <SelectItem key={c.id} value={c.id} className="text-xs">
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                                    {c.name}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className={`px-4 py-3 text-sm font-medium text-right whitespace-nowrap ${isIncome ? 'text-emerald-600' : 'text-red-500'}`}>
                          {isIncome ? '+' : ''}{(tx.amount / 100).toFixed(2)} {getCurrencyName(tx.currencyCode)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-2">
            {filtered.map((tx) => {
              const isIncome = tx.amount > 0;
              return (
                <Card key={tx.id} className="shadow-sm">
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#0F172A] truncate">{tx.description}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-[#64748B]">
                            {new Date(tx.time * 1000).toLocaleDateString('uk-UA')}
                          </span>
                          <span className="text-[10px] text-[#64748B] font-mono">MCC:{tx.mcc}</span>
                        </div>
                        {tx.counterName && (
                          <p className="text-[10px] text-[#64748B] truncate mt-0.5">{tx.counterName}</p>
                        )}
                        <div className="mt-1.5">
                          <Select value={tx.category} onValueChange={(val) => handleCategoryChange(tx.id, val as CategoryName)}>
                            <SelectTrigger className="w-[120px] h-6 text-[10px]">
                              <div className="flex items-center gap-1">
                                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: getCategoryColor(tx.category) }} />
                                <span>{getCategoryName(tx.category)}</span>
                              </div>
                            </SelectTrigger>
                            <SelectContent>
                              {CATEGORIES.map((c) => (
                                <SelectItem key={c.id} value={c.id} className="text-xs">
                                  {c.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className={`text-sm font-semibold whitespace-nowrap ${isIncome ? 'text-emerald-600' : 'text-red-500'}`}>
                        {isIncome ? '+' : ''}{(tx.amount / 100).toFixed(2)}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
