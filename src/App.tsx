import { useState } from 'react';
import type { Screen } from '@/types/monobank';
import { Sidebar } from '@/sections/Sidebar';
import { Dashboard } from '@/sections/Dashboard';
import { AccountsScreen } from '@/sections/AccountsScreen';
import { TransactionsScreen } from '@/sections/TransactionsScreen';
import { SettingsScreen } from '@/sections/SettingsScreen';
import { InstallPrompt } from '@/sections/InstallPrompt';
import { Toaster } from '@/components/ui/sonner';

function App() {
  const [activeScreen, setActiveScreen] = useState<Screen>('dashboard');

  const renderScreen = () => {
    switch (activeScreen) {
      case 'dashboard':
        return <Dashboard />;
      case 'accounts':
        return <AccountsScreen />;
      case 'transactions':
        return <TransactionsScreen />;
      case 'settings':
        return <SettingsScreen />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Sidebar activeScreen={activeScreen} onScreenChange={setActiveScreen} />
      {/* Desktop: margin for sidebar. Mobile: no margin + bottom padding for nav */}
      <main className="lg:ml-[260px] min-h-screen p-4 lg:p-6 pb-20 lg:pb-6">
        <InstallPrompt />
        {renderScreen()}
      </main>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;
