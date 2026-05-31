import { useState, useEffect } from 'react';
import type { Screen } from '@/types/monobank';
import { LayoutDashboard, CreditCard, Receipt, Settings, Wallet, Download } from 'lucide-react';
import { getStoredConfig } from '@/lib/api';

interface SidebarProps {
  activeScreen: Screen;
  onScreenChange: (screen: Screen) => void;
}

const NAV_ITEMS: { screen: Screen; label: string; icon: React.ElementType }[] = [
  { screen: 'dashboard', label: 'Дашборд', icon: LayoutDashboard },
  { screen: 'accounts', label: 'Рахунки', icon: CreditCard },
  { screen: 'transactions', label: 'Транзакції', icon: Receipt },
  { screen: 'settings', label: 'Налаштування', icon: Settings },
];

export function Sidebar({ activeScreen, onScreenChange }: SidebarProps) {
  const config = getStoredConfig();
  const hasToken = config && config.token;
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstallable(false);
    }
    setDeferredPrompt(null);
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-[260px] bg-white border-r border-[#E2E8F0] flex-col z-50">
        {/* Logo */}
        <div className="p-4 flex items-center gap-3 border-b border-[#E2E8F0]">
          <div className="w-9 h-9 rounded-lg bg-[#1E40AF] flex items-center justify-center">
            <Wallet className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-[#0F172A]">FinTracker</h1>
            <p className="text-[10px] text-[#64748B]">Monobank PWA</p>
          </div>
        </div>

        {/* Nav items */}
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.screen;
            return (
              <button
                key={item.screen}
                onClick={() => onScreenChange(item.screen)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${isActive ? 'bg-[#EFF6FF] text-[#1E40AF]' : 'text-[#64748B] hover:bg-slate-50'}`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {/* Install button */}
          {isInstallable && (
            <button
              onClick={handleInstall}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-all mt-4"
            >
              <Download className="w-5 h-5" />
              <span>Встановити додаток</span>
            </button>
          )}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-[#E2E8F0]">
          <div className="flex items-center">
            <div className={`w-2 h-2 rounded-full mr-2 ${hasToken ? 'bg-emerald-500' : 'bg-gray-300'}`} />
            <span className="text-xs font-medium text-[#0F172A]">
              {hasToken ? 'Підключено' : 'Не налашт.'}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-[#E2E8F0] z-50 pb-safe">
        <div className="flex items-center justify-around h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.screen;
            return (
              <button
                key={item.screen}
                onClick={() => onScreenChange(item.screen)}
                className={`flex flex-col items-center justify-center gap-0.5 w-full h-full transition-colors ${isActive ? 'text-[#1E40AF]' : 'text-[#64748B]'}`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
                {isActive && <div className="w-1 h-1 rounded-full bg-[#1E40AF] mt-0.5" />}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
