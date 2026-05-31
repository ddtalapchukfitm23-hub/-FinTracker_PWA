import { useState, useEffect } from 'react';
import { Download, X, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Only show on mobile / small screens
      if (window.innerWidth < 1024) {
        setShowPrompt(true);
      }
    };
    window.addEventListener('beforeinstallprompt', handler);

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setShowPrompt(false);
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    setDismissed(true);
  };

  if (!showPrompt || dismissed) return null;

  return (
    <div className="lg:hidden mb-4 bg-gradient-to-r from-[#1E40AF] to-[#2563EB] rounded-xl p-4 text-white shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">Встановіть FinTracker</p>
            <p className="text-xs text-blue-100 mt-0.5">
              Додайте на головний екран для швидкого доступу
            </p>
          </div>
        </div>
        <button onClick={handleDismiss} className="text-white/70 hover:text-white p-1">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-3 flex gap-2">
        <Button
          onClick={handleInstall}
          className="bg-white text-[#1E40AF] hover:bg-blue-50 text-xs font-semibold h-8"
          size="sm"
        >
          <Download className="w-3.5 h-3.5 mr-1.5" />
          Встановити
        </Button>
        <Button
          onClick={handleDismiss}
          variant="ghost"
          className="text-white hover:bg-white/10 text-xs h-8"
          size="sm"
        >
          Не зараз
        </Button>
      </div>
    </div>
  );
}
