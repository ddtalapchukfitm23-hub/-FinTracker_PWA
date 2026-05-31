import { useState, useCallback } from 'react';
import { Key, Trash2, Download, CheckCircle, Copy } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { getStoredConfig, saveConfig, getClientInfo, ApiError } from '@/lib/api';
import { clearAllData, exportData, getStorageSize, getClientInfo as getStoredClientInfo } from '@/lib/storage';
import type { MonobankConfig } from '@/types/monobank';
import { toast } from 'sonner';

export function SettingsScreen() {
  const [config, setConfig] = useState<MonobankConfig>(getStoredConfig() || { token: '' });
  const [clientName, setClientName] = useState(() => {
    const info = getStoredClientInfo();
    return info?.name || '';
  });

  const handleSaveToken = useCallback(async () => {
    if (!config.token.trim()) {
      toast.error('Введіть токен');
      return;
    }
    saveConfig(config);

    // Test the token
    try {
      const info = await getClientInfo(config.token);
      setClientName(info.name);
      toast.success(`Токен дійсний! Клієнт: ${info.name}`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        toast.error('Невірний токен або доступ заборонено');
      } else if (error instanceof ApiError && error.status === 429) {
        toast.error('Забагато запитів. Зачекайте 1 хвилину.');
      } else {
        toast.error(`Помилка: ${(error as Error).message}`);
      }
    }
  }, [config]);

  const handleClearAll = useCallback(() => {
    clearAllData();
    setClientName('');
    toast.success('Всі дані очищено');
  }, []);

  const handleExport = useCallback(() => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monobank_export_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Дані експортовано');
  }, []);

  const copyTokenPath = useCallback(() => {
    navigator.clipboard.writeText('https://api.monobank.ua/');
    toast.success('Посилання скопійовано');
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-[#0F172A]">Налаштування</h2>
      </div>

      <div className="grid gap-6 max-w-2xl">
        {/* Token Setup */}
        <Card className="shadow-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Key className="w-5 h-5 text-[#1E40AF]" />
              <CardTitle className="text-base">Токен Monobank API</CardTitle>
            </div>
            <CardDescription>
              Додайте токен для доступу до ваших банківських даних через відкритий API Монобанку.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <p className="text-sm font-medium text-amber-800 mb-1">Як отримати токен:</p>
              <ol className="text-sm text-amber-700 space-y-1 ml-4 list-decimal">
                <li>Перейдіть на <button onClick={copyTokenPath} className="underline font-medium hover:text-amber-900 inline-flex items-center gap-1">api.monobank.ua <Copy className="w-3 h-3"/></button></li>
                <li>Увійдіть через QR-код у мобільному додатку Монобанку</li>
                <li>Натисніть "Створити токен" та скопіюйте його</li>
                <li>Вставте токен у поле нижче</li>
              </ol>
            </div>

            <div className="space-y-2">
              <Label htmlFor="token">X-Token</Label>
              <Input
                id="token"
                type="password"
                placeholder="u3AulkpZFI1lIuGsik6vuPsVWqN7GoWs6o_MO2sdf301"
                value={config.token}
                onChange={(e) => setConfig({ token: e.target.value })}
              />
              <p className="text-xs text-[#64748B]">Токен зберігається лише локально у вашому браузері.</p>
            </div>

            <Button onClick={handleSaveToken} className="bg-[#1E40AF] hover:bg-[#1E3A8A]">
              <CheckCircle className="w-4 h-4 mr-2" />
              Зберегти та перевірити
            </Button>

            {clientName && (
              <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 rounded-lg p-3">
                <CheckCircle className="w-4 h-4" />
                Підключено: <strong>{clientName}</strong>
              </div>
            )}
          </CardContent>
        </Card>

        {/* API Info */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Інформація про API</CardTitle>
            <CardDescription>Доступні ендпоїнти Monobank Open API</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <code className="text-xs bg-slate-100 px-2 py-1 rounded">GET /bank/currency</code>
                <Badge variant="outline" className="text-[10px]">Публічний</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <code className="text-xs bg-slate-100 px-2 py-1 rounded">GET /personal/client-info</code>
                <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700">Токен</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <code className="text-xs bg-slate-100 px-2 py-1 rounded">GET /personal/statement/&#123;account&#125;/&#123;from&#125;/&#123;to&#125;</code>
                <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700">Токен</Badge>
              </div>
            </div>
            <div className="mt-4 text-xs text-[#64748B] space-y-1">
              <p>Обмеження: не частіше 1 запиту на хвилину до client-info та statement.</p>
              <p>Макс. період виписки: 31 доба + 1 година.</p>
              <p>Суми повертаються в мінорних одиницях (копійках × 100).</p>
            </div>
          </CardContent>
        </Card>

        {/* Data Management */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Управління даними</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between bg-slate-50 rounded-lg p-4">
              <div>
                <p className="text-sm font-medium text-[#0F172A]">Використання сховища</p>
                <p className="text-xs text-[#64748B]">{getStorageSize()}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleExport}>
                <Download className="w-4 h-4 mr-2" />
                Експортувати JSON
              </Button>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="destructive">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Очистити все
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Підтвердження</DialogTitle>
                    <DialogDescription>
                      Ви впевнені, що хочете видалити всі локальні дані? Токен також буде видалено.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="destructive" onClick={handleClearAll}>Так, очистити</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
