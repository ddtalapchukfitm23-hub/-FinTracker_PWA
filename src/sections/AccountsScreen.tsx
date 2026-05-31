import { useState, useCallback, useEffect } from 'react';
import { CreditCard, RefreshCw, Loader2, PiggyBank } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { getStoredConfig, getClientInfo, ApiError, getCurrencyName } from '@/lib/api';
import { getAccounts, getJars, saveAccounts, saveJars, saveClientInfo } from '@/lib/storage';
import type { Account, Jar } from '@/types/monobank';
import { ACCOUNT_TYPE_NAMES } from '@/types/monobank';
import { toast } from 'sonner';

export function AccountsScreen() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [jars, setJars] = useState<Jar[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load from localStorage safely on mount
  useEffect(() => {
    try {
      const savedAccounts = getAccounts();
      const savedJars = getJars();
      setAccounts(savedAccounts || []);
      setJars(savedJars || []);
    } catch {
      setAccounts([]);
      setJars([]);
    }
  }, []);

  const fetchData = useCallback(async () => {
    const config = getStoredConfig();
    if (!config || !config.token) {
      toast.error('Спочатку додайте токен у налаштуваннях');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const clientInfo = await getClientInfo(config.token);
      const safeAccounts = clientInfo.accounts || [];
      const safeJars = clientInfo.jars || [];
      setAccounts(safeAccounts);
      setJars(safeJars);
      saveClientInfo(clientInfo);
      saveAccounts(safeAccounts);
      saveJars(safeJars);
      toast.success(`Отримано ${safeAccounts.length} рахунків та ${safeJars.length} банок`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Не вдалося отримати дані';
      setError(msg);
      toast.error(`Помилка: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, []);

  const hasData = accounts.length > 0 || jars.length > 0;

  const getCardDisplayName = (account: Account): string => {
    return ACCOUNT_TYPE_NAMES[account.type] || account.type || 'Рахунок';
  };

  const getCardNumber = (account: Account): string => {
    if (account.maskedPan && account.maskedPan.length > 0 && account.maskedPan[0]) {
      return account.maskedPan[0];
    }
    if (account.iban) {
      return account.iban;
    }
    return '••••';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-[#0F172A]">Рахунки</h2>
        <Button onClick={fetchData} disabled={loading} className="bg-[#1E40AF] hover:bg-[#1E3A8A]">
          {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
          Оновити
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
          <p className="font-medium">Помилка завантаження:</p>
          <p>{error}</p>
        </div>
      )}

      {!hasData && !loading ? (
        <Card className="shadow-card p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <CreditCard className="w-8 h-8 text-[#64748B]" />
          </div>
          <h3 className="text-lg font-medium text-[#0F172A] mb-2">Немає даних</h3>
          <p className="text-sm text-[#64748B] mb-4">
            Додайте токен Monobank API у налаштуваннях та натисніть "Оновити".
          </p>
          <Button onClick={fetchData} className="bg-[#1E40AF] hover:bg-[#1E3A8A]">
            Отримати рахунки
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Loading skeletons */}
          {loading && accounts.length === 0 && (
            <div className="grid gap-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <Card key={i} className="shadow-card">
                  <CardContent className="p-5">
                    <Skeleton className="h-4 w-[200px] mb-2" />
                    <Skeleton className="h-3 w-[150px]" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Accounts */}
          {accounts.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-[#64748B] uppercase tracking-wide mb-3">Картки</h3>
              <div className="grid gap-3">
                {accounts.map((account) => (
                  <Card key={account.id} className="shadow-card hover:shadow-lg transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                            <CreditCard className="w-5 h-5 text-[#1E40AF]" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium text-[#0F172A]">
                                {getCardDisplayName(account)}
                              </p>
                              <Badge variant="outline" className="text-[10px]">
                                {getCurrencyName(account.currencyCode)}
                              </Badge>
                            </div>
                            <p className="text-xs text-[#64748B] font-mono mt-0.5">
                              {getCardNumber(account)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-semibold text-[#0F172A]">
                            {(account.balance / 100).toFixed(2)} {getCurrencyName(account.currencyCode)}
                          </p>
                          {account.creditLimit > 0 && (
                            <p className="text-xs text-[#64748B]">
                              Ліміт: {(account.creditLimit / 100).toFixed(2)}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Jars */}
          {jars.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-[#64748B] uppercase tracking-wide mb-3">Банки</h3>
              <div className="grid gap-3">
                {jars.map((jar) => (
                  <Card key={jar.id} className="shadow-card hover:shadow-lg transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
                            <PiggyBank className="w-5 h-5 text-amber-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[#0F172A]">{jar.title || 'Банка'}</p>
                            <p className="text-xs text-[#64748B]">{jar.description || ''}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-semibold text-[#0F172A]">
                            {(jar.balance / 100).toFixed(2)} {getCurrencyName(jar.currencyCode)}
                          </p>
                          {jar.goal > 0 && (
                            <p className="text-xs text-[#64748B]">
                              Ціль: {(jar.goal / 100).toFixed(2)} ({((jar.balance / jar.goal) * 100).toFixed(0)}%)
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
